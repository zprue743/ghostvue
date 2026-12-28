import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { doubleTextSize } from '../support/chart-text'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Leaving out the values table, links in it, and the line chart's legend for
 * one series
 * (docs/components/line-chart-spec.md#values-table-amendment), on the fixture
 * page apps/playground/chart-values-table.html.
 */

async function open(
  page: Page,
  playgroundUrl: string,
  chart: string,
  { router = false } = {},
) {
  const url = new URL('/chart-values-table.html', playgroundUrl)
  url.searchParams.set('chart', chart)
  if (router) url.searchParams.set('router', '')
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

const linkTo = (root: Locator, path: string) =>
  root.locator(`a[data-part="table-button"][href$="#${path}"]`)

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

      // So does a link.
      await change(page, { valuesTable: 'visible', links: 'all' })
      await linkTo(root, '/platform/w3').focus()
      await change(page, { valuesTable: 'none' })
      await expect(root.getByRole('table')).toHaveCount(0)
      await expect(stop).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.getByTestId('visits')).toHaveText('/platform/w3')
    })

    test('Tab reaches each link and gets out @cross-browser', async ({
      page,
      playgroundUrl,
    }) => {
      const root = await open(page, playgroundUrl, chart)
      const toggle = root.locator('[data-part="table-toggle"]')
      const after = page.getByRole('button', { name: 'After the chart' })
      // The first value of each series keeps its button, which is no Tab stop.
      await change(page, { links: 'some' })
      await toggle.focus()
      await page.keyboard.press('Enter')
      const links = root.getByRole('table').getByRole('link')
      await expect(links).toHaveCount(6)
      await expect(
        root.locator('button[data-part="table-button"]'),
      ).toHaveCount(2)
      for (const link of await links.all()) {
        await page.keyboard.press('Tab')
        await expect(link).toBeFocused()
      }
      await expectNoAxeViolations(page, { include: '.chart' })
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()

      // The app closes the table while a link has focus.
      await page.keyboard.press('Shift+Tab')
      await expect(links.last()).toBeFocused()
      const lastPath =
        (await links.last().getAttribute('href'))?.replace(/^.*#/, '') ?? ''
      await change(page, { valuesTableOpen: false })
      await expect(links).toHaveCount(0)
      // Focus goes to the same value in the plot.
      const cell = root.locator('[role="gridcell"][tabindex="0"]')
      await expect(cell).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.getByTestId('visits')).toHaveText(lastPath)
      await page.keyboard.press('Tab')
      await expect(toggle).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
    })

    for (const router of [false, true]) {
      test(`a link goes to its address once, ${router ? 'Vue Router' : 'native'} links`, async ({
        context,
        page,
        playgroundUrl,
      }) => {
        const root = await open(page, playgroundUrl, chart, { router })
        const visits = page.getByTestId('visits')
        await change(page, { valuesTable: 'visible', links: 'all' })

        await linkTo(root, '/platform/w2').click()
        await expect(visits).toHaveText('/platform/w2')
        await linkTo(root, '/design/w3').press('Enter')
        await expect(visits).toHaveText('/platform/w2 /design/w3')
        expect(new URL(page.url()).hash).toBe('#/design/w3')

        for (const press of [
          { modifiers: ['ControlOrMeta' as const] },
          { button: 'middle' as const },
        ]) {
          const opened = context.waitForEvent('page')
          await linkTo(root, '/platform/w4').click(press)
          const tab = await opened
          await expect(tab).toHaveURL(/#\/platform\/w4$/)
          await tab.close()
        }
        // The new tabs left this page alone.
        await expect(visits).toHaveText('/platform/w2 /design/w3')
      })
    }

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
