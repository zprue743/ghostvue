import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Evidence for the opt-in chart recipes
 * (docs/components/line-chart-spec.md#line-chart-themed-recipe-amendment and
 * #chart-recipes-amendment). The fixture page
 * (apps/playground/chart-recipe.html) renders one chart on a `.ghost-theme`
 * body with its recipe and no consumer CSS. `rows` is the bar chart with
 * `orientation="horizontal"`, `crossed` a line chart whose series run through
 * its reference labels, and `slices` a pie chart with twelve slices.
 */

type Chart =
  | 'line'
  | 'crossed'
  | 'bar'
  | 'rows'
  | 'combo'
  | 'scatter'
  | 'bullet'
  | 'pie'
  | 'slices'
  | 'heatmap'
  | 'sparkline'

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
  await expect(root.locator('[data-part]').first()).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return root
}

/** Focuses a value with the keyboard, so its ring and the readout show. */
async function inspect(root: Locator): Promise<void> {
  const page = root.page()
  await root.getByRole('gridcell').first().focus()
  await page.keyboard.press('ArrowRight')
  await expect(root.locator('[data-focus-visible]')).toHaveCount(1)
  // A heatmap with its numbers in the cells has no readout.
  await expect(root.locator('[data-part="readout"]')).toHaveCount(
    await root.locator('[data-part="readout-band"]').count(),
  )
}

const plotOf = (root: Locator) => root.locator('[data-part="plot"]')

for (const [component, chart, wide, narrow] of [
  ['GhostLineChart', 'line', '320px', '256px'],
  ['GhostBarChart', 'bar', '320px', '256px'],
  // A share of the width: 984px and 374px.
  ['GhostComboChart', 'combo', '324.719px', '256px'],
  ['GhostScatterChart', 'scatter', '442.797px', '288px'],
] as const) {
  test.describe(`${chart} chart recipe @component:${component}`, () => {
    const height = `--ghost-${chart}-chart-plot-height`

    test('sets the plot height for wide and narrow charts', async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 1000, height: 900 })
      const root = await openRecipe(page, playgroundUrl, chart)
      await expect(plotOf(root)).toHaveCSS('height', wide)
      await page.setViewportSize({ width: 390, height: 900 })
      await expect(plotOf(root)).toHaveCSS('height', narrow)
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
      const series = root.locator('[data-part="drawing"]')
      const first = series.locator('[data-series-index="0"]').first()
      const fifth = series.locator('[data-series-index="4"]').first()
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
        root.locator('[data-part="drawing"] [data-series-index="1"]').first(),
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
            // Only bar and combo charts have a swatch in the readout.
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
        expect(gaps.readout, density).toBe(
          chart === 'bar' || chart === 'combo' ? gap : null,
        )
      }
    })

    for (const width of [1000, 390, 360]) {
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
            // The scatter chart's readout stays at the start of its band.
            if (chart === 'scatter') continue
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

for (const [component, chart, hover] of [
  ['GhostBulletChart', 'bullet', false],
  ['GhostPieChart', 'pie', false],
  ['GhostHeatmap', 'heatmap', true],
  ['GhostSparkline', 'sparkline', false],
] as const) {
  test.describe(`${chart} recipe @component:${component}`, () => {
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
          if (hover) await inspect(root)
          await expectNoAxeViolations(page, { include: '.my-chart' })
        }
      }
    })

    test('does not make a phone page scroll sideways', async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 320, height: 900 })
      for (const dir of [undefined, 'rtl'] as const) {
        await openRecipe(page, playgroundUrl, chart, dir ? { dir } : {})
        expect(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          ),
        ).toBe(0)
      }
    })

    test('does nothing outside a theme scope', async ({
      page,
      playgroundUrl,
    }) => {
      const root = await openRecipe(page, playgroundUrl, chart)
      const styles = () =>
        root.evaluate((element) => {
          const { color, fontSize, verticalAlign } = getComputedStyle(element)
          return { color, fontSize, verticalAlign }
        })
      const themed = await styles()
      await page.evaluate(() => {
        document.body.classList.remove('ghost-theme')
      })
      expect(await styles()).not.toEqual(themed)
      expect(await styles()).toEqual({
        color: 'rgb(0, 0, 0)',
        fontSize: '16px',
        verticalAlign: 'baseline',
      })
    })
  })
}

