import type { Locator, Page } from '@playwright/test'

import { axeScan, expectNoAxeViolations } from '../support/axe'
import { doubleTextSize, expectChartTextFits } from '../support/chart-text'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostScatterChart browser evidence (docs/components/scatter-chart-spec.md,
 * "Test plan"): keys in both directions, the pointer, touch, points that cover
 * each other, large text and forced colors.
 */

const part = (scope: Page | Locator, name: string) =>
  scope.locator(`[data-part='${name}']`)

const cell = (page: Page, name: string) =>
  page.getByRole('gridcell', { name: new RegExp(`${name}:`) })

async function centerOf(target: Locator) {
  await target.scrollIntoViewIfNeeded()
  const box = await target.boundingBox()
  if (!box) throw new Error('Nothing is drawn')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

test.describe('GhostScatterChart @component:GhostScatterChart', () => {
  test('navigation keys: Tab, arrows, Home, End, Ctrl+Home and Ctrl+End @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'scatter-chart/two-groups')
    const first = cell(page, 'Platform, GV-1061')
    await first.focus()
    const press = async (key: string, name: string) => {
      await page.keyboard.press(key)
      await expect(cell(page, name)).toBeFocused()
    }
    await press('ArrowRight', 'Platform, GV-1042')
    await press('ArrowRight', 'Platform, GV-1045')
    await press('ArrowLeft', 'Platform, GV-1042')
    // 40 lines: 30 is nearer than 75.
    await press('ArrowDown', 'Design, GV-1043')
    await press('End', 'Design, GV-1062')
    await press('ArrowRight', 'Design, GV-1062')
    await press('Home', 'Design, GV-1043')
    await press('Control+Home', 'Platform, GV-1061')
    await press('ArrowUp', 'Platform, GV-1061')
    await press('Control+End', 'Design, GV-1062')
    // One Tab stop: the next one is the button after the plot.
    await page.keyboard.press('Tab')
    await expect(part(page, 'table-toggle')).toBeFocused()
    await press('Shift+Tab', 'Design, GV-1062')
  })

  test('Down then Up returns to the same point @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'scatter-chart/crowded')
    // Seven answers of the first group have an ease of 2 or 3.
    const names = await page
      .getByRole('row', { name: 'New customers' })
      .getByRole('gridcell')
      .evaluateAll((cells) =>
        cells.map((entry) => entry.getAttribute('aria-label')),
      )
    expect(names).toHaveLength(13)
    await page.getByRole('gridcell').first().focus()
    for (const name of names) {
      await expect(page.locator(':focus')).toHaveAttribute(
        'aria-label',
        name ?? '',
      )
      await page.keyboard.press('ArrowDown')
      await expect(page.locator(':focus')).toHaveAttribute(
        'aria-label',
        /^Returning customers/,
      )
      await page.keyboard.press('ArrowUp')
      await expect(page.locator(':focus')).toHaveAttribute(
        'aria-label',
        name ?? '',
      )
      await page.keyboard.press('ArrowRight')
    }
  })

  test('in RTL the x axis and the arrow keys are mirrored', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'scatter-chart/two-groups')
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    await page.reload()
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
      // The direction is read again with the size.
      document.body.style.inlineSize = '40rem'
    })
    await expect(part(page, 'root')).toHaveAttribute('data-dir', 'rtl')
    const low = await centerOf(cell(page, 'Platform, GV-1061'))
    const high = await centerOf(cell(page, 'Platform, GV-1070'))
    expect(low.x).toBeGreaterThan(high.x)
    await cell(page, 'Platform, GV-1061').focus()
    await page.keyboard.press('ArrowLeft')
    await expect(cell(page, 'Platform, GV-1042')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(cell(page, 'Platform, GV-1061')).toBeFocused()
  })

  test('Enter opens a record and closing the dialog returns focus', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'scatter-chart/drill-down')
    const target = cell(page, 'Design, GV-1055')
    await target.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', {
      name: 'Rebuild the settings page',
    })
    await expect(dialog).toContainText('590 lines, 28 hours to review, 24')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(target).toBeFocused()

    // A click on a bubble, also away from its center.
    const { x, y } = await centerOf(target)
    await page.mouse.click(x + 10, y - 8)
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(target).toBeFocused()

    // And its button in the table.
    await part(page, 'table-toggle').click()
    const button = page.getByRole('button', { name: /^GV-1055/ })
    await button.click()
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(button).toBeFocused()
  })

  test('hover: the nearest mark, the band keeps it, Escape hides the readout', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'scatter-chart/two-groups')
    const heading = part(page, 'readout-heading')
    // The highest mark, so nothing is in the way up to the band.
    const target = await centerOf(cell(page, 'Platform, GV-1070'))
    await page.mouse.move(target.x - 18, target.y)
    await expect(heading).toHaveText('GV-1070')
    const band = await part(page, 'readout-band').boundingBox()
    if (!band) throw new Error('No band')
    await page.mouse.move(target.x, band.y + band.height / 2, { steps: 5 })
    await expect(heading).toHaveText('GV-1070')
    await page.keyboard.press('Escape')
    await expect(part(page, 'readout')).toHaveCount(0)
    const other = await centerOf(cell(page, 'Design, GV-1062'))
    await page.mouse.move(other.x, other.y)
    await expect(heading).toHaveText('GV-1062')
    await page.mouse.move(other.x, band.y - 40)
    await expect(part(page, 'readout')).toHaveCount(0)
  })

  test('touch: a first tap focuses, a second one opens', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'scatter-chart/drill-down')
    await expect(part(page, 'grid')).toHaveCSS('touch-action', 'pan-y')
    const target = cell(page, 'Platform, GV-1041')
    const at = await centerOf(target)
    const cdp = await page.context().newCDPSession(page)
    const tap = async (x: number, y: number) => {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y, id: 1 }],
      })
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      })
    }
    await tap(at.x, at.y)
    await expect(target).toBeFocused()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await tap(at.x + 3, at.y)
    await expect(
      page.getByRole('dialog', { name: 'Fix login redirect loop' }),
    ).toBeVisible()
  })

  test('points on one place: the readout counts them, keys and table reach each', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'scatter-chart/crowded')
    // Three new customers and nobody else answered 2 and 3.
    const same = page.getByRole('gridcell', {
      name: /Ease of use 2, Usefulness 3$/,
    })
    const count = await same.count()
    expect(count).toBeGreaterThan(2)
    await same.first().focus()
    await expect(part(page, 'readout-overlap')).toHaveText(
      `${String(count - 1)} more points here`,
    )
    const names = new Set<string>()
    for (let step = 0; step < count; step++) {
      names.add(await part(page, 'readout-heading').innerText())
      await page.keyboard.press('ArrowRight')
    }
    expect(names.size).toBe(count)
    await part(page, 'table-toggle').click()
    for (const name of names) {
      await expect(
        page.getByRole('row', { name: `New customers ${name} 2 3` }),
      ).toHaveCount(1)
    }
  })

  test('legend keys: arrows, Home, End, Enter and Space hide and show a group', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'scatter-chart/crowded')
    const button = (name: string) => page.getByRole('button', { name })
    const first = button('New customers')
    const last = button('Returning customers')
    await first.focus()
    await page.keyboard.press('ArrowRight')
    await expect(last).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(first).toBeFocused()
    await page.keyboard.press('End')
    await expect(last).toBeFocused()
    await page.keyboard.press('Home')
    await page.keyboard.press('Enter')
    await expect(first).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByRole('row')).toHaveCount(1)
    await page.keyboard.press('Space')
    await expect(page.getByRole('row')).toHaveCount(2)
    // The toolbar is one Tab stop, and the plot is the next. Its own Tab stop
    // went to the group that was still shown.
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toHaveAttribute(
      'aria-label',
      /^Returning customers/,
    )
  })

  test('a fixed range keeps a point outside of it at the edge', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'scatter-chart/from-zero')
    const clipped = part(page, 'marker').and(page.locator('[data-clipped]'))
    await expect(clipped).toHaveCount(0)
    await page.getByRole('checkbox').check()
    await expect(clipped).toHaveCount(1)
    const grid = await part(page, 'grid').boundingBox()
    const mark = await centerOf(cell(page, 'Gallery'))
    if (!grid) throw new Error('No grid')
    expect(mark.y - grid.y).toBeCloseTo(12, 0)
    await expect(cell(page, 'Gallery')).toHaveAccessibleName(/2\.35 s$/)
  })

  // The width of a phone and of a tablet, with text at 200%.
  for (const width of [375, 960]) {
    test(`labels, readouts and marks fit at 200% text size, ${String(width)}px wide`, async ({
      page,
      playgroundUrl,
    }) => {
      await doubleTextSize(page)
      await page.setViewportSize({ width, height: 900 })
      for (const id of [
        'scatter-chart/two-groups',
        'scatter-chart/drill-down',
        'scatter-chart/crowded',
        'scatter-chart/from-zero',
      ] as const) {
        await test.step(id, async () => {
          await waitForExamplePreview(page, playgroundUrl, id)
          await expectChartTextFits(page, part(page, 'root'))
          // Labels must not take all of the room the marks need.
          const region = await part(page, 'grid').boundingBox()
          expect(region?.width).toBeGreaterThan(24)
          expect(region?.height).toBeGreaterThan(100)
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
          ).toBeLessThanOrEqual(width)
        })
      }
    })
  }

  test('forced colors: marks take the text color and the focused one an outline', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await waitForExamplePreview(page, playgroundUrl, 'scatter-chart/two-groups')
    const target = cell(page, 'Platform, GV-1061')
    await target.focus()
    await page.keyboard.press('ArrowRight')
    await expect(cell(page, 'Platform, GV-1042')).toHaveCSS(
      'outline-style',
      'solid',
    )
    const colors = await part(page, 'marker')
      .first()
      .evaluate((mark) => {
        const style = getComputedStyle(mark)
        const probe = document.createElement('i')
        probe.style.color = 'CanvasText'
        document.body.append(probe)
        return {
          fill: style.fill,
          stroke: style.stroke,
          text: getComputedStyle(probe).color,
        }
      })
    expect(colors.fill).toBe(colors.text)
    expect(colors.stroke).not.toBe(colors.fill)
  })

  for (const id of [
    'two-groups',
    'drill-down',
    'crowded',
    'from-zero',
  ] as const) {
    for (const mode of ['light', 'dark'] as const) {
      test(`${id} passes axe with the table closed and open in ${mode}`, async ({
        page,
        playgroundUrl,
      }) => {
        await axeScan(page, playgroundUrl, `scatter-chart/${id}`, { mode })
        await part(page, 'table-toggle').click()
        await expect(part(page, 'table')).toBeVisible()
        await expectNoAxeViolations(page)
      })
    }
  }
})
