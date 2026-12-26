import type {} from '../../apps/playground/src/line-chart-bench'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Both charts at the largest size they support
 * (docs/components/line-chart-spec.md#line-chart-additions-scale), on the page
 * of `pnpm bench:line-chart`.
 */

for (const [component, chart, points] of [
  ['GhostLineChart', 'line', 260],
  ['GhostBarChart', 'bar', 60],
] as const) {
  test(`8 series of ${String(points)} points keep the focused value through a resize, and every exact value @component:${component}`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(new URL('/line-chart-bench.html', playgroundUrl).href)
    await page.waitForFunction(() => window.lineChartBench !== undefined)
    // Renders, focuses the first value and moves one to the right.
    await page.evaluate(
      ([kind, count]) => window.lineChartBench?.atSize(kind, 8, count),
      [chart, points] as const,
    )
    const last = `Point ${String(points)}`
    await page.keyboard.press('End')
    const cell = page.locator('[role="gridcell"][tabindex="0"]')
    await expect(cell).toBeFocused()
    await expect(cell).toHaveAccessibleName(new RegExp(`, ${last}: \\d+`))
    const name = (await cell.getAttribute('aria-label')) ?? ''

    const plot = page.locator('[data-part="plot"]')
    await page.locator('#host').evaluate((host) => {
      host.style.width = '375px'
    })
    await expect
      .poll(async () => {
        const [cellBox, plotBox] = [
          await cell.boundingBox(),
          await plot.boundingBox(),
        ]
        return cellBox && plotBox
          ? cellBox.x + cellBox.width / 2 <= plotBox.x + plotBox.width
          : false
      })
      .toBe(true)
    await expect(cell).toBeFocused()
    await expect(cell).toHaveAccessibleName(name)
    await expect(page.locator('[data-part="readout-heading"]')).toHaveText(last)
    await page.keyboard.press('ArrowLeft')
    await expect(cell).toBeFocused()
    await expect(cell).toHaveAccessibleName(
      new RegExp(`, Point ${String(points - 1)}: `),
    )

    await page.getByRole('button', { name: 'Show exact values' }).click()
    const table = page.getByRole('table')
    await expect(table.locator('tbody tr')).toHaveCount(points)
    const [series = '', , value = ''] = name.split(/, |: /)
    const column = await table
      .getByRole('columnheader')
      .evaluateAll(
        (headers, label) =>
          headers.findIndex((header) => header.textContent.trim() === label),
        series,
      )
    await expect(
      table.locator('tbody tr').last().locator('th, td').nth(column),
    ).toHaveText(value)
  })
}