test.describe('sizes and colors of the small chart recipes', () => {
  /** On an ancestor, then on the chart, which wins. */
  async function expectSize(
    root: Locator,
    part: Locator,
    [property, side]: readonly [name: string, side: 'width' | 'height'],
    initial: string,
  ) {
    const page = root.page()
    await expect(part).toHaveCSS(side, initial)
    await page.addStyleTag({ content: `body { ${property}: 40px; }` })
    await expect(part).toHaveCSS(side, '40px')
    await page.addStyleTag({ content: `.my-chart { ${property}: 50px; }` })
    await expect(part).toHaveCSS(side, '50px')
  }

  test('bullet chart @component:GhostBulletChart', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl, 'bullet')
    await expectSize(
      root,
      root.locator('[data-part="bar"]'),
      ['--ghost-bullet-chart-bar-height', 'height'],
      '28px',
    )
    const fifth = root.locator('[data-part="bar"] > [data-series-index="4"]')
    await expect(fifth).toHaveCSS('color', 'rgb(0, 44, 60)')
    await page.addStyleTag({
      content: '.my-chart { --ghost-chart-series-0: rgb(1, 2, 3); }',
    })
    await expect(fifth).toHaveCSS('color', 'rgb(1, 2, 3)')
  })

  test('pie chart, with a color for each of twelve slices @component:GhostPieChart', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl, 'slices')
    await expectSize(
      root,
      root.locator('[data-part="drawing"]'),
      ['--ghost-pie-chart-size', 'width'],
      '208px',
    )
    const colors = await root
      .locator('[data-part="slice"]')
      .evaluateAll((slices) =>
        slices.map((slice) => getComputedStyle(slice).color),
      )
    expect(colors).toHaveLength(12)
    expect(new Set(colors).size).toBe(4)
    expect(colors.slice(4, 8)).toEqual(colors.slice(0, 4))
    expect(colors.slice(8)).toEqual(colors.slice(0, 4))
    expect(colors).not.toContain('rgb(0, 0, 0)')
  })

  test('sparkline @component:GhostSparkline', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl, 'sparkline')
    await expectSize(root, root, ['--ghost-sparkline-width', 'width'], '96px')
    await expectSize(root, root, ['--ghost-sparkline-height', 'height'], '24px')
    await expect(root).toHaveCSS('color', 'rgb(0, 44, 60)')
    await page.addStyleTag({ content: '.my-chart { color: inherit; }' })
    await expect(root).toHaveCSS('color', 'rgb(15, 23, 42)')
    // It can fill what it is in.
    await page.addStyleTag({
      content: '.my-chart { --ghost-sparkline-width: 100% !important; }',
    })
    expect((await root.boundingBox())?.width).toBeGreaterThan(900)
  })

  test('heatmap: an app class overrides a rule @component:GhostHeatmap', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl, 'heatmap')
    const cell = root.getByRole('gridcell').first()
    await expect(cell).toHaveCSS('padding', '6px 8px')
    await page.addStyleTag({
      content:
        '.my-chart { font-size: 20px } .my-chart [data-part="cell"] { padding: 1px }',
    })
    await expect(root).toHaveCSS('font-size', '20px')
    await expect(cell).toHaveCSS('padding', '1px')
  })
})

test.describe('states of the small chart recipes', () => {
  test('the text of an empty pie chart is in the middle @component:GhostPieChart', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'pie-chart/missing-parts')
    await page.getByRole('combobox').selectOption('empty')
    const root = page.locator('[data-ghost-pie-chart]')
    const empty = root.locator('[data-part="empty"]')
    await expect(empty).toHaveCSS('text-align', 'center')
    expect((await empty.boundingBox())?.width).toBeCloseTo(
      (await root.boundingBox())?.width ?? 0,
      0,
    )
  })

  test('only the opened point is bold in the table @component:GhostScatterChart', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl, 'scatter')
    const buttons = root.locator('[data-part="table-button"]')
    await expect(buttons).toHaveCount(20)
    const weights = await buttons.evaluateAll((all) =>
      all.map((button) => [
        button.hasAttribute('data-opened') ? 'opened' : 'closed',
        getComputedStyle(button).fontWeight,
      ]),
    )
    expect(new Set(weights.map(String))).toEqual(
      new Set(['opened,600', 'closed,400']),
    )
  })

  test('the row names leave room for the focus ring beside them @component:GhostHeatmap', async ({
    page,
    playgroundUrl,
  }) => {
    for (const [dir, side] of [
      [undefined, 'right'],
      ['rtl', 'left'],
    ] as const) {
      const root = await openRecipe(
        page,
        playgroundUrl,
        'heatmap',
        dir ? { dir } : {},
      )
      const name = root.locator('[data-part="row-header"]').first()
      await expect(name).toHaveCSS('background-clip', 'padding-box')
      await expect(name).toHaveCSS(`border-${side}-width`, '3px')
    }
  })
})

