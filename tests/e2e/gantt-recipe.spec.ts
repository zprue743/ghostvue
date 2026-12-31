import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'
import {
  expectQuietButton,
  expectQuietButtonDefers,
} from '../support/recipe-buttons'

/*
 * Evidence for the opt-in Gantt recipe
 * (docs/components/gantt-spec.md#gantt-recipe-evidence). The fixture page
 * (apps/playground/gantt-recipe.html) renders the release plan on a
 * `.ghost-theme` body with `@ghostvue/themes/recipes/gantt.css` and no
 * consumer CSS, with a selected row, a rejected edit, a clipped bar, a
 * dangling dependency and a milestone in view. Tests that need a previewing
 * drag start one on Design and hold it.
 */

type Density = 'compact' | 'comfortable' | 'spacious'
type Mode = 'light' | 'dark'

interface Host {
  nested?: boolean
  theme?: 'default' | 'calm' | 'vibrant' | 'mono'
  density?: Density
  mode?: Mode
  dir?: 'rtl'
}

async function openRecipe(
  page: Page,
  playgroundUrl: string,
  host: Host = {},
): Promise<Locator> {
  const url = new URL('/gantt-recipe.html', playgroundUrl)
  for (const key of ['theme', 'density', 'mode', 'dir'] as const) {
    const value = host[key]
    if (value) url.searchParams.set(key, value)
  }
  if (host.nested) url.searchParams.set('nested', '')
  await page.goto(url.href)
  const chart = page.getByRole('treegrid', { name: 'Release plan' })
  await expect(chart).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return chart
}

function row(chart: Locator, title: string): Locator {
  return chart.getByRole('row').filter({
    has: chart.page().getByRole('rowheader', { name: title, exact: true }),
  })
}

/** Presses a bar (Design by default) and drags it two days later without releasing. */
async function holdPreview(
  page: Page,
  chart: Locator,
  title = 'Design',
): Promise<void> {
  const bar = row(chart, title).locator('[data-part="bar"]')
  const box = await bar.boundingBox()
  if (!box) throw new Error(`${title} bar is not rendered`)
  const days = Number(
    await bar.evaluate((element) =>
      getComputedStyle(element).getPropertyValue('--ghost-gantt-days'),
    ),
  )
  const day = box.width / days
  const y = box.y + box.height / 2
  // Inside the body, clear of the start edge.
  const x = box.x + box.width / 2
  const later = (await chart.evaluate(
    (element) => getComputedStyle(element).direction === 'rtl',
  ))
    ? -1
    : 1
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + later * 2 * day, y, { steps: 6 })
  await expect(bar).toHaveAttribute('data-state', 'previewing')
}

/**
 * Where a connector's arrow tip lands, in page coordinates: the arrow is a
 * zero-height border triangle in `::after`, rotated half a turn when the
 * successor is in an earlier row.
 */
async function arrowTipY(connector: Locator): Promise<number> {
  const box = await connector.boundingBox()
  if (!box) throw new Error('Connector is not rendered')
  const arrow = await connector.evaluate((element) => {
    const style = getComputedStyle(element, '::after')
    return {
      top: Number.parseFloat(style.top),
      depth: Number.parseFloat(style.borderTopWidth),
      up: style.rotate === '180deg',
    }
  })
  return box.y + arrow.top + (arrow.up ? 0 : arrow.depth)
}

/** How far a bar's outline reaches past its top edge (0 without one). */
async function outlineReach(bar: Locator): Promise<number> {
  return bar.evaluate((element) => {
    const style = getComputedStyle(element)
    if (style.outlineStyle === 'none') return 0
    return (
      Number.parseFloat(style.outlineOffset) +
      Number.parseFloat(style.outlineWidth)
    )
  })
}

async function releasePreview(page: Page): Promise<void> {
  await page.keyboard.press('Escape')
  await page.mouse.up()
}

/** sRGB channels of any CSS color, normalized through a canvas. */
async function contrast(target: Locator): Promise<number> {
  return target.evaluate((element) => {
    const style = getComputedStyle(element)
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('No 2D canvas context')
    const luminance = (color: string): number => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data
      const channel = (value: number) => {
        const c = value / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
    }
    const fg = luminance(style.color)
    const bg = luminance(style.backgroundColor)
    return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
  })
}

