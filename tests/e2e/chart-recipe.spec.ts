import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Evidence for the opt-in line and bar chart recipes
 * (docs/components/line-chart-spec.md#line-chart-themed-recipe-amendment). The
 * fixture page (apps/playground/chart-recipe.html) renders one chart on a
 * `.ghost-theme` body with its recipe and no consumer CSS. `rows` is the bar
 * chart with `orientation="horizontal"`.
 */

type Chart = 'line' | 'bar' | 'rows'

interface Host {
  theme?: 'default' | 'calm' | 'vibrant' | 'mono'
  mode?: 'light' | 'dark'
  density?: 'compact' | 'comfortable' | 'spacious'
  dir?: 'rtl'
}

async function openRecipe(
  page: Page,
  playgroundUrl: string,
  chart: Chart,
  host: Host = {},
): Promise<Locator> {
  const url = new URL('/chart-recipe.html', playgroundUrl)
  url.searchParams.set('chart', chart)
  for (const key of ['theme', 'mode', 'density', 'dir'] as const) {
    const value = host[key]
    if (value) url.searchParams.set(key, value)
  }
  await page.goto(url.href)
  const root = page.locator('.my-chart')
  await expect(root.getByRole('grid')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return root
}

/** Focuses a value with the keyboard, so its ring and the readout show. */
async function inspect(root: Locator): Promise<void> {
  const page = root.page()
  await root.getByRole('gridcell').first().focus()
  await page.keyboard.press('ArrowRight')
  await expect(root.locator('[data-focus-visible]')).toHaveCount(1)
  await expect(root.locator('[data-part="readout"]')).toBeVisible()
}

const plotOf = (root: Locator) => root.locator('[data-part="plot"]')

for (const [component, chart] of [
  ['GhostLineChart', 'line'],
  ['GhostBarChart', 'bar'],
] as const) {
  test.describe(`${chart} chart recipe @component:${component}`, () => {
    const height = `--ghost-${chart}-chart-plot-height`

    test('sets the plot height for wide and narrow charts', async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 1000, height: 900 })
      const root = await openRecipe(page, playgroundUrl, chart)
      await expect(plotOf(root)).toHaveCSS('height', '320px')
      await page.setViewportSize({ width: 390, height: 900 })
      await expect(plotOf(root)).toHaveCSS('height', '256px')
      // On an ancestor, then on the chart, which wins, in both layouts.
      await page.addStyleTag({ content: `body { ${height}: 200px; }` })
      await expect(plotOf(root)).toHaveCSS('height', '200px')
      await page.addStyleTag({ content: `.my-chart { ${height}: 300px; }` })
      await expect(plotOf(root)).toHaveCSS('height', '300px')
      await page.setViewportSize({ width: 1000, height: 900 })
      await expect(plotOf(root)).toHaveCSS('height', '300px')
    })

    test('a single-class consumer rule overrides the recipe', async ({
      page,
      playgroundUrl,
    }) => {
      const root = await openRecipe(page, playgroundUrl, chart)
      const first = root.locator('[data-part="series"][data-series-index="0"]')
      const fifth = root.locator('[data-part="series"][data-series-index="4"]')
      await expect(first).toHaveCSS('color', 'rgb(0, 44, 60)')
      await expect(fifth).toHaveCSS('color', 'rgb(0, 44, 60)')
      await page.addStyleTag({
        content:
          '.my-chart { font-size: 20px; --ghost-chart-series-0: rgb(1, 2, 3); }',
      })
      await expect(root).toHaveCSS('font-size', '20px')
      await expect(first).toHaveCSS('color', 'rgb(1, 2, 3)')
      await expect(fifth).toHaveCSS('color', 'rgb(1, 2, 3)')
    })

    test('does nothing outside a theme scope', async ({
      page,
      playgroundUrl,
    }) => {
      const root = await openRecipe(page, playgroundUrl, chart)
      await expect(root.locator('[data-part="legend"]')).toHaveCSS(
        'display',
        'flex',
      )
      await page.evaluate(() => {
        document.body.classList.remove('ghost-theme')
      })
      await expect(root.locator('[data-part="legend"]')).toHaveCSS(
        'display',
        'block',
      )
      await expect(
        root.locator('[data-part="series"][data-series-index="1"]'),
      ).toHaveCSS('color', 'rgb(0, 0, 0)')
    })

    test('swatches stand clear of names, and legend rows of each other, in every density', async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 320, height: 900 })
      for (const [density, gap] of [
        ['compact', 4],
        ['comfortable', 8],
        ['spacious', 12],
      ] as const) {
        const root = await openRecipe(page, playgroundUrl, chart, { density })
        await inspect(root)
        const gaps = await root.evaluate((element) => {
          const items = [
            ...element.querySelectorAll('[data-part="legend-item"]'),
          ].map((item) => {
            const swatch = item.querySelector('svg')
            const name = item.querySelector('span')
            if (!swatch || !name) throw new Error('incomplete legend item')
            const { top, bottom } = item.getBoundingClientRect()
            return {
              top,
              bottom,
              gap:
                name.getBoundingClientRect().left -
                swatch.getBoundingClientRect().right,
            }
          })
          const first = items[0]
          const wrapped = items.find((item) => first && item.top > first.top)
          const row = element.querySelector('[data-part="readout-row"]')
          if (!first || !wrapped || !row) {
            throw new Error('expected a wrapped legend and a readout')
          }
          const swatch = getComputedStyle(row, '::before')
          return {
            legend: items.map((item) => item.gap),
            rows: wrapped.top - first.bottom,
            // The line chart's readout has no swatch: its text has the color.
            readout:
              swatch.content === 'none'
                ? null
                : Number.parseFloat(swatch.marginInlineEnd),
          }
        })
        for (const item of gaps.legend) {
          expect(item, density).toBeCloseTo(gap, 1)
        }
        expect(gaps.rows, density).toBeCloseTo(gap, 1)
        expect(gaps.readout, density).toBe(chart === 'bar' ? gap : null)
      }
    })

    for (const width of [1000, 390]) {
      test(`the readout stays in the chart, clear of the legend and the plot, at ${String(width)}px`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        for (const dir of [undefined, 'rtl'] as const) {
          const root = await openRecipe(
            page,
            playgroundUrl,
            chart,
            dir ? { dir } : {},
          )
          await inspect(root)
          // First point, then last: both sides of the guide.
          for (const key of ['Home', 'End']) {
            await page.keyboard.press(key)
            const boxes = await root.evaluate((element) => {
              const box = (part: string) => {
                const found = element.querySelector(`[data-part="${part}"]`)
                if (!found) throw new Error(`${part} is not rendered`)
                const { left, right, top, bottom } =
                  found.getBoundingClientRect()
                return { left, right, top, bottom }
              }
              return {
                readout: box('readout'),
                legend: box('legend'),
                plot: box('plot'),
                grid: box('grid'),
                guide: box('guide'),
              }
            })
            const { readout, guide } = boxes
            expect(readout.left).toBeGreaterThanOrEqual(boxes.plot.left)
            expect(readout.right).toBeLessThanOrEqual(boxes.plot.right)
            expect(readout.top).toBeGreaterThanOrEqual(boxes.legend.bottom)
            expect(readout.bottom).toBeLessThanOrEqual(boxes.grid.top + 1)
            // Next to what it describes, on the correct side in RTL too.
            const middle = (guide.left + guide.right) / 2
            expect(readout.left).toBeLessThanOrEqual(middle + 1)
            expect(readout.right).toBeGreaterThanOrEqual(middle - 1)
          }
        }
      })
    }

    test('the open table does not make a phone page scroll sideways', async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 390, height: 900 })
      await openRecipe(page, playgroundUrl, chart)
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      ).toBe(0)
    })

    test('buttons grow to the touch minimum for a coarse pointer', async ({
      browser,
      playgroundUrl,
    }) => {
      const context = await browser.newContext({
        hasTouch: true,
        isMobile: true,
        viewport: { width: 390, height: 900 },
      })
      try {
        const page = await context.newPage()
        const root = await openRecipe(page, playgroundUrl, chart)
        for (const part of ['legend-item', 'table-toggle', 'table-button']) {
          const box = await root
            .locator(`button[data-part="${part}"]`)
            .first()
            .boundingBox()
          expect(box?.height, part).toBeGreaterThanOrEqual(44)
          expect(box?.width, part).toBeGreaterThanOrEqual(44)
        }
      } finally {
        await context.close()
      }
    })

    test('axe passes in every flagship palette and mode', async ({
      page,
      playgroundUrl,
    }) => {
      for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
        for (const mode of ['light', 'dark'] as const) {
          const root = await openRecipe(page, playgroundUrl, chart, {
            theme,
            mode,
          })
          await inspect(root)
          await expectNoAxeViolations(page, { include: '.my-chart' })
        }
      }
    })

    test('print leaves the table button out', async ({
      page,
      playgroundUrl,
    }) => {
      const root = await openRecipe(page, playgroundUrl, chart)
      const toggle = root.locator('[data-part="table-toggle"]')
      await expect(toggle).toBeVisible()
      await page.emulateMedia({ media: 'print' })
      await expect(toggle).toBeHidden()
      await expect(plotOf(root)).toBeVisible()
    })
  })
}