test.describe('chart recipes in forced colors and print', () => {
  test('series and slices take the text color, also when the app set one @component:GhostComboChart @component:GhostScatterChart @component:GhostPieChart @component:GhostBulletChart @component:GhostSparkline', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    for (const chart of [
      'combo',
      'scatter',
      'pie',
      'bullet',
      'sparkline',
    ] as const) {
      const root = await openRecipe(page, playgroundUrl, chart)
      await page.addStyleTag({
        content:
          '.my-chart { --ghost-chart-series-0: rgb(1, 2, 3); color: rgb(1, 2, 3); }',
      })
      const part =
        chart === 'bullet'
          ? '[data-part="bar"]'
          : chart === 'sparkline'
            ? ':scope'
            : '[data-part="drawing"]'
      const colors = await root.evaluate((element, scope) => {
        const probe = document.createElement('i')
        probe.style.color = 'CanvasText'
        document.body.append(probe)
        const marks =
          scope === ':scope'
            ? element.querySelectorAll('[data-part="drawing"]')
            : element.querySelectorAll(`${scope} [data-series-index]`)
        return {
          marks: [
            ...new Set([...marks].map((mark) => getComputedStyle(mark).color)),
          ],
          text: getComputedStyle(probe).color,
        }
      }, part)
      expect(colors.marks, chart).toEqual([colors.text])
    }
  })

  test('the heatmap has borders in place of shades in forced colors, and prints its shades @component:GhostHeatmap', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl, 'heatmap')
    const cell = root.getByRole('gridcell').first()
    const shade = await cell.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    )
    await page.emulateMedia({ media: 'print' })
    await expect(cell).toHaveCSS('print-color-adjust', 'exact')
    await expect(cell).toHaveCSS('background-color', shade)

    await page.emulateMedia({ media: 'screen', forcedColors: 'active' })
    await expect(cell).toHaveCSS('border-top-style', 'solid')
    // The room for the focus ring stays empty.
    const name = root.locator('[data-part="row-header"]').first()
    await expect(name).toHaveCSS('border-right-color', 'rgb(255, 255, 255)')
    await expect(root.locator('[data-part="cell"][data-missing]')).toHaveCSS(
      'border-top-style',
      'dashed',
    )
    const backgrounds = await root
      .locator('[data-part="cell"]:not([data-missing])')
      .evaluateAll((cells) => [
        ...new Set(cells.map((one) => getComputedStyle(one).backgroundColor)),
      ])
    expect(backgrounds).toHaveLength(1)
  })
})

/**
 * How a label looks where a series runs through it: the pixels of its letters
 * and one pixel around them that the series changes, and all that it changes.
 * On a screen with two pixels for each CSS pixel, which the outline covers with
 * room for smooth edges.
 */
