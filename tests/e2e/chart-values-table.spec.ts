import type { Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { doubleTextSize } from '../support/chart-text'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Leaving out the values table, and the line chart's legend for one series
 * (docs/components/line-chart-spec.md#values-table-amendment), on the fixture
 * page apps/playground/chart-values-table.html.
 */

async function open(page: Page, playgroundUrl: string, chart: string) {
  const url = new URL('/chart-values-table.html', playgroundUrl)
  url.searchParams.set('chart', chart)
  await page.goto(url.href)
  const root = page.locator('.chart')
  await expect(root.getByRole('grid')).toBeVisible()
  return root
}

/** Changes the chart from outside, so that focus stays where it is. */
const change = (page: Page, options: Record<string, unknown>) =>
  page.evaluate((detail) => {
    window.dispatchEvent(new CustomEvent('chart-options', { detail }))
  }, options)

/** Where the readout covers the heading or the plot, or leaves the chart. */
const readoutProblems = (page: Page) =>
  page.evaluate(() => {
    const box = (selector: string) => {
      const element = document.querySelector(selector)
      if (!element) throw new Error(`${selector} is not rendered`)
      return element.getBoundingClientRect()
    }
    const readout = box('[data-part="readout"]')
    const chart = box('.chart')
    return Object.entries({
      heading: readout.top < box('h1').bottom - 0.5,
      plot: readout.bottom > box('[role="grid"]').top + 1,
      left: readout.left < chart.left - 0.5,
      right: readout.right > chart.right + 0.5,
    })
      .filter(([, wrong]) => wrong)
      .map(([name]) => name)
  })

for (const [component, chart] of [
  ['GhostLineChart', 'line'],
  ['GhostBarChart', 'bar'],
  ['GhostComboChart', 'combo'],
  ['GhostScatterChart', 'scatter'],
] as const) {
  test.describe(`${chart} chart values table @component:${component}`, () => {
    test('leaving out the table keeps focus in the chart @cross-browser', async ({
      page,
      playgroundUrl,
    }) => {
      const root = await open(page, playgroundUrl, chart)
      const stop = root.locator('[role="gridcell"][tabindex="0"]')
      const toggle = root.locator('[data-part="table-toggle"]')
      await stop.focus()
      await page.keyboard.press('ArrowRight')
      await expect(stop).toBeFocused()
      const name = (await stop.getAttribute('aria-label')) ?? ''

      await toggle.focus()
      await change(page, { valuesTable: 'none' })
      await expect(toggle).toHaveCount(0)
      await expect(stop).toBeFocused()
      await expect(stop).toHaveAccessibleName(name)
      // The keys work from there.
      await page.keyboard.press('ArrowRight')
      await expect(stop).toBeFocused()
      await expect(stop).not.toHaveAccessibleName(name)

      // A button in the table goes to its own value.
      await change(page, { valuesTable: 'visible' })
      const value = root.locator('[data-part="table-button"]').first()
      await value.focus()
      await expect(value).toBeFocused()
      await change(page, { valuesTable: 'none' })
      await expect(root.getByRole('table')).toHaveCount(0)
      await expect(root.getByRole('gridcell').first()).toBeFocused()
    })

    test('without a table the plot is the only Tab stop', async ({
      page,
      playgroundUrl,
    }) => {
      const root = await open(page, playgroundUrl, chart)
      await change(page, { valuesTable: 'none' })
      await expect(root.locator('[data-part="table-toggle"]')).toHaveCount(0)
      await page.keyboard.press('Tab')
      await expect(
        root.locator('[role="gridcell"][tabindex="0"]'),
      ).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(
        page.getByRole('button', { name: 'After the chart' }),
      ).toBeFocused()
      await expectNoAxeViolations(page, { include: '.chart' })
    })
  })
}

test.describe('line chart with one series @component:GhostLineChart', () => {
  for (const text of ['normal', 'double'] as const) {
    test(`the readout is whole without a legend, ${text} text size`, async ({
      page,
      playgroundUrl,
    }) => {
      if (text === 'double') await doubleTextSize(page)
      const root = await open(page, playgroundUrl, 'line')
      const legend = root.locator('[data-part="legend"]')
      const plot = root.locator('[data-part="plot"]')
      const rem = text === 'double' ? 32 : 16
      for (const width of [168, 240, 343]) {
        await root.evaluate((element, px) => {
          element.style.inlineSize = `${String(px)}px`
        }, width)
        await change(page, { oneSeries: false })
        await expect(legend).toHaveCount(1)
        await expect(plot).toHaveCSS(
          'margin-block-start',
          `${String((width < 16 * rem ? 3 : 1) * rem)}px`,
        )
        await change(page, { oneSeries: true })
        await expect(legend).toHaveCount(0)
        await expect(plot).toHaveCSS('margin-block-start', `${String(rem)}px`)
        await root.locator('[role="gridcell"][tabindex="0"]').focus()
        await page.keyboard.press('Home')
        for (const label of ['W1', 'W2', 'W3', 'W4']) {
          await expect(
            root.locator('[data-part="readout-heading"]'),
          ).toHaveText(label)
          // The plot is measured again after its room changed.
          await expect.poll(() => readoutProblems(page)).toEqual([])
          await page.keyboard.press('ArrowRight')
        }
      }
    })
  }
})