test.describe('Gantt recipe @component:GhostGantt', () => {
  test('styles the chart from the recipe alone and never declares the geometry variables', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openRecipe(page, playgroundUrl)
    const root = page.locator('[data-ghost-gantt]')
    // The recipe reads the app's variables with a density fallback only.
    expect(
      await root.evaluate((element) => {
        const style = getComputedStyle(element)
        return [
          style.getPropertyValue('--ghost-gantt-day-width'),
          style.getPropertyValue('--ghost-gantt-row-height'),
          style.getPropertyValue('--ghost-gantt-task-width'),
        ]
      }),
    ).toEqual(['', '', ''])
    const design = row(chart, 'Design').locator('[data-part="bar"]')
    // Comfortable fallback: one control height (32px) per day.
    await expect(design).toHaveCSS('width', '96px')
    await expect(design).toHaveCSS('position', 'absolute')
    await expect(chart).toHaveCSS('overflow-x', 'auto')
    await expect(row(chart, 'Build').locator('[data-part="title"]')).toHaveCSS(
      'position',
      'sticky',
    )
  })

  test('density changes the fallback day width and row height', async ({
    page,
    playgroundUrl,
  }) => {
    const sizes: Record<Density, { day: number; row: number }> = {
      compact: { day: 0, row: 0 },
      comfortable: { day: 0, row: 0 },
      spacious: { day: 0, row: 0 },
    }
    for (const density of Object.keys(sizes) as Density[]) {
      const chart = await openRecipe(page, playgroundUrl, { density })
      const design = row(chart, 'Design')
      const bar = await design.locator('[data-part="bar"]').boundingBox()
      const box = await design.boundingBox()
      sizes[density] = { day: (bar?.width ?? 0) / 3, row: box?.height ?? 0 }
    }
    expect(sizes.compact.day).toBeLessThan(sizes.comfortable.day)
    expect(sizes.comfortable.day).toBeLessThan(sizes.spacious.day)
    expect(sizes.compact.row).toBeLessThan(sizes.comfortable.row)
    expect(sizes.comfortable.row).toBeLessThan(sizes.spacious.row)
  })

  test('a single-class consumer rule overrides recipe declarations and geometry', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openRecipe(page, playgroundUrl)
    const root = page.locator('[data-ghost-gantt]')
    const design = row(chart, 'Design').locator('[data-part="bar"]')
    await expect(root).toHaveCSS('font-size', '13px')
    await page.addStyleTag({
      content:
        '.release-plan-chart { font-size: 20px; --ghost-gantt-day-width: 40px; }',
    })
    await expect(root).toHaveCSS('font-size', '20px')
    await expect(design).toHaveCSS('width', '120px')
  })

  // The Task input moves everything laid out after the list: header and row
  // cells, the today line and the connectors. A plan where only the column
  // grew would leave the last two behind.
  const listLayout = (chart: Locator) =>
    chart.evaluate((treegrid) => {
      const rtl = getComputedStyle(treegrid).direction === 'rtl'
      const outer = treegrid.getBoundingClientRect()
      const part = (selector: string) => {
        const element = treegrid.querySelector(selector)
        if (!element) throw new Error(`${selector} is not rendered`)
        const box = element.getBoundingClientRect()
        return {
          start: rtl ? outer.right - box.right : box.left - outer.left,
          width: box.width,
        }
      }
      return {
        header: part('[data-part="header"] > [data-part="title"]').width,
        task: part('[data-part="row"] > [data-part="title"]').width,
        timeline: part('[data-part="row"] > [data-part="timeline"]').start,
        today: part('[data-part="today"]').start,
        connector: part('[data-part="connector"]').start,
      }
    })

  for (const dir of [undefined, 'rtl'] as const) {
    test(`--ghost-gantt-task-width widens the Task column and moves the timeline with it${dir ? ' in RTL' : ''}`, async ({
      page,
      playgroundUrl,
    }) => {
      const chart = await openRecipe(page, playgroundUrl, dir ? { dir } : {})
      const before = await listLayout(chart)
      expect(before.task).toBeCloseTo(160, 0)

      // On an ancestor, then on the chart, which wins.
      for (const [selector, width] of [
        ['body', 256],
        ['.release-plan-chart', 320],
      ] as const) {
        await page.addStyleTag({
          content: `${selector} { --ghost-gantt-task-width: ${String(width)}px; }`,
        })
        const after = await listLayout(chart)
        expect(after.header, selector).toBeCloseTo(width, 0)
        expect(after.task, selector).toBeCloseTo(width, 0)
        for (const key of ['timeline', 'today', 'connector'] as const) {
          expect(after[key] - before[key], `${selector} ${key}`).toBeCloseTo(
            width - 160,
            0,
          )
        }
      }
    })
  }

  test('the narrow layout uses --ghost-gantt-task-width up to half the chart', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const chart = await openRecipe(page, playgroundUrl)
    const half =
      (await page
        .locator('[data-ghost-gantt]')
        .evaluate((element) => element.getBoundingClientRect().width)) / 2
    const before = await listLayout(chart)
    expect(before.task).toBeCloseTo(128, 0)
    expect(half).toBeGreaterThan(144)
    // A smaller value, one under the cap, and one over it.
    for (const [value, expected] of [
      [96, 96],
      [144, 144],
      [320, half],
    ] as const) {
      await page.addStyleTag({
        content: `body { --ghost-gantt-task-width: ${String(value)}px; }`,
      })
      const after = await listLayout(chart)
      expect(after.task, String(value)).toBeCloseTo(expected, 0)
      for (const key of ['timeline', 'today', 'connector'] as const) {
        expect(after[key] - before[key], `${String(value)} ${key}`).toBeCloseTo(
          expected - 128,
          0,
        )
      }
    }

    // A chart narrower than 16rem keeps the 8rem default rather than half.
    await page.addStyleTag({
      content: '.release-plan-chart { inline-size: 200px; }',
    })
    expect((await listLayout(chart)).task).toBeCloseTo(128, 0)
  })

  test('connectors reach successors in later and earlier rows', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openRecipe(page, playgroundUrl)
    const design = row(chart, 'Design')
    const build = row(chart, 'Build')
    const designBar = await design.locator('[data-part="bar"]').boundingBox()
    const buildBar = await build.locator('[data-part="bar"]').boundingBox()
    const designRow = await design.boundingBox()
    const buildRow = await build.boundingBox()
    if (!designBar || !buildBar || !designRow || !buildRow) {
      throw new Error('Fixture rows are not rendered')
    }
    const connector = page.locator('[data-part="connector"]').first()
    const center = (box: { y: number; height: number }) =>
      box.y + box.height / 2
    // Within 1.5px: borders and centers land on device pixels.
    const expectNear = (actual: number | undefined, expected: number) => {
      expect(Math.abs((actual ?? Number.NaN) - expected)).toBeLessThanOrEqual(
        1.5,
      )
    }

    // The vertical run stops one focus ring (offset plus width) short of
    // the successor, outside any outline the successor may draw.
    const ring = await connector.evaluate((element) => {
      const style = getComputedStyle(element)
      return (
        Number.parseFloat(style.getPropertyValue('--ghost-focus-ring-offset')) +
        Number.parseFloat(style.getPropertyValue('--ghost-focus-ring-width'))
      )
    })
    expect(ring).toBeGreaterThan(0)

    // Design (row 2) finishes before Build (row 3) starts: the elbow runs
    // along Design's row and stops just above the top of Build's bar.
    let box = await connector.boundingBox()
    expectNear(box?.y, center(designRow))
    expectNear((box?.y ?? 0) + (box?.height ?? 0), buildBar.y - ring)

    // The same link drawn backwards (successor in the earlier row) must
    // run along the predecessor's row and stop at the successor's bottom.
    await connector.evaluate((element) => {
      if (!(element instanceof HTMLElement)) return
      element.style.setProperty('--ghost-gantt-from-row', '3')
      element.style.setProperty('--ghost-gantt-to-row', '2')
    })
    box = await connector.boundingBox()
    expectNear(box?.y, designBar.y + designBar.height + ring)
    expectNear((box?.y ?? 0) + (box?.height ?? 0), center(buildRow))
    await expect(connector).toHaveCSS('border-bottom-width', '1px')
    await expect(connector).toHaveCSS('border-top-width', '0px')
  })

  test('connectors reach successors that start before or after the predecessor finishes', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openRecipe(page, playgroundUrl)
    const designBar = await row(chart, 'Design')
      .locator('[data-part="bar"]')
      .boundingBox()
    if (!designBar) throw new Error('Fixture bars are not rendered')
    const connector = page.locator('[data-part="connector"]').first()
    const designFinish = designBar.x + designBar.width
    const day = designBar.width / 3
    const moveSuccessor = (days: number) =>
      connector.evaluate((element, by) => {
        if (!(element instanceof HTMLElement)) return
        const from = Number(
          element.style.getPropertyValue('--ghost-gantt-from-day'),
        )
        element.style.setProperty('--ghost-gantt-to-day', String(from + by))
      }, days)
    // The vertical run lands just inside the successor's start edge.
    const landsOnStart = (x: number, start: number) => {
      expect(x).toBeGreaterThanOrEqual(start - 1)
      expect(x).toBeLessThanOrEqual(start + 8)
    }

    // Successor starting two days after Design finishes: the run heads
    // forward from Design's finish.
    await moveSuccessor(2)
    let box = await connector.boundingBox()
    if (!box) throw new Error('Connector is not rendered')
    expect(Math.abs(box.x - designFinish)).toBeLessThanOrEqual(1.5)
    landsOnStart(box.x + box.width, designFinish + 2 * day)
    await expect(connector).toHaveCSS('border-left-width', '0px')
    await expect(connector).toHaveCSS('border-right-width', '1px')

    // Successor starting two days before Design finishes (an overlap drawn
    // as supplied): the run heads back to the successor's start.
    await moveSuccessor(-2)
    box = await connector.boundingBox()
    if (!box) throw new Error('Connector is not rendered')
    landsOnStart(box.x, designFinish - 2 * day)
    expect(Math.abs(box.x + box.width - designFinish)).toBeLessThanOrEqual(1.5)
    await expect(connector).toHaveCSS('border-left-width', '1px')
    await expect(connector).toHaveCSS('border-right-width', '0px')
  })

  test('a backward connector paints under its predecessor bar, not across its label', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openRecipe(page, playgroundUrl)
    const bar = row(chart, 'Design').locator('[data-part="bar"]')
    const designBar = await bar.boundingBox()
    if (!designBar) throw new Error('Fixture bars are not rendered')
    const connector = page.locator('[data-part="connector"]').first()
    // Successor starts two days before Design finishes, and the connector is
    // made hit-testable so elementFromPoint reports the paint order.
    await connector.evaluate((element) => {
      if (!(element instanceof HTMLElement)) return
      const from = Number(
        element.style.getPropertyValue('--ghost-gantt-from-day'),
      )
      element.style.setProperty('--ghost-gantt-to-day', String(from - 2))
      element.style.pointerEvents = 'auto'
    })
    const box = await connector.boundingBox()
    if (!box) throw new Error('Connector is not rendered')
    const topmost = (x: number, y: number) =>
      page.evaluate(
        ([px, py]) => {
          const hit = document.elementFromPoint(px, py)
          return hit?.closest('[data-part]')?.getAttribute('data-part') ?? null
        },
        [x, y] as const,
      )
    const middle = box.x + box.width / 2

    // Inside Design's bar, where the backward run overlaps it: the bar wins.
    expect(await topmost(middle, designBar.y + designBar.height / 2 + 2)).toBe(
      'bar',
    )
    // Below the bar, the run is still drawn on its way to the successor.
    expect(await topmost(middle, designBar.y + designBar.height + 2)).toBe(
      'connector',
    )
  })

  test('arrow tips land outside the outline of an invalid or previewing successor', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openRecipe(page, playgroundUrl)
    const connectors = page.locator('[data-part="connector"]')
    // Review is invalid (danger outline); Build gets the dashed preview
    // outline while it is dragged. Bars paint over connectors, so an arrow
    // tip inside the outline would be hidden by it.
    const expectTipClear = async (connector: Locator, successor: string) => {
      const bar = row(chart, successor).locator('[data-part="bar"]')
      const box = await bar.boundingBox()
      if (!box) throw new Error(`${successor} bar is not rendered`)
      const reach = await outlineReach(bar)
      expect(reach).toBeGreaterThan(0)
      expect(await arrowTipY(connector)).toBeLessThanOrEqual(
        box.y - reach + 0.5,
      )
    }

    await expectTipClear(connectors.nth(1), 'Review')
    await holdPreview(page, chart, 'Build')
    await expectTipClear(connectors.nth(0), 'Build')
    await releasePreview(page)
  })

  test('resize edges at the range boundaries stay hit-testable', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openRecipe(page, playgroundUrl)
    const bar = row(chart, 'Design').locator('[data-part="bar"]')
    // Edge centers that hit-test to their own element, not a clipped one.
    const hits = async (part: 'start-edge' | 'finish-edge') =>
      bar.locator(`[data-part="${part}"]`).evaluate((edge, name) => {
        const rect = edge.getBoundingClientRect()
        const hit = document.elementFromPoint(
          rect.x + rect.width / 2,
          rect.y + rect.height / 2,
        )
        if (hit && edge.contains(hit)) return name
        return hit?.getAttribute('data-part') ?? hit?.tagName ?? 'nothing'
      }, part)

    // A one-day bar has its edges fully outside it, past the timeline cell.
    await bar.evaluate((element) => {
      if (!(element instanceof HTMLElement)) return
      element.style.setProperty('--ghost-gantt-offset', '0')
      element.style.setProperty('--ghost-gantt-days', '1')
    })
    expect(await hits('start-edge')).toBe('start-edge')

    await bar.evaluate((element) => {
      if (!(element instanceof HTMLElement)) return
      element.style.setProperty('--ghost-gantt-offset', '29')
    })
    await chart.evaluate((element) => {
      element.scrollLeft = element.scrollWidth
    })
    expect(await hits('finish-edge')).toBe('finish-edge')
  })

  test('narrow layout collapses Dates and Dependencies visually but not for assistive technology', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const chart = await openRecipe(page, playgroundUrl)
    const launch = row(chart, 'Launch')
    const dates = launch.locator('[data-part="dates"]')
    await expect(dates).toHaveCSS('position', 'absolute')
    await expect(dates).toHaveCSS('width', '1px')
    await expect(launch).toHaveAccessibleName('Launch Milestone, June 9')
    await expect(launch).toHaveAccessibleDescription(
      /After Review finishes .*a missing task, qa/,
    )
    const overflow = await chart.evaluate((element) => ({
      chart: element.scrollWidth > element.clientWidth,
      page:
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    }))
    expect(overflow).toEqual({ chart: true, page: false })
    // Edge targets keep at least 24×24 CSS pixels.
    for (const part of ['start-edge', 'finish-edge']) {
      const edge = await row(chart, 'Review')
        .locator(`[data-part="${part}"]`)
        .boundingBox()
      expect(edge?.width).toBeGreaterThanOrEqual(24)
      expect(edge?.height).toBeGreaterThanOrEqual(24)
    }
  })

  test('axe passes on the themed chart, during a drag and with the editor open', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openRecipe(page, playgroundUrl)
    await expectNoAxeViolations(page)
    await holdPreview(page, chart)
    await expectNoAxeViolations(page, { include: '[data-ghost-gantt]' })
    await releasePreview(page)

    await row(chart, 'Build').focus()
    await page.keyboard.press('Enter')
    const editor = page.getByRole('dialog', { name: 'Edit dates: Build' })
    await expect(editor).toBeVisible()
    await expect(editor.locator('[data-part="editor-form"]')).toHaveCSS(
      'display',
      'flex',
    )
    await expectNoAxeViolations(page)
    await page.keyboard.press('Escape')
    await expect(editor).toBeHidden()
    await expect(row(chart, 'Build')).toBeFocused()
  })

  for (const id of [
    'gantt/print-preview',
    'gantt/time-scale',
    'gantt/undo',
    'gantt/working-days',
  ] as const) {
    test(`the ${id} example opens a themed editor`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      await preview
        .getByRole('button', { name: /^Edit dates for/ })
        .first()
        .click()
      const editor = page.getByRole('dialog', { name: /^Edit dates:/ })
      await expect(editor).toBeVisible()
      // Outside the theme scope it is plain text at the end of the page.
      await expect(editor).toHaveCSS('position', 'fixed')
      await expect(page.locator('[data-ghost-gantt-editor-overlay]')).toHaveCSS(
        'position',
        'fixed',
      )
      await expect(editor).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    })
  }

  test('portalTo themes the editor, its overlay and its calendar in a nested theme scope', async ({
    page,
    playgroundUrl,
  }) => {
    const openCalendar = async (host: Host) => {
      const chart = await openRecipe(page, playgroundUrl, host)
      await row(chart, 'Build').focus()
      await page.keyboard.press('Enter')
      const editor = page.getByRole('dialog', { name: 'Edit dates: Build' })
      await editor
        .locator('[data-gantt-field="start"]')
        .getByRole('button')
        .click()
      const calendar = page.getByRole('dialog').filter({
        has: page.getByRole('grid'),
      })
      await expect(calendar.last()).toBeVisible()
      const background = (locator: Locator) =>
        locator.evaluate((element) => getComputedStyle(element).backgroundColor)
      return {
        chart,
        editor,
        colors: {
          editor: await background(editor),
          overlay: await background(
            page.locator('[data-ghost-gantt-editor-overlay]'),
          ),
          calendar: await background(calendar.last()),
        },
      }
    }
    // The nested scope looks like a page that is dark calm throughout, not
    // like the light default body it sits in.
    const reference = await openCalendar({ theme: 'calm', mode: 'dark' })
    const body = await openCalendar({})
    const nested = await openCalendar({ nested: true })
    expect(nested.colors).toEqual(reference.colors)
    expect(nested.colors.editor).not.toBe(body.colors.editor)
    expect(nested.colors.calendar).not.toBe(body.colors.calendar)

    await page.keyboard.press('Escape')
    await expect(nested.editor).toBeVisible()
    await expectNoAxeViolations(page, { include: '[data-ghost-gantt-editor]' })
    await page.keyboard.press('Escape')
    await expect(nested.editor).toBeHidden()
    await expect(row(nested.chart, 'Build')).toBeFocused()
  })

  test('bar labels meet 4.5:1 against their fill in every flagship palette', async ({
    page,
    playgroundUrl,
  }) => {
    for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        const chart = await openRecipe(page, playgroundUrl, { theme, mode })
        for (const title of ['Design', 'Build', 'Review']) {
          const bar = row(chart, title).locator('[data-part="bar"]')
          await expect(bar).toHaveText(title)
          expect(
            await contrast(bar),
            `${theme} ${mode} ${title}`,
          ).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })
})

