import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { ganttView } from '../support/gantt'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Columns that the application fills
 * (docs/components/gantt-spec.md#gantt-additions-0-10-columns), on the recipe
 * fixture (apps/playground/gantt-recipe.html) with `?columns=` and in the
 * `gantt/columns` example.
 */

type Columns = 'none' | 'one' | 'three'

async function openChart(
  page: Page,
  playgroundUrl: string,
  options: { columns?: Columns | undefined; dir?: 'rtl' | undefined } = {},
): Promise<Locator> {
  const url = new URL('/gantt-recipe.html', playgroundUrl)
  if (options.columns) url.searchParams.set('columns', options.columns)
  if (options.dir) url.searchParams.set('dir', options.dir)
  await page.goto(url.href)
  const chart = page.getByRole('treegrid', { name: 'Release plan' })
  await expect(chart).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return chart
}

/**
 * How far the lines are from what they belong to, in pixels along the inline
 * axis: the start of the timeline from the end of the table, the end of the last
 * column from there too, the first connector from the end of Design, and the
 * today line from the middle of June 4.
 */
function distances(
  chart: Locator,
  lastColumn?: string,
): Promise<Record<string, number>> {
  return ganttView(chart).evaluate((view, last) => {
    const isRtl = getComputedStyle(view).direction === 'rtl'
    const box = (element: Element | null | undefined) => {
      if (!element) throw new Error('Part is not rendered')
      const { left, right } = element.getBoundingClientRect()
      return isRtl
        ? { start: -right, finish: -left }
        : { start: left, finish: right }
    }
    const design = [...view.querySelectorAll('[data-part="row"]')].findIndex(
      (element) =>
        element.querySelector('[data-part="title"]')?.textContent.trim() ===
        'Design',
    )
    const lane = view.querySelectorAll('[data-part="lane"]')[design]
    const bar = lane?.querySelector('[data-part="bar"]')
    const table = box(view.querySelector('[role="treegrid"]'))
    // A hidden column has a box of one pixel.
    const columns = [...view.querySelectorAll('[role="columnheader"]')].filter(
      (element) =>
        last
          ? element.textContent.trim() === last
          : element.getBoundingClientRect().width > 1.5,
    )
    const june4 = box(view.querySelectorAll('[data-gantt-day]')[3])
    const today = box(view.querySelector('[data-part="today"]'))
    const connector = box(view.querySelector('[data-part="connector"]'))
    return {
      timeline:
        box(view.querySelector('[data-part="timeline"]')).start - table.finish,
      lastColumn:
        Math.max(...columns.map((column) => box(column).finish)) - table.finish,
      connectorStart: connector.start - box(bar).finish,
      today:
        (today.start + today.finish) / 2 - (june4.start + june4.finish) / 2,
    }
  }, lastColumn)
}

test.describe('Gantt columns @component:GhostGantt', () => {
  for (const dir of [undefined, 'rtl'] as const) {
    test(`the timeline, connectors and today line follow any columns${dir ? ' in RTL' : ''} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      for (const columns of [undefined, 'none', 'one', 'three'] as const) {
        for (const layout of ['wide', 'narrow', 'print'] as const) {
          await page.emulateMedia({
            media: layout === 'print' ? 'print' : 'screen',
          })
          await page.setViewportSize({
            width: layout === 'narrow' ? 390 : 1600,
            height: 900,
          })
          const chart = await openChart(page, playgroundUrl, { columns, dir })
          for (const [name, distance] of Object.entries(
            // A narrow chart shows the Task column.
            await distances(chart, layout === 'narrow' ? 'Task' : undefined),
          )) {
            expect(
              Math.abs(distance),
              `${name}, ${columns ?? 'default'} columns, ${layout}`,
            ).toBeLessThanOrEqual(1.5)
          }
        }
      }
      await page.emulateMedia({ media: null })
    })
  }

  test('an application column has one width for all rows and cuts long text off', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1600, height: 900 })
    const chart = await openChart(page, playgroundUrl, { columns: 'three' })
    const header = chart.getByRole('columnheader', { name: 'Owner' })
    const cell = chart
      .getByRole('row', { name: /^Design/ })
      .locator('[data-column-id="owner"]')
    await expect(header).toHaveCSS('width', '128px')
    await expect(cell).toHaveCSS('width', '128px')
    await expect(cell).toHaveCSS('text-overflow', 'ellipsis')
    expect(
      await cell.evaluate(
        (element) => element.scrollWidth > element.clientWidth,
      ),
    ).toBe(true)

    await page.addStyleTag({
      content: '.release-plan-chart { --ghost-gantt-column-width: 6rem }',
    })
    await expect(header).toHaveCSS('width', '96px')
    await expect(cell).toHaveCSS('width', '96px')
    expect(Math.abs((await distances(chart))['timeline'] ?? 99)).toBeLessThan(
      1.5,
    )
  })

  test('columns stay readable for assistive technology when they are out of view', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const chart = await openChart(page, playgroundUrl, { columns: 'one' })
    const launch = chart.getByRole('row', { name: /^Launch/ })
    const owner = launch.getByRole('gridcell', {
      name: 'The design systems team',
    })
    const table = await chart.boundingBox()
    expect((await owner.boundingBox())?.x).toBeGreaterThanOrEqual(
      (table?.x ?? Number.NaN) + (table?.width ?? Number.NaN) - 1,
    )
    await expect(
      chart.getByRole('columnheader', { name: 'Owner' }),
    ).toHaveCount(1)
    await expect(launch).toHaveAccessibleName('Launch Milestone, June 9')
    await expect(launch).toHaveAccessibleDescription(/After Review finishes/)
    await expect(launch).not.toHaveAccessibleDescription(/design systems/)
  })

  test('the example shows owner and status, and brings Dependencies back', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'gantt/columns',
    )
    const build = preview.getByRole('row', { name: /^Build/ })
    const dependencies = build.locator('[data-part="dependencies"]')
    await expect(build.getByRole('gridcell', { name: 'Grace' })).toBeVisible()
    await expect(
      build.getByRole('gridcell', { name: 'In progress' }),
    ).toBeVisible()
    await expect(dependencies).toHaveCSS('width', '1px')
    await expect(build).toHaveAccessibleDescription(/After Design finishes/)
    await expectNoAxeViolations(page)

    await preview
      .getByRole('checkbox', { name: 'Show the Dependencies column' })
      .click()
    await expect(dependencies).not.toHaveCSS('width', '1px')
    await expect(dependencies).toContainText('After Design finishes')
    await expect(build).toHaveAccessibleDescription(/After Design finishes/)
    await expectNoAxeViolations(page)
  })
})
