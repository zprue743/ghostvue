import { docsTest as test, expect } from '../support/docs'

/*
 * Links in the values table of a chart, from the server's markup
 * (docs/components/line-chart-spec.md#values-table-links). Presses in a running
 * chart are covered by chart-values-table.spec.ts.
 */

const page = '/components/line-chart.html'
const example = '[data-example-id="line-chart/value-links"]'

test.describe('chart value links in the docs @component:GhostLineChart', () => {
  test('a link works with scripts turned off', async ({ browser, docsUrl }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    try {
      const tab = await context.newPage()
      await tab.goto(`${docsUrl}${page}`)
      const chart = tab.locator(example)
      const link = chart.getByRole('link', {
        name: /^3 ?, Closed, Jan 11$/,
      })
      await expect(chart.locator('[data-part="table-button"]')).toHaveCount(4)
      await link.click()
      await expect(tab).toHaveURL(/#findings-2027-W02$/)
      await expect(
        chart.getByText('Weak password rule', { exact: true }),
      ).toBeInViewport()
    } finally {
      await context.close()
    }
  })

  test('the plot goes to the address of the link', async ({
    docsUrl,
    page: tab,
  }) => {
    await tab.goto(`${docsUrl}${page}`)
    const chart = tab.locator(example)
    await chart.locator('[role="gridcell"][tabindex="0"]').focus()
    await tab.keyboard.press('ArrowRight')
    await tab.keyboard.press('Enter')
    await expect(tab).toHaveURL(/#findings-2027-W02$/)
    await expect(
      chart.getByText('Weak password rule', { exact: true }),
    ).toBeInViewport()
  })
})