/*
 * docs/components/gantt-spec.md#timeline-room-amendment. The width is the one
 * of a chart in a docs page.
 */
test.describe('Gantt recipe room for the timeline @component:GhostGantt', () => {
  const editDates = (chart: Locator, title: string) =>
    row(chart, title).locator('[data-part="edit-button"]')

  const openAt = async (
    page: Page,
    playgroundUrl: string,
    css: string,
    host: Host = {},
  ) => {
    const chart = await openRecipe(page, playgroundUrl, host)
    await page.addStyleTag({ content: `.release-plan-chart { ${css} }` })
    return chart
  }

  const boxOf = async (locator: Locator) => {
    const box = await locator.boundingBox()
    if (!box) throw new Error('Not rendered')
    return box
  }

  test('the timeline has at least 40% of a chart 734px wide, and rows fit two lines @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openAt(page, playgroundUrl, 'inline-size: 734px;')
    const outer = await boxOf(chart)
    expect(outer.width).toBeCloseTo(734, 0)
    const timeline = await boxOf(
      chart.locator('[data-part="header"] > [data-part="timeline"]'),
    )
    expect(outer.x + outer.width - timeline.x).toBeGreaterThanOrEqual(
      0.4 * outer.width,
    )
    const heights = await chart.evaluate((treegrid) =>
      Array.from(
        treegrid.querySelectorAll('[data-part="row"]'),
        (element) => element.getBoundingClientRect().height,
      ),
    )
    expect(heights.length).toBeGreaterThan(5)
    expect(Math.max(...heights)).toBeLessThanOrEqual(60)
  })

  for (const width of [734, 1200]) {
    test(`each dependency starts a line and shows whole lines only at ${String(width)}px @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const chart = await openAt(
        page,
        playgroundUrl,
        `inline-size: ${String(width)}px;`,
      )
      const cell = row(chart, 'Launch').locator('[data-part="dependencies"]')
      const texts = () =>
        cell.evaluate((element) =>
          Array.from(element.children, (child) => child.textContent),
        )
      const whole = await texts()
      expect(whole).toHaveLength(2)
      const lines = () =>
        cell.evaluate((element) => {
          const outer = element.getBoundingClientRect()
          return {
            // Lines clip at the padding edge.
            room: element.clientHeight,
            inside:
              element.clientTop > 0 &&
              element.clientHeight + 2 * element.clientTop <= outer.height + 1,
            shown: Array.from(element.children, (child) => {
              const line = Number.parseFloat(getComputedStyle(child).lineHeight)
              const box = child.getBoundingClientRect()
              return {
                lines: box.height / line,
                top: (box.top - outer.top - element.clientTop) / line,
                cut: child.scrollHeight > child.clientHeight + 1,
              }
            }),
          }
        })
      const two = await lines()
      expect(two.inside).toBe(true)
      expect(two.shown[0]?.lines).toBeCloseTo(1, 1)
      expect(two.shown[1]?.lines).toBeCloseTo(1, 1)
      expect(two.shown[1]?.top).toBeCloseTo(1, 0)
      expect(two.shown[1]?.cut).toBe(true)

      // More room, more lines: nothing is cut in the end.
      await page.addStyleTag({
        content: '.release-plan-chart { --ghost-gantt-row-height: 12rem; }',
      })
      const more = await lines()
      expect(more.shown.map((shown) => shown.cut)).toEqual([false, false])
      expect(await texts()).toEqual(whole)
    })
  }

  test('the clamp leaves room for the underline of a rejected task', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openRecipe(page, playgroundUrl)
    const title = row(chart, 'Review').locator('[data-part="title"]')
    const text = title.locator('> span')
    // The underline ends about 3px below the line, and `overflow` clips at the padding edge.
    expect(
      await text.evaluate(
        (element) =>
          element.clientHeight -
          Number.parseFloat(getComputedStyle(element).lineHeight),
      ),
    ).toBeGreaterThanOrEqual(2.5)
    // The text stays where it is in other rows.
    const middle = async (locator: Locator) => {
      const box = await boxOf(locator)
      return box.y + box.height / 2
    }
    const line = await boxOf(text)
    expect(line.y + (line.height - 3) / 2).toBeCloseTo(await middle(title), 0)
  })

  const LONG =
    'International shipping and customs documentation for returning customers'

  for (const [name, host] of [
    ['', {}],
    [' in compact rows', { density: 'compact' }],
    [' right to left', { dir: 'rtl' }],
  ] as const) {
    test(`a long task name shows its first words and whole lines${name} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const chart = await openAt(page, playgroundUrl, '', host)
      // A parent has an expand button in front of its name, Docs has none.
      const renamed = [`${LONG} at home`, `${LONG} abroad`] as const
      await page.evaluate(([release, docs]) => {
        const { ganttFixture } = window as unknown as {
          ganttFixture: { rename: (id: string, title: string) => void }
        }
        ganttFixture.rename('release', release)
        ganttFixture.rename('docs', docs)
      }, renamed)

      for (const media of ['screen', 'print'] as const) {
        await page.emulateMedia({ media })
        for (const title of renamed) {
          // The whole name stays the name of the row and its first cell.
          const cell = row(chart, title).locator('[data-part="title"]')
          const shown = await cell.evaluate((element) => {
            const text = element.querySelector('span:not([data-part])')
            const node = text?.firstChild
            if (!text || !node) throw new Error('No title')
            const range = document.createRange()
            range.setStart(node, 0)
            range.setEnd(node, 'International'.length)
            const word = range.getBoundingClientRect()
            const outer = element.getBoundingClientRect()
            const box = text.getBoundingClientRect()
            return {
              wordInside:
                word.top >= outer.top - 1 &&
                word.bottom <= outer.bottom + 1 &&
                word.left >= outer.left &&
                word.right <= outer.right,
              boxInside: box.top >= outer.top && box.bottom <= outer.bottom,
              lines:
                box.height /
                Number.parseFloat(getComputedStyle(text).lineHeight),
              cut: text.scrollHeight > text.clientHeight + 1,
            }
          })
          expect(shown, `${media} ${title}`).toMatchObject({
            wordInside: true,
            boxInside: true,
            cut: true,
          })
          expect(shown.lines).toBeGreaterThan(0.9)
          expect(shown.lines).toBeCloseTo(Math.round(shown.lines), 1)
        }
      }

      // More room, more lines: nothing is cut in the end.
      await page.emulateMedia({ media: 'screen' })
      await page.addStyleTag({
        content: '.release-plan-chart { --ghost-gantt-row-height: 12rem; }',
      })
      expect(
        await row(chart, renamed[1])
          .locator('[data-part="title"] > span')
          .evaluate((text) => text.scrollHeight <= text.clientHeight + 1),
      ).toBe(true)
    })
  }

  test('Edit dates shows on hover and on keyboard focus of the row, as a full target @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openAt(page, playgroundUrl, 'inline-size: 734px;')
    const design = row(chart, 'Design')
    const button = editDates(chart, 'Design')
    const height = (await boxOf(design)).height

    const expectShown = async (title: string) => {
      const target = editDates(chart, title)
      await expect(target).toHaveCSS('opacity', '1')
      const box = await boxOf(target)
      const cell = await boxOf(row(chart, title).locator('[data-part="dates"]'))
      expect(box.height).toBeGreaterThanOrEqual(24)
      expect(box.width).toBeGreaterThanOrEqual(24)
      expect(box.y).toBeGreaterThanOrEqual(cell.y - 0.5)
      expect(box.y + box.height).toBeLessThanOrEqual(cell.y + cell.height + 0.5)
      expect(box.x + box.width).toBeLessThanOrEqual(cell.x + cell.width)
      // Nothing is over it, and the dates do not show through it.
      expect(
        await target.evaluate((element) => {
          const { left, top, width, height } = element.getBoundingClientRect()
          return element.contains(
            document.elementFromPoint(left + width / 2, top + height / 2),
          )
        }),
      ).toBe(true)
      await expect(target).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    }

    // At rest only its paint is gone.
    await expect(button).toHaveCSS('opacity', '0')
    await expect(
      design.getByRole('button', { name: 'Edit dates for Design' }),
    ).toHaveCount(1)

    await design.locator('[data-part="title"]').hover()
    await expectShown('Design')
    expect((await boxOf(design)).height).toBe(height)
    await expect(editDates(chart, 'Build')).toHaveCSS('opacity', '0')

    await page.mouse.move(0, 0)
    await expect(button).toHaveCSS('opacity', '0')
    await design.focus()
    await expectShown('Design')
    await page.keyboard.press('ArrowDown')
    await expect(row(chart, 'Build')).toBeFocused()
    await expect(button).toHaveCSS('opacity', '0')
    await expectShown('Build')

    await design.hover()
    await button.click()
    await expect(
      page.getByRole('dialog', { name: 'Edit dates: Design' }),
    ).toBeVisible()
  })

  test('Edit dates leaves the reason of a rejected edit in view @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openAt(page, playgroundUrl, 'inline-size: 1200px;')
    const review = row(chart, 'Review')
    await review.focus()
    const button = await boxOf(editDates(chart, 'Review'))
    const reason = await boxOf(review.locator('[data-part="error"]'))
    expect(button.y + button.height).toBeLessThanOrEqual(reason.y + 1)
    const box = await boxOf(review)
    expect(reason.y + reason.height).toBeLessThanOrEqual(box.y + box.height)
  })

  test("an app's row height and Task width win", async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openAt(
      page,
      playgroundUrl,
      'inline-size: 734px; --ghost-gantt-row-height: 120px; --ghost-gantt-task-width: 200px;',
    )
    for (const title of ['Design', 'Build', 'Review']) {
      const box = await boxOf(row(chart, title))
      expect(box.height, title).toBeCloseTo(120, 1)
      const task = await boxOf(row(chart, title).locator('[data-part="title"]'))
      expect(task.width, title).toBeCloseTo(200, 1)
    }
    // Connectors are laid out in whole rows of the same height.
    const design = await boxOf(
      row(chart, 'Design').locator('[data-part="bar"]'),
    )
    const build = await boxOf(row(chart, 'Build').locator('[data-part="bar"]'))
    expect(build.y - design.y).toBeCloseTo(120, 1)
  })

  test.describe('touch', () => {
    test.use({
      viewport: { width: 1000, height: 900 },
      isMobile: true,
      hasTouch: true,
    })

    test('Edit dates always shows on a line of its own', async ({
      page,
      playgroundUrl,
    }) => {
      const chart = await openAt(page, playgroundUrl, 'inline-size: 734px;')
      expect(
        await page.evaluate(() => matchMedia('(pointer: coarse)').matches),
      ).toBe(true)
      for (const title of ['Design', 'Build', 'Review']) {
        const button = editDates(chart, title)
        await expect(button).toHaveCSS('opacity', '1')
        const box = await boxOf(button)
        const outer = await boxOf(row(chart, title))
        const dates = await boxOf(
          row(chart, title).locator('[data-part="dates"] > :first-child'),
        )
        expect(box.height, title).toBeGreaterThanOrEqual(44)
        expect(box.y, title).toBeGreaterThanOrEqual(dates.y + dates.height)
        expect(dates.y, title).toBeGreaterThanOrEqual(outer.y - 0.5)
        expect(box.y + box.height, title).toBeLessThanOrEqual(
          outer.y + outer.height,
        )
      }
      const reason = await boxOf(
        row(chart, 'Review').locator('[data-part="error"]'),
      )
      const button = await boxOf(editDates(chart, 'Review'))
      const review = await boxOf(row(chart, 'Review'))
      expect(reason.y).toBeGreaterThanOrEqual(button.y + button.height)
      expect(reason.y + reason.height).toBeLessThanOrEqual(
        review.y + review.height + 0.5,
      )

      // Paper has no buttons, so its rows are two lines tall.
      await page.emulateMedia({ media: 'print' })
      expect((await boxOf(row(chart, 'Design'))).height).toBeLessThanOrEqual(60)
    })
  })
})

