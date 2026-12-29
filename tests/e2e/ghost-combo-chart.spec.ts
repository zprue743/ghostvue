import type { Locator, Page } from '@playwright/test'

import { axeScan, expectNoAxeViolations } from '../support/axe'
import { doubleTextSize, expectChartTextFits } from '../support/chart-text'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostComboChart browser evidence (docs/components/combo-chart-spec.md, "Test
 * plan"): one x position for bars and markers, keys through both lists, a line
 * that stays visible on a solid bar, the pointer, touch and large text.
 */

const part = (scope: Page | Locator, name: string) =>
  scope.locator(`[data-part='${name}']`)

const cell = (page: Page, name: string) =>
  page.getByRole('gridcell', { name: new RegExp(`^${name}:`) })

async function boxOf(target: Locator) {
  const box = await target.boundingBox()
  if (!box) throw new Error('Nothing is drawn')
  return { ...box, x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function centerOf(target: Locator) {
  await target.scrollIntoViewIfNeeded()
  return boxOf(target)
}

/** The middle of each marker and of the bars at its point, read in one layout. */
const centers = (page: Page) =>
  part(page, 'marker').evaluateAll((markers) => {
    const middle = (element: Element) => {
      const { left, width } = element.getBoundingClientRect()
      return left + width / 2
    }
    return markers.map((marker) => {
      const point = marker.getAttribute('data-point-index') ?? ''
      const bars = Array.from(
        document.querySelectorAll(
          `[data-part='bar'][data-point-index='${point}']`,
        ),
        middle,
      )
      return {
        marker: middle(marker),
        bars: bars.reduce((sum, bar) => sum + bar, 0) / bars.length,
        count: bars.length,
      }
    })
  })

async function mirror(page: Page) {
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl'
    // The direction is read again with the size.
    document.body.style.inlineSize = '40rem'
  })
  await expect(part(page, 'root')).toHaveAttribute('data-dir', 'rtl')
}

test.describe('GhostComboChart @component:GhostComboChart', () => {
  for (const width of [375, 960]) {
    test(`bars and markers share one x position at ${String(width)}px @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await waitForExamplePreview(page, playgroundUrl, 'combo-chart/two-axes')
      await expect(part(page, 'marker')).toHaveCount(12)
      for (const point of await centers(page))
        expect(Math.abs(point.marker - point.bars)).toBeLessThan(0.6)
      // Side by side: in the middle of the pair.
      await waitForExamplePreview(page, playgroundUrl, 'combo-chart/gaps')
      await expect(part(page, 'marker')).toHaveCount(5)
      const [, second] = await centers(page)
      expect(second?.count).toBe(2)
      expect(
        Math.abs((second?.marker ?? 0) - (second?.bars ?? 1)),
      ).toBeLessThan(0.6)
    })
  }

  test('both zeros are at the same height', async ({ page, playgroundUrl }) => {
    await waitForExamplePreview(page, playgroundUrl, 'combo-chart/two-axes')
    const zero = (axis: string) =>
      part(part(page, axis), 'tick').filter({ hasText: /^0(\.0)?$/ })
    const bars = await boxOf(zero('axis-value'))
    const lines = await boxOf(zero('axis-line-value'))
    expect(Math.abs(bars.y - lines.y)).toBeLessThan(0.6)
  })

  test('navigation keys: Tab, arrows, Home, End, Ctrl+Home and Ctrl+End @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'combo-chart/sales-and-plan',
    )
    await cell(page, 'Online, Jan').focus()
    const press = async (key: string, name: string) => {
      await page.keyboard.press(key)
      await expect(cell(page, name)).toBeFocused()
    }
    await press('ArrowRight', 'Online, Feb')
    await press('ArrowDown', 'Stores, Feb')
    await press('ArrowDown', 'Plan, Feb')
    await press('ArrowDown', 'Plan, Feb')
    await press('ArrowLeft', 'Plan, Jan')
    await press('End', 'Plan, Aug')
    await press('ArrowRight', 'Plan, Aug')
    await press('Home', 'Plan, Jan')
    await press('ArrowUp', 'Stores, Jan')
    await press('Control+End', 'Plan, Aug')
    await press('Control+Home', 'Online, Jan')
    await press('ArrowUp', 'Online, Jan')
    // One Tab stop: the next one is the button after the plot.
    await page.keyboard.press('Tab')
    await expect(part(page, 'table-toggle')).toBeFocused()
    await press('Shift+Tab', 'Online, Jan')
  })

  test('arrow keys pass every series once, over missing values, in both directions @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'combo-chart/gaps')
    const series = ['Opened', 'Closed', 'Change of the backlog']
    // Every value once: down the series of a week, then on to the next week.
    const walk = async (next: string) => {
      await page.keyboard.press('Control+Home')
      for (let week = 1; week <= 6; week++) {
        const down = week % 2 === 1
        const order = down ? series : [...series].reverse()
        for (const [i, name] of order.entries()) {
          await expect(
            cell(page, `${name}, Week ${String(week)}`),
          ).toBeFocused()
          if (i < 2) await page.keyboard.press(down ? 'ArrowDown' : 'ArrowUp')
        }
        await page.keyboard.press(next)
      }
    }
    await cell(page, 'Closed, Week 4').focus()
    await expect(page.locator(':focus')).toHaveAccessibleName(/No data/)
    await walk('ArrowRight')
    await mirror(page)
    const first = await boxOf(cell(page, 'Opened, Week 1'))
    const last = await boxOf(cell(page, 'Opened, Week 6'))
    expect(first.x).toBeGreaterThan(last.x)
    await walk('ArrowLeft')
  })

  test('legend keys: arrows, Home, End, Enter and Space hide and show a series', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'combo-chart/gaps')
    const button = (name: string) => page.getByRole('button', { name })
    const first = button('Opened')
    const last = button('Change of the backlog')
    await first.focus()
    await page.keyboard.press('ArrowRight')
    await expect(button('Closed')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(first).toBeFocused()
    await page.keyboard.press('End')
    await expect(last).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(last).toHaveAttribute('aria-pressed', 'false')
    await expect(part(page, 'marker')).toHaveCount(0)
    await expect(page.getByRole('row')).toHaveCount(2)
    await page.keyboard.press('Space')
    await expect(page.getByRole('row')).toHaveCount(3)
    await page.keyboard.press('Home')
    await expect(first).toBeFocused()
    // The toolbar is one Tab stop, and the plot is the next.
    await page.keyboard.press('Tab')
    await expect(cell(page, 'Opened, Week 1')).toBeFocused()
  })

  test('Enter and a press open a value, and say when there is nothing to open', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'combo-chart/two-axes')
    const result = page.getByRole('status').last()
    await cell(page, 'Deployments, Week 3').focus()
    await page.keyboard.press('Enter')
    await expect(result).toHaveText('Deployments in Week 3: 17 releases.')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(result).toHaveText('Errors in Week 3: 2.6 per 1,000.')
    await expect(cell(page, 'Error rate, Week 3')).toHaveAttribute(
      'aria-current',
      'true',
    )

    // The marker lies on the bar of its week and is taken first.
    const marker = await centerOf(cell(page, 'Error rate, Week 11'))
    await page.mouse.click(marker.x + 4, marker.y - 4)
    await expect(result).toHaveText('Errors in Week 11: 1.7 per 1,000.')
    const bar = await boxOf(part(page, 'bar').nth(10))
    await page.mouse.click(bar.x, bar.y + bar.height / 2 - 8)
    await expect(result).toHaveText('Deployments in Week 11: 41 releases.')

    await waitForExamplePreview(page, playgroundUrl, 'combo-chart/gaps')
    await cell(page, 'Change of the backlog, Week 4').focus()
    await page.keyboard.press('Enter')
    await expect(part(page, 'status')).toContainText(
      'No data for Change of the backlog, Week 4',
    )
  })

  test('hover: the readout has every series, and Escape hides it', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'combo-chart/sales-and-plan',
    )
    const target = await centerOf(cell(page, 'Stores, Mar'))
    await page.mouse.move(target.x, target.y)
    await expect(part(page, 'readout-heading')).toHaveText('Mar')
    await expect(part(page, 'readout-row')).toHaveText([
      'Online $51k',
      'Stores $40k',
      'Plan $85k',
    ])
    await expect(part(page, 'readout-total')).toHaveText('Total $91k')
    // The total is of the bars, so it stands before the line.
    const total = await boxOf(part(page, 'readout-total'))
    const line = await boxOf(part(page, 'readout-row').last())
    expect(line.y > total.y || line.x > total.x).toBe(true)
    await page.keyboard.press('Escape')
    await expect(part(page, 'readout')).toHaveCount(0)
  })

  test('touch: a first tap focuses, a second one opens', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'combo-chart/two-axes')
    const target = cell(page, 'Error rate, Week 9')
    const at = await centerOf(target)
    const cdp = await page.context().newCDPSession(page)
    const tap = async () => {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: at.x, y: at.y, id: 1 }],
      })
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      })
    }
    const result = page.getByRole('status').last()
    await tap()
    await expect(target).toBeFocused()
    await expect(result).toContainText('Press Enter on a value')
    await tap()
    await expect(result).toHaveText('Errors in Week 9: 1.8 per 1,000.')
  })

  test('two linked charts show the same week', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'combo-chart/two-charts')
    await page.getByRole('gridcell', { name: /^Deployments, Week 7:/ }).focus()
    await expect(part(page, 'readout-heading')).toHaveText(['Week 7', 'Week 7'])
    await page.keyboard.press('ArrowRight')
    await expect(part(page, 'readout-heading')).toHaveText(['Week 8', 'Week 8'])
  })

  // `currentColor` on `currentColor`: only the casing separates them.
  for (const setting of ['unstyled', 'in forced colors'] as const) {
    test(`a line across a solid bar can be seen, ${setting}`, async ({
      page,
      playgroundUrl,
    }) => {
      if (setting === 'in forced colors')
        await page.emulateMedia({ forcedColors: 'active' })
      await waitForExamplePreview(page, playgroundUrl, 'combo-chart/two-axes')
      if (setting === 'unstyled')
        await page.addStyleTag({
          content: `
            [data-ghost-combo-chart] [data-part='series'] { color: inherit !important }
            [data-ghost-combo-chart] [data-part$='-casing'] { stroke: Canvas !important }
            [data-ghost-combo-chart] [data-part='marker-casing'] { fill: Canvas !important }`,
        })
      // Halfway between the bar's middle and its edge, away from the marker.
      const bar = await centerOf(part(page, 'bar').nth(10))
      const strip = await page.screenshot({
        clip: {
          x: Math.round(bar.x - bar.width / 2 + bar.width / 8),
          y: Math.round(bar.y - bar.height / 2 + 4),
          width: 2,
          height: Math.round(bar.height - 8),
        },
      })
      // Down the bar: solid, casing, line, casing, solid.
      const runs = await page.evaluate(async (data) => {
        const image = new Image()
        image.src = `data:image/png;base64,${data}`
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.width
        canvas.height = image.height
        const context = canvas.getContext('2d')
        if (!context) return []
        context.drawImage(image, 0, 0)
        const { data: pixels } = context.getImageData(0, 0, 1, image.height)
        const dark = Array.from(
          { length: image.height },
          (_, y) => (pixels[y * 4] ?? 0) < 110,
        )
        return dark.filter((value, y) => value !== dark[y - 1])
      }, strip.toString('base64'))
      expect(runs).toEqual([true, false, true, false, true])
    })
  }

  // The width of a phone and of a tablet, with text at 200%.
  for (const width of [375, 960]) {
    test(`labels, readouts and marks fit at 200% text size, ${String(width)}px wide`, async ({
      page,
      playgroundUrl,
    }) => {
      await doubleTextSize(page)
      await page.setViewportSize({ width, height: 900 })
      for (const id of [
        'combo-chart/sales-and-plan',
        'combo-chart/two-axes',
        'combo-chart/gaps',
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

  for (const id of [
    'two-charts',
    'sales-and-plan',
    'two-axes',
    'gaps',
  ] as const) {
    for (const mode of ['light', 'dark'] as const) {
      test(`${id} passes axe with the table closed and open in ${mode}`, async ({
        page,
        playgroundUrl,
      }) => {
        await axeScan(page, playgroundUrl, `combo-chart/${id}`, { mode })
        await part(page, 'table-toggle').first().click()
        await expect(part(page, 'table')).toBeVisible()
        await expectNoAxeViolations(page)
      })
    }
  }
})
