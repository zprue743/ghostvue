import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Test plan of the Gantt print amendment
 * (docs/components/gantt-spec.md#gantt-print-tests). The fixture
 * (apps/playground/gantt-print.html) renders the worked example through the
 * `gantt/print-preview` example on a `.ghost-theme` body, with the opt-in
 * recipe and no consumer CSS for the chart except a `@media screen` cap of
 * the treegrid at 12 rows. Print is emulated with
 * `page.emulateMedia({ media: 'print' })`; page counts and the PDF are
 * Chromium only. The range helpers (item 6) are covered in
 * tests/integration/gantt-print-preview-example.test.ts.
 */

interface Host {
  density?: 'compact' | 'comfortable' | 'spacious'
  dir?: 'rtl'
}

const DISPLAY_ROWS = 30

async function openFixture(
  page: Page,
  playgroundUrl: string,
  host: Host = {},
): Promise<Locator> {
  const url = new URL('/gantt-print.html', playgroundUrl)
  for (const key of ['density', 'dir'] as const) {
    const value = host[key]
    if (value) url.searchParams.set(key, value)
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(url.href)
  const chart = page.getByRole('treegrid', {
    name: 'Release plan',
    exact: true,
  })
  await expect(chart).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return chart
}

/** Opens the preview and picks the worked example's April 1–June 30 range. */
async function openPreview(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Print preview' }).click()
  const preview = page.getByRole('region', { name: 'Print preview' })
  await expect(preview).toBeVisible()
  // Finish first, so the range never inverts on the way.
  for (const [label, value] of [
    ['Finish', '2027-06-30'],
    ['Start', '2027-04-01'],
  ] as const) {
    const field = preview.getByRole('textbox', { name: label, exact: true })
    await field.fill(value)
    await field.blur()
  }
  await expect(
    preview.getByText('Sheet 2 of 2: June 1, 2027 to June 30, 2027, 3 pages'),
  ).toBeVisible()
  return preview
}

function printedPages(page: Page): Locator {
  return page.locator('body > .gantt-print-pages > .gantt-print-page')
}

function row(chart: Locator, title: string): Locator {
  return chart.locator('[data-part="row"]').filter({
    has: chart.page().getByRole('rowheader', { name: title, exact: true }),
  })
}

function css(locator: Locator, property: string): Promise<string> {
  return locator.evaluate(
    (element, name) => getComputedStyle(element).getPropertyValue(name),
    property,
  )
}

/** Row titles whose box shows below the header inside the treegrid's padding box. */
function visibleRowTitles(chart: Locator): Promise<string[]> {
  return chart.evaluate((treegrid) => {
    const box = treegrid.getBoundingClientRect()
    const style = getComputedStyle(treegrid)
    const header = treegrid.querySelector('[data-part="header"]')
    const top = header?.getBoundingClientRect().bottom ?? box.top
    const bottom = box.bottom - Number.parseFloat(style.borderBottomWidth)
    return [...treegrid.querySelectorAll('[data-part="row"]')]
      .filter((element) => {
        const rect = element.getBoundingClientRect()
        return rect.bottom > top + 0.5 && rect.top < bottom - 0.5
      })
      .map(
        (element) =>
          element.querySelector('[role="rowheader"]')?.textContent.trim() ?? '',
      )
  })
}

async function displayRowTitles(chart: Locator): Promise<string[]> {
  return chart
    .locator('[data-part="row"] > [role="rowheader"]')
    .allTextContents()
    .then((titles) => titles.map((title) => title.trim()))
}

test.describe('Gantt print @component:GhostGantt', () => {
  test('the live chart prints every row with no scrolling, sticky cells or controls @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openFixture(page, playgroundUrl)
    const rows = chart.locator('[data-part="row"]')
    await expect(rows).toHaveCount(DISPLAY_ROWS)

    // On screen the cap makes the treegrid scroll after 12 rows.
    await expect(chart).toHaveCSS('overflow-y', 'auto')
    expect((await visibleRowTitles(chart)).length).toBeLessThan(DISPLAY_ROWS)
    expect(
      await chart.evaluate(
        (element) => element.scrollHeight > element.clientHeight,
      ),
    ).toBe(true)
    await expect(chart.locator('[data-part="header"]')).toHaveCSS(
      'position',
      'sticky',
    )

    /*
     * Keyboard focus on Research (row 1), then the pointer over it. Focus
     * starts on the first row, not by Tab: Firefox puts a scrolling treegrid
     * in the tab order ahead of its rows, and the screen cap makes it scroll.
     */
    const kickoff = row(chart, 'Kickoff')
    await kickoff.focus()
    await expect(kickoff).toBeFocused()
    await page.keyboard.press('ArrowDown')
    const research = row(chart, 'Research')
    await expect(research).toBeFocused()
    await research.locator('[data-part="dependencies"]').hover()
    const after = (locator: Locator) =>
      locator.evaluate(
        (element) => getComputedStyle(element, '::after').content,
      )
    expect(await after(research)).toBe('""')
    const resting = await css(
      row(chart, 'Kickoff').locator('[data-part="dates"]'),
      'background-color',
    )
    expect(
      await css(research.locator('[data-part="dates"]'), 'background-color'),
    ).not.toBe(resting)

    const controls = chart.locator(
      '[data-part="edit-button"], [data-part="start-edge"], [data-part="finish-edge"]',
    )
    expect(await chart.locator('[data-part="edit-button"]').count()).toBe(
      DISPLAY_ROWS,
    )
    expect(
      await chart.locator('[data-part="start-edge"]').count(),
    ).toBeGreaterThan(0)
    expect(
      await chart.locator('[data-part="finish-edge"]').count(),
    ).toBeGreaterThan(0)

    await page.emulateMedia({ media: 'print' })

    await expect(chart).toHaveCSS('overflow-x', 'clip')
    await expect(chart).toHaveCSS('overflow-y', 'clip')
    // Not a scroll container: it cannot be scrolled, even programmatically.
    expect(
      await chart.evaluate((element) => {
        element.scrollTop = 200
        element.scrollLeft = 200
        return [element.scrollTop, element.scrollLeft]
      }),
    ).toEqual([0, 0])
    expect(await visibleRowTitles(chart)).toEqual(await displayRowTitles(chart))
    const outside = await chart.evaluate((treegrid) => {
      const box = treegrid.getBoundingClientRect()
      return [...treegrid.querySelectorAll('[data-part="row"]')].filter(
        (element) => {
          const rect = element.getBoundingClientRect()
          return (
            rect.height === 0 ||
            rect.top < box.top ||
            rect.bottom > box.bottom + 0.5
          )
        },
      ).length
    })
    expect(outside).toBe(0)

    await expect(chart.locator('[data-part="header"]')).toHaveCSS(
      'position',
      'relative',
    )
    await expect(chart.locator('[data-part="header"]')).toHaveCSS(
      'z-index',
      '3',
    )
    const titles = chart.locator('[data-part="title"]')
    for (const position of await titles.evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).position),
    )) {
      expect(position).toBe('relative')
    }
    for (const display of await controls.evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).display),
    )) {
      expect(display).toBe('none')
    }
    // Toggle and error parts are not controls and stay.
    await expect(
      row(chart, 'Localization').locator('[data-part="toggle"]'),
    ).toBeVisible()

    expect(
      await css(research.locator('[data-part="dates"]'), 'background-color'),
    ).toBe(resting)
    expect(await after(research)).toBe('none')
  })

  test('fills print in the light palette whatever the system scheme @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openFixture(page, playgroundUrl)
    const bar = row(chart, 'Kickoff').locator('[data-part="bar"]')
    await expect(page.locator('[data-ghost-mode]')).toHaveCount(0)

    await page.emulateMedia({ media: 'screen', colorScheme: 'light' })
    const light = await css(bar, 'background-color')
    await page.emulateMedia({ media: 'screen', colorScheme: 'dark' })
    expect(await css(bar, 'background-color')).not.toBe(light)

    await page.emulateMedia({ media: 'print', colorScheme: 'dark' })
    expect(await css(bar, 'background-color')).toBe(light)
    expect(await css(bar, 'print-color-adjust')).toBe('exact')
    expect(await css(chart, 'print-color-adjust')).toBe('exact')

    // The milestone diamond inherits it too (Launch prints on June's sheet).
    await page.emulateMedia({ media: 'screen' })
    await openPreview(page)
    await page.emulateMedia({ media: 'print', colorScheme: 'dark' })
    const june = printedPages(page).nth(3).getByRole('treegrid')
    expect(
      await css(
        row(june, 'Launch').locator('[data-part="milestone"]'),
        'print-color-adjust',
      ),
    ).toBe('exact')
  })

  for (const density of ['compact', 'comfortable', 'spacious'] as const) {
    test(`print rows are two text lines tall at ${density} density @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const chart = await openFixture(page, playgroundUrl, { density })
      const kickoff = row(chart, 'Kickoff')
      const screenHeight = (await kickoff.boundingBox())?.height ?? 0
      await page.emulateMedia({ media: 'print' })
      const expected = await chart.evaluate((treegrid) => {
        const probe = document.createElement('div')
        probe.style.blockSize =
          'calc(2.25rem + 2 * var(--ghost-space-inset-xs))'
        treegrid.append(probe)
        const height = probe.getBoundingClientRect().height
        probe.remove()
        return height
      })
      const printHeight = (await kickoff.boundingBox())?.height ?? 0
      expect(printHeight).toBeCloseTo(expected, 1)
      expect(printHeight).toBeLessThan(screenHeight)

      // An app's row height still wins in print.
      await page.addStyleTag({
        content: '.gantt-print-demo__chart { --ghost-gantt-row-height: 70px; }',
      })
      expect((await kickoff.boundingBox())?.height).toBeCloseTo(70, 1)
    })
  }

  test('a row window shows its rows under the header without a stacking context on rows @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl)
    await openPreview(page)
    await page.emulateMedia({ media: 'print' })

    // Sheet 1, page 2: window start 12, 12 rows.
    const wrapper = printedPages(page).nth(1)
    expect(await css(wrapper, '--ghost-gantt-window-start')).toBe('12')
    expect(await css(wrapper, '--ghost-gantt-window-rows')).toBe('12')
    const chart = wrapper.getByRole('treegrid')
    await wrapper.scrollIntoViewIfNeeded()

    const geometry = await chart.evaluate((treegrid) => {
      const style = getComputedStyle(treegrid)
      const header = treegrid.querySelector('[data-part="header"]')
      const rows = [...treegrid.querySelectorAll('[data-part="row"]')]
      const first = rows[0]
      if (!header || !first) throw new Error('chart is not rendered')
      return {
        height: treegrid.getBoundingClientRect().height,
        header: header.getBoundingClientRect().height,
        row: first.getBoundingClientRect().height,
        // The declared hairline: print can match the 2dppx token (0.5px),
        // which the border box rounds up to a device pixel.
        borders:
          2 *
          Number.parseFloat(
            style.getPropertyValue('--ghost-border-hairline-width'),
          ),
      }
    })
    expect(geometry.height).toBeCloseTo(
      geometry.header + 12 * geometry.row + geometry.borders,
      1,
    )

    // The element painted at the first and last row slots.
    const titles = await displayRowTitles(chart)
    const atSlot = (slot: number) =>
      chart.evaluate((treegrid, index) => {
        const box = treegrid.getBoundingClientRect()
        const style = getComputedStyle(treegrid)
        const header = treegrid.querySelector('[data-part="header"]')
        const row = treegrid.querySelector('[data-part="row"]')
        if (!header || !row) return ''
        const y =
          box.top +
          Number.parseFloat(style.borderTopWidth) +
          header.getBoundingClientRect().height +
          (index + 0.5) * row.getBoundingClientRect().height
        const x = box.left + Number.parseFloat(style.borderLeftWidth) + 8
        const hit = document
          .elementFromPoint(x, y)
          ?.closest('[data-part="row"]')
        return (
          hit?.querySelector('[role="rowheader"]')?.textContent.trim() ?? ''
        )
      }, slot)
    expect(await atSlot(0)).toBe(titles[12])
    expect(await atSlot(11)).toBe(titles[23])
    expect(await visibleRowTitles(chart)).toEqual(titles.slice(12, 24))

    // Prototype (row 13) to Pilot (row 15): the run starts at Prototype's center.
    const connector = chart.locator(
      '[data-part="connector"][style*="--ghost-gantt-from-row: 13;"]',
    )
    await expect(connector).toHaveCount(1)
    const prototype = await row(chart, 'Prototype').boundingBox()
    const connectorBox = await connector.boundingBox()
    if (!prototype || !connectorBox) throw new Error('not rendered')
    expect(connectorBox.y).toBeCloseTo(prototype.y + prototype.height / 2, 0)

    const header = await chart.locator('[data-part="header"]').boundingBox()
    const loadTesting = await row(chart, 'Load testing').boundingBox()
    const today = await chart.locator('[data-part="today"]').boundingBox()
    if (!header || !loadTesting || !today) throw new Error('not rendered')
    expect(today.y).toBeLessThanOrEqual(header.y + header.height + 0.5)
    expect(today.y + today.height).toBeGreaterThanOrEqual(
      loadTesting.y + loadTesting.height - 0.5,
    )

    const rowStyles = await chart
      .locator('[data-part="row"]')
      .evaluateAll((elements) =>
        elements.map((element) => {
          const style = getComputedStyle(element)
          return `${style.translate}|${style.transform}|${style.zIndex}`
        }),
      )
    expect(new Set(rowStyles)).toEqual(new Set(['none|none|auto']))
    const shift = `0px -${String(12 * geometry.row)}px`
    for (const part of ['today', 'connector']) {
      for (const translate of await chart
        .locator(`[data-part="${part}"]`)
        .evaluateAll((elements) =>
          elements.map((element) => getComputedStyle(element).translate),
        )) {
        expect(translate).toBe(shift)
      }
    }
  })

  test('the preview prints six pages with repeated headings and clipped Build segments @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl)
    await openPreview(page)
    await page.emulateMedia({ media: 'print' })

    const pages = printedPages(page)
    await expect(pages).toHaveCount(6)
    const captions = await pages
      .locator('.gantt-print-page__caption')
      .allTextContents()
    expect(
      captions.map((caption) => caption.split(' · ').slice(1).join(' · ')),
    ).toEqual([
      'April 1, 2027 to May 31, 2027 · sheet 1 of 2, page 1 of 3',
      'April 1, 2027 to May 31, 2027 · sheet 1 of 2, page 2 of 3',
      'April 1, 2027 to May 31, 2027 · sheet 1 of 2, page 3 of 3',
      'June 1, 2027 to June 30, 2027 · sheet 2 of 2, page 1 of 3',
      'June 1, 2027 to June 30, 2027 · sheet 2 of 2, page 2 of 3',
      'June 1, 2027 to June 30, 2027 · sheet 2 of 2, page 3 of 3',
    ])

    for (let index = 0; index < 6; index += 1) {
      const wrapper = pages.nth(index)
      const chart = wrapper.locator('[data-part="treegrid"]')
      const sheetOne = index < 3
      await expect(wrapper).toHaveCSS(
        'break-before',
        index === 0 ? 'auto' : 'page',
      )
      const header = chart.locator('[data-part="header"]')
      await expect(header.getByRole('columnheader')).toHaveText([
        'Task',
        'Dates',
        'Dependencies',
      ])
      await expect(header.locator('[data-gantt-month]')).toHaveText(
        sheetOne ? ['April 2027', 'May 2027'] : ['June 2027'],
      )
      for (const display of await header
        .locator('[data-gantt-day]')
        .evaluateAll((elements) =>
          elements.map((element) => getComputedStyle(element).display),
        )) {
        expect(display).toBe('none')
      }

      const build = row(chart, 'Build')
      await expect(build.locator('[data-part="dates"]')).toHaveText(
        'May 24 to June 11, 19 days',
      )
      const buildBar = build.locator('[data-part="bar"]')
      if (sheetOne) {
        await expect(buildBar).toHaveAttribute('data-clipped-finish', '')
        await expect(buildBar).not.toHaveAttribute('data-clipped-start', '')
        await expect(buildBar).toHaveCSS('width', '48px')
        await expect(
          row(chart, 'Review').locator('[data-part="bar"]'),
        ).toHaveCount(0)
        await expect(
          row(chart, 'Design').locator('[data-part="bar"]'),
        ).toHaveCount(1)
      } else {
        await expect(buildBar).toHaveAttribute('data-clipped-start', '')
        await expect(buildBar).not.toHaveAttribute('data-clipped-finish', '')
        await expect(buildBar).toHaveCSS('width', '66px')
        await expect(
          row(chart, 'Design').locator('[data-part="bar"]'),
        ).toHaveCount(0)
        await expect(
          row(chart, 'Review').locator('[data-part="bar"]'),
        ).toHaveCount(1)
      }
      await expect(chart.locator('[data-part="row"]')).toHaveCount(DISPLAY_ROWS)
      await expect(
        row(chart, 'Localization').locator('[data-part="toggle"]'),
      ).not.toHaveAttribute('data-expanded', '')
      await expect(chart.getByText(/ strings$/)).toHaveCount(0)
      // Read-only copies: no controls even before the print rules hide them.
      await expect(chart.locator('[data-part="edit-button"]')).toHaveCount(0)
    }
    // Today (May 12) is on sheet 1 only.
    await expect(pages.nth(0).locator('[data-part="today"]')).toHaveCount(1)
    await expect(pages.nth(3).locator('[data-part="today"]')).toHaveCount(0)
  })

  test('the preview PDF has six pages, each showing exactly its window', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl)
    await openPreview(page)

    const pdf = await page.pdf({
      preferCSSPageSize: true,
      printBackground: false,
    })
    // Page objects, not the /Pages tree node.
    const pageObjects = pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g)
    expect(pageObjects).toHaveLength(6)

    await page.emulateMedia({ media: 'print' })
    const pages = printedPages(page)
    const titles = await displayRowTitles(pages.nth(0).getByRole('treegrid'))
    const windows = [
      [0, 12],
      [12, 24],
      [24, 30],
    ]
    for (let index = 0; index < 6; index += 1) {
      const wrapper = pages.nth(index)
      await wrapper.scrollIntoViewIfNeeded()
      const [start, end] = windows[index % 3] ?? [0, 0]
      expect(await visibleRowTitles(wrapper.getByRole('treegrid'))).toEqual(
        titles.slice(start, end),
      )
    }
  })

  test('theme print defaults still hide the editor and the pages sit outside any dialog @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openFixture(page, playgroundUrl)
    await row(chart, 'Kickoff').locator('[data-part="edit-button"]').click()
    const editor = page.getByRole('dialog', { name: 'Edit dates: Kickoff' })
    await expect(editor).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    await expect(editor).toBeHidden()
    await page.emulateMedia({ media: 'screen' })
    await page.keyboard.press('Escape')
    await expect(editor).toBeHidden()

    await openPreview(page)
    const container = page.locator('.gantt-print-pages')
    expect(
      await container.evaluate((element) => ({
        parent: element.parentElement?.tagName,
        inDialog: Boolean(element.closest('[class*="ghost-dialog-"]')),
      })),
    ).toEqual({ parent: 'BODY', inDialog: false })

    // While the preview is open only the pages print; closed, the live chart does.
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('#app')).toBeHidden()
    await expect(printedPages(page).first()).toBeVisible()
    await page.emulateMedia({ media: 'screen' })
    await page.getByRole('button', { name: 'Close' }).click()
    await page.emulateMedia({ media: 'print' })
    await expect(chart).toBeVisible()
  })

  test('single-class consumer rules override the print row height and window size @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl)
    await openPreview(page)
    await page.emulateMedia({ media: 'print' })
    const chart = printedPages(page).nth(1).getByRole('treegrid')
    await chart.evaluate((treegrid) => {
      treegrid.classList.add('print-window-probe')
      treegrid
        .querySelector('[data-part="row"]')
        ?.classList.add('print-row-probe')
    })
    await page.addStyleTag({
      content:
        '.print-window-probe { block-size: 300px; } .print-row-probe { block-size: 40px; }',
    })
    await expect(chart).toHaveCSS('height', '300px')
    await expect(chart.locator('.print-row-probe')).toHaveCSS('height', '40px')
  })

  test('the preview keeps its Task column when the page widens the chart', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openFixture(page, playgroundUrl)
    await page.addStyleTag({
      content: '[data-ghost-gantt] { --ghost-gantt-task-width: 20rem; }',
    })
    const title = (target: Locator) =>
      target.locator('[data-part="header"] > [data-part="title"]')
    await expect(title(chart)).toHaveCSS('width', '320px')
    await openPreview(page)
    await expect(
      title(page.locator('.gantt-print-preview__sheet').first()),
    ).toHaveCSS('width', '160px')
    await page.emulateMedia({ media: 'print' })
    const printed = printedPages(page).first().getByRole('treegrid')
    await expect(title(printed)).toHaveCSS('width', '160px')
    // The whole timeline is on the paper.
    const overflow = await printed.evaluate((element) => {
      const page = element.closest('.gantt-print-page')
      if (!page) throw new Error('The chart is not on a printed page')
      return (
        element.getBoundingClientRect().right -
        page.getBoundingClientRect().right
      )
    })
    expect(overflow).toBeLessThanOrEqual(1)
  })

  test('pages fit the row height an app sets on the chart @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl)
    await page.addStyleTag({
      content: '[data-ghost-gantt] { --ghost-gantt-row-height: 70px; }',
    })
    await page.getByRole('button', { name: 'Print preview' }).click()
    const preview = page.getByRole('region', { name: 'Print preview' })
    for (const [label, value] of [
      ['Finish', '2027-06-30'],
      ['Start', '2027-04-01'],
    ] as const) {
      const field = preview.getByRole('textbox', { name: label, exact: true })
      await field.fill(value)
      await field.blur()
    }
    // Letter: ⌊(720 − 32 − 52 − 2) / 70⌋ = 9 rows a page, so 30 rows take 4.
    await expect(
      preview.getByText('Sheet 2 of 2: June 1, 2027 to June 30, 2027, 4 pages'),
    ).toBeVisible()

    await page.emulateMedia({ media: 'print' })
    const pages = printedPages(page)
    await expect(pages).toHaveCount(8)
    const titles = await displayRowTitles(pages.nth(0).getByRole('treegrid'))
    const printed: string[] = []
    for (let index = 0; index < 4; index += 1) {
      const chart = pages.nth(index).getByRole('treegrid')
      await expect(chart.locator('[data-part="row"]').first()).toHaveCSS(
        'height',
        '70px',
      )
      await pages.nth(index).scrollIntoViewIfNeeded()
      printed.push(...(await visibleRowTitles(chart)))
    }
    // Every row prints once, in order: none is cut at a page's end.
    expect(printed).toEqual(titles)
  })

  test('pages under a local class-only theme host keep the theme tokens @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl)
    // The default theme on a local wrapper only, with no theme host on <body>.
    await page.evaluate(() => {
      document.body.classList.remove('ghost-theme')
      document.querySelector('#app')?.classList.add('ghost-theme')
    })
    const preview = await openPreview(page)
    const screenHeader = preview
      .getByRole('treegrid')
      .first()
      .locator('[data-part="header"]')
    const screenHeight = await screenHeader.evaluate(
      (element) => element.getBoundingClientRect().height,
    )
    expect(screenHeight).toBeGreaterThan(0)

    await page.emulateMedia({ media: 'print' })
    const chart = printedPages(page).first().getByRole('treegrid')
    expect(
      (await css(chart, '--ghost-surface-bg')).trim().length,
    ).toBeGreaterThan(0)
    expect(
      await chart
        .locator('[data-part="header"]')
        .evaluate((element) => element.getBoundingClientRect().height),
    ).toBe(screenHeight)
    await expect(chart.locator('[data-part="bar"]').first()).not.toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)',
    )
  })

  test('axe passes on the screen preview, which shows one chart per sheet @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl)
    const preview = await openPreview(page)
    await expect(preview.getByRole('treegrid')).toHaveCount(2)
    await expect(page.locator('.gantt-print-pages')).toHaveCSS(
      'display',
      'none',
    )
    await expectNoAxeViolations(page)
  })
})

test.describe('Gantt print visual references', { tag: '@visual' }, () => {
  for (const [name, index, host] of [
    ['page-1', 0, {}],
    ['page-4', 3, {}],
    ['page-1-rtl', 0, { dir: 'rtl' }],
  ] as const) {
    test(`printed ${name} matches snapshots`, async ({
      page,
      playgroundUrl,
    }) => {
      await openFixture(page, playgroundUrl, host)
      await openPreview(page)
      await page.emulateMedia({ media: 'print' })
      const wrapper = printedPages(page).nth(index)
      await wrapper.scrollIntoViewIfNeeded()
      await expect(wrapper).toHaveScreenshot(`gantt-print-${name}.png`)
    })
  }
})
