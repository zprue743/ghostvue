import type { Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * Charts on paper (docs/components/line-chart-spec.md#line-chart-decisions,
 * L10: text and markers never stretch). A page is laid out for the sheet
 * without a resize, so the charts still have the layout of the screen there.
 * The fixture shows every chart with its recipe and no other CSS.
 */

/** How the browser draws one svg: its size and its scale in each direction. */
interface Drawn {
  readonly chart: string
  readonly part: string | null
  readonly width: number
  readonly height: number
  readonly scaleX: number
  readonly scaleY: number
  /** From the opened value's box to its mark, in pixels. */
  readonly offset: number | undefined
}

declare global {
  interface Window {
    readDrawings: () => Drawn[]
    printed: Drawn[] | undefined
  }
}

async function openCharts(
  page: Page,
  playgroundUrl: string,
  width: number,
  query = 'chart=all',
): Promise<void> {
  await page.setViewportSize({ width, height: 800 })
  await page.goto(new URL(`/chart-recipe.html?${query}`, playgroundUrl).href)
  await expect(page.locator('.my-chart').last()).toBeAttached()
  await page.evaluate(() => {
    window.readDrawings = () =>
      Array.from(
        document.querySelectorAll<SVGSVGElement>('.my-chart svg'),
        (svg) => {
          const { width, height } = svg.getBoundingClientRect()
          const matrix = svg.getScreenCTM()
          const root = svg.closest('.my-chart')
          const opened = root?.querySelector('[role="gridcell"][data-opened]')
          // The first series on Wednesday.
          const mark = root?.querySelectorAll('[data-part="marker"]')[2]
          const middle = (element: Element) => {
            const box = element.getBoundingClientRect()
            return box.left + box.width / 2
          }
          return {
            chart: root?.className.split(' ')[0] ?? '',
            part: svg.getAttribute('data-part'),
            width,
            height,
            scaleX: matrix?.a ?? 0,
            scaleY: matrix?.d ?? 0,
            offset:
              root?.classList.contains('ghost-line-chart') && opened && mark
                ? Math.abs(middle(opened) - middle(mark))
                : undefined,
          }
        },
      )
  })
}

/** Prints to A4 landscape and reads the drawings in the layout for the sheet. */
async function print(page: Page): Promise<Drawn[]> {
  await page.evaluate(() => {
    window.printed = undefined
    const query = matchMedia('print')
    query.addEventListener('change', () => {
      if (query.matches) window.printed = window.readDrawings()
    })
  })
  await page.pdf({ format: 'A4', landscape: true })
  await expect
    .poll(() => page.evaluate(() => matchMedia('print').matches))
    .toBe(false)
  const printed = await page.evaluate(() => window.printed)
  if (!printed) throw new Error('The page was not laid out for print')
  return printed
}

/** Waits until the charts have measured their plots: a unit is then a pixel. */
async function measured(page: Page): Promise<void> {
  await expect
    .poll(async () =>
      (await readScreen(page))
        .filter(({ part }) => part === 'drawing')
        .slice(0, 4)
        .map(({ scaleX }) => Math.round(scaleX * 100)),
    )
    .toEqual([100, 100, 100, 100])
}

const readScreen = (page: Page) => page.evaluate(() => window.readDrawings())

test('charts printed from a phone are not stretched, and look the same on screen afterwards', async ({
  page,
  playgroundUrl,
}) => {
  await openCharts(page, playgroundUrl, 360)
  await measured(page)
  const before = await readScreen(page)
  const printed = await print(page)

  // The heatmap draws no svg.
  expect([...new Set(printed.map(({ chart }) => chart))]).toEqual([
    'ghost-line-chart',
    'ghost-bar-chart',
    'ghost-combo-chart',
    'ghost-scatter-chart',
    'ghost-bullet-chart',
    'ghost-pie-chart',
    'ghost-sparkline',
  ])
  for (const drawn of printed) {
    expect(drawn.scaleX / drawn.scaleY, drawn.chart).toBeCloseTo(1, 1)
    expect(drawn.offset ?? 0, drawn.chart).toBeLessThan(1)
  }
  expect(await readScreen(page)).toEqual(before)
})

test('charts printed from a wide window fill the sheet', async ({
  page,
  playgroundUrl,
}) => {
  await openCharts(page, playgroundUrl, 1280)
  await measured(page)
  const printed = await print(page)
  // A4 landscape is 1123px wide, less the margins of the body.
  const plots = printed.filter(({ part }) => part === 'drawing').slice(0, 4)
  expect(plots).toHaveLength(4)
  for (const drawn of plots)
    expect(drawn.width, drawn.chart).toBeGreaterThan(1050)
})

test('a chart that only paper shows is printed at its initial size', async ({
  page,
  playgroundUrl,
}) => {
  // Before the page's own code, so the chart never has a size to measure.
  await page.addInitScript(() => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('@media screen { #app { display: none } }')
    document.adoptedStyleSheets = [sheet]
  })
  await openCharts(page, playgroundUrl, 360, 'chart=line')
  const drawn = (await print(page)).find(({ part }) => part === 'drawing')
  expect(drawn).toMatchObject({ width: 640, height: 320, scaleX: 1, scaleY: 1 })
})

test('a chart keeps its size from the start to the end of printing @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openCharts(page, playgroundUrl, 360)
  await measured(page)
  const plot = page.locator('.ghost-bar-chart > [data-part="plot"]')
  const size = () =>
    plot.evaluate((element) => [element.clientWidth, element.clientHeight])
  const before = await size()

  // Playwright prints in Chromium only: the events, with a sheet's width.
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  await page.setViewportSize({ width: 1100, height: 800 })
  await expect(page.locator('body')).toHaveJSProperty('clientWidth', 1084)
  expect(await size()).toEqual(before)

  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  await expect.poll(async () => (await size())[0]).toBe(1084)
})