/*
 * docs/components/gantt-spec.md#gantt-recipe-contract: Edit dates repeats on
 * every row, so the recipe paints it as a neutral outline button; the
 * editor's Save stays the solid primary.
 */
test.describe('Gantt recipe per-row buttons @component:GhostGantt', () => {
  const editDates = (chart: Locator, title: string) =>
    row(chart, title).locator('[data-part="edit-button"]')

  test('Edit dates is a quiet outline button with readable text, hover and focus in every flagship palette', async ({
    page,
    playgroundUrl,
  }) => {
    for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        const chart = await openRecipe(page, playgroundUrl, { theme, mode })
        for (const title of ['Design', 'Build']) {
          await expectQuietButton(
            editDates(chart, title),
            `${theme} ${mode} ${title}`,
            // It can cover the dates, so it is filled like its row.
            { filled: true },
          )
        }
      }
    }
  })

  test('Cancel in the editor is quiet beside Save in every flagship palette', async ({
    page,
    playgroundUrl,
  }) => {
    const editor = page.getByRole('dialog', { name: 'Edit dates: Build' })
    const cancel = editor.locator('[data-part="cancel"]')
    for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        const chart = await openRecipe(page, playgroundUrl, { theme, mode })
        await row(chart, 'Build').focus()
        await page.keyboard.press('Enter')
        await expect(editor).toBeVisible()
        await expectQuietButton(cancel, `${theme} ${mode} Cancel`)
        await expect(editor.locator('button[type="submit"]')).not.toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)',
        )
      }
    }
    await expectQuietButtonDefers(cancel, "[data-part='cancel']", 'Cancel')
  })

  test('a consumer rule wins over the quiet look and forced colors repaint it', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openRecipe(page, playgroundUrl)
    await expectQuietButtonDefers(
      editDates(chart, 'Design'),
      "[data-part='edit-button']",
      'Edit dates',
    )
  })
})