test.describe('bar chart recipe rows @component:GhostBarChart', () => {
  test('the row count sets the height of a horizontal chart', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl, 'rows')
    // Five rows of 2.5rem, with room for the readout and the axis.
    await expect(plotOf(root)).toHaveCSS('height', '288px')
    // Vue writes the app's inline value back when the chart redraws, so a rule
    // that wins over it changes the count.
    const setRows = (value: string) =>
      page.addStyleTag({
        content: `.my-chart { --ghost-bar-chart-rows: ${value} !important; }`,
      })
    await setRows('8')
    await expect(plotOf(root)).toHaveCSS('height', '408px')
    // Without a count.
    await setRows('initial')
    await expect(plotOf(root)).toHaveCSS('height', '320px')
    await page.addStyleTag({
      content: '.my-chart { --ghost-bar-chart-plot-height: 500px; }',
    })
    await expect(plotOf(root)).toHaveCSS('height', '500px')
  })
})

test.describe('chart recipe visual references', { tag: '@visual' }, () => {
  test.use({ deviceScaleFactor: 1 })

  async function snapshot(
    page: Page,
    url: string,
    chart: Chart,
    width: number,
    host: Host,
    name: string,
  ): Promise<void> {
    await page.setViewportSize({ width, height: 900 })
    const root = await openRecipe(page, url, chart, host)
    await inspect(root)
    await expect(root).toHaveScreenshot(`chart-recipe-${chart}-${name}.png`)
  }

  for (const chart of ['line', 'bar'] as const) {
    for (const width of [1000, 390]) {
      test(`${chart} at ${String(width)}px matches snapshots in light and dark`, async ({
        page,
        playgroundUrl,
      }) => {
        for (const mode of ['light', 'dark'] as const) {
          const name = `${String(width)}-${mode}`
          await snapshot(page, playgroundUrl, chart, width, { mode }, name)
        }
      })
    }

    test(`${chart} with dir="rtl" matches the snapshot`, async ({
      page,
      playgroundUrl,
    }) => {
      await snapshot(page, playgroundUrl, chart, 700, { dir: 'rtl' }, 'rtl')
    })

    test(`${chart} in forced colors matches the snapshot`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ forcedColors: 'active' })
      await snapshot(page, playgroundUrl, chart, 700, {}, 'forced-colors')
    })
  }

  test('rows match snapshots in both directions', async ({
    page,
    playgroundUrl,
  }) => {
    await snapshot(page, playgroundUrl, 'rows', 700, {}, 'light')
    await snapshot(page, playgroundUrl, 'rows', 700, { dir: 'rtl' }, 'rtl')
  })
})