async function crossedLabels(root: Locator) {
  const page = root.page()
  const plot = plotOf(root)
  const shots: string[] = []
  for (const hidden of [
    'none',
    '[data-part="series"]',
    '[data-part="series"], text[data-reference-index]',
  ]) {
    const style = await page.addStyleTag({
      content: `:is(${hidden}) { visibility: hidden !important; }`,
    })
    shots.push((await plot.screenshot()).toString('base64'))
    await style.evaluate((element) => {
      element.parentNode?.removeChild(element)
    })
  }
  return plot.evaluate(async (element, sources) => {
    const images = await Promise.all(
      sources.map(async (source) => {
        const image = new Image()
        image.src = `data:image/png;base64,${source}`
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.width
        canvas.height = image.height
        const context = canvas.getContext('2d')
        if (!context) throw new Error('No canvas')
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, image.width, image.height)
      }),
    )
    const [shown, noSeries, noLabels] = images
    if (!shown || !noSeries || !noLabels) throw new Error('No pictures')
    const differ = (a: ImageData, b: ImageData, x: number, y: number) => {
      const at = (y * a.width + x) * 4
      return [0, 1, 2].some(
        (i) => Math.abs((a.data[at + i] ?? 0) - (b.data[at + i] ?? 0)) > 48,
      )
    }
    const origin = element.getBoundingClientRect()
    const scale = shown.width / origin.width
    return [...element.querySelectorAll('text[data-reference-index]')].map(
      (label) => {
        const box = label.getBoundingClientRect()
        const result = {
          part: label.getAttribute('data-part'),
          letters: 0,
          crossed: 0,
          unreadable: 0,
        }
        for (
          let y = Math.floor((box.top - origin.top) * scale);
          y < (box.bottom - origin.top) * scale;
          y += 1
        ) {
          for (
            let x = Math.floor((box.left - origin.left) * scale);
            x < (box.right - origin.left) * scale;
            x += 1
          ) {
            const near = [-1, 0, 1].some((dx) =>
              [-1, 0, 1].some((dy) =>
                differ(noSeries, noLabels, x + dx, y + dy),
              ),
            )
            const changed = differ(shown, noSeries, x, y)
            if (near) result.letters += 1
            if (changed) result.crossed += 1
            if (near && changed) result.unreadable += 1
          }
        }
        return result
      },
    )
  }, shots)
}

test.describe('line chart reference labels under a series @component:GhostLineChart', () => {
  test.use({ deviceScaleFactor: 2 })

  const strokes = (root: Locator) =>
    root
      .locator('text[data-reference-index]')
      .evaluateAll((labels) => [
        ...new Set(labels.map((label) => getComputedStyle(label).stroke)),
      ])

  for (const [setting, mode, stroke] of [
    ['light', 'light', 'rgb(255, 255, 255)'],
    ['dark', 'dark', 'rgb(13, 18, 25)'],
    ['forced colors', 'light', 'rgb(0, 0, 0)'],
    ['no styles', 'light', 'rgb(255, 255, 255)'],
  ] as const) {
    test(`can be read, ${setting}`, async ({ page, playgroundUrl }) => {
      if (setting === 'forced colors')
        await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' })
      const root = await openRecipe(page, playgroundUrl, 'crossed', { mode })
      if (setting === 'no styles') {
        await page.evaluate(() => {
          document.body.classList.remove('ghost-theme')
        })
        await page.addStyleTag({
          content: '.my-chart [data-part="plot"] { block-size: 20rem; }',
        })
        await expect(plotOf(root)).toHaveCSS('height', '320px')
      }
      expect(await strokes(root)).toEqual([stroke])
      const labels = await crossedLabels(root)
      expect(labels.map(({ part }) => part)).toEqual([
        'reference-band-label',
        'reference-label',
        'reference-point-label',
      ])
      for (const { part, letters, crossed, unreadable } of labels) {
        expect(letters, part ?? '').toBeGreaterThan(50)
        // A series does run through it.
        expect(crossed, part ?? '').toBeGreaterThan(5)
        expect(unreadable, part ?? '').toBe(0)
      }
    })
  }

  test('one app rule sets the outline for another surface', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl, 'crossed')
    await page.addStyleTag({
      content:
        'main [data-ghost-line-chart] text[data-reference-index] { stroke: rgb(1, 2, 3); }',
    })
    expect(await strokes(root)).toEqual(['rgb(1, 2, 3)'])
  })
})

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
    if ((await root.getByRole('grid').count()) > 0) await inspect(root)
    await expect(root).toHaveScreenshot(`chart-recipe-${chart}-${name}.png`)
  }

  // The examples show the other charts in light, dark and a phone's width.
  for (const chart of [
    'combo',
    'scatter',
    'bullet',
    'pie',
    'heatmap',
  ] as const) {
    test(`${chart} matches snapshots right to left and in forced colors`, async ({
      page,
      playgroundUrl,
    }) => {
      await snapshot(page, playgroundUrl, chart, 700, { dir: 'rtl' }, 'rtl')
      await page.emulateMedia({ forcedColors: 'active' })
      await snapshot(page, playgroundUrl, chart, 700, {}, 'forced-colors')
    })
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