const densities = ['compact', 'comfortable', 'spacious'] as const
const widths = [1280, 390] as const
const modes = ['light', 'dark'] as const

test.describe('Gantt recipe visual references', { tag: '@visual' }, () => {
  test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

  for (const density of densities) {
    for (const width of widths) {
      test(`${density} at ${String(width)}px matches snapshots in light and dark`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        for (const mode of modes) {
          const chart = await openRecipe(page, playgroundUrl, {
            density,
            mode,
          })
          await holdPreview(page, chart)
          await expect(page.locator('[data-ghost-gantt]')).toHaveScreenshot(
            `gantt-recipe-${density}-${String(width)}-${mode}.png`,
          )
          await releasePreview(page)
        }
      })
    }
  }

  for (const width of widths) {
    test(`dir="rtl" at ${String(width)}px matches snapshots`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const chart = await openRecipe(page, playgroundUrl, { dir: 'rtl' })
      await holdPreview(page, chart)
      await expect(page.locator('[data-ghost-gantt]')).toHaveScreenshot(
        `gantt-recipe-rtl-${String(width)}.png`,
      )
      await releasePreview(page)
    })
  }

  for (const width of widths) {
    test(`a wider Task column at ${String(width)}px matches snapshots`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const chart = await openRecipe(page, playgroundUrl)
      await page.addStyleTag({
        content: '.release-plan-chart { --ghost-gantt-task-width: 16rem; }',
      })
      await expect(row(chart, 'Build')).toBeVisible()
      await expect(page.locator('[data-ghost-gantt]')).toHaveScreenshot(
        `gantt-recipe-task-width-${String(width)}.png`,
      )
    })
  }

  test('forced colors matches snapshots', async ({ page, playgroundUrl }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    const chart = await openRecipe(page, playgroundUrl)
    await holdPreview(page, chart)
    await expect(page.locator('[data-ghost-gantt]')).toHaveScreenshot(
      'gantt-recipe-forced-colors.png',
    )
    await releasePreview(page)
  })
})
