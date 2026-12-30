import type { Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * Room for the labels of a value axis beside the plot
 * (docs/components/line-chart-spec.md#value-label-room). Without a size from the
 * app, the axis is as wide as its longest label needs, and never narrower than
 * the default. The hash of the fixture multiplies the values.
 */

const CHARTS = ['line', 'bar', 'combo', 'scatter'] as const
const MILLIONS = '100000'

/** What the default leaves beside the plot: labels, and the title if it has one. */
const DEFAULT_START = { line: 56, bar: 56, combo: 40, scatter: 56 } as const

interface Room {
  /** From the chart's edge to the nearest value label. Negative is outside. */
  readonly inset: number
  /** From the chart's edge to the marks, on the side of the value axis. */
  readonly start: number
  /** Width that the marks have, and that the whole plot has. */
  readonly region: number
  readonly plot: number
  readonly labels: string
}

async function open(
  page: Page,
  playgroundUrl: string,
  { chart, dir = 'ltr' }: { chart: string; dir?: string },
  { factor = MILLIONS, width = 390, css = '' } = {},
): Promise<void> {
  await page.setViewportSize({ width, height: 800 })
  const url = new URL('/chart-recipe.html', playgroundUrl)
  url.search = new URLSearchParams({ chart, dir }).toString()
  url.hash = factor
  await page.goto(url.href)
  if (css) await page.addStyleTag({ content: css })
  await expect(page.locator('.my-chart > [data-part="plot"]')).toBeVisible()
}

const setFactor = (page: Page, factor: string) =>
  page.evaluate((hash) => {
    window.location.hash = hash
  }, factor)

/** Changes the data once, and counts how often the marks get another place. */
const countLayouts = (page: Page, factor: string) =>
  page.evaluate(async (hash) => {
    const frames = async () => {
      for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame)
    }
    // A resize before this comes first, so that only the data changes below.
    await frames()
    const grid = document.querySelector('[data-part="grid"]')
    let count = 0
    const observer = new MutationObserver((changes) => {
      count += changes.length
    })
    if (grid) observer.observe(grid, { attributeFilter: ['style'] })
    window.location.hash = hash
    await frames()
    observer.disconnect()
    return count
  }, factor)

/* A layout for the data, one for the room, and some for texts at the marks. */
const MOST_LAYOUTS = 10

function room(page: Page): Promise<Room> {
  return page.locator('.my-chart > [data-part="plot"]').evaluate((plot) => {
    const box = plot.getBoundingClientRect()
    const labels = Array.from(
      plot.querySelectorAll(
        ':is([data-part="axis-y"], [data-part="axis-value"], [data-part="axis-line-value"]) > [data-part="tick"]',
      ),
    )
    const insets = labels.map((label) => {
      const { left, right } = label.getBoundingClientRect()
      return Math.min(left - box.left, box.right - right)
    })
    const region = plot
      .querySelector('[data-part="grid"]')
      ?.getBoundingClientRect()
    return {
      inset: Math.min(...insets),
      start: Math.round((region?.left ?? 0) - box.left),
      region: region?.width ?? 0,
      plot: box.width,
      labels: labels.map(({ textContent }) => textContent).join(' '),
    }
  })
}

const inset = async (page: Page) => (await room(page)).inset
const start = async (page: Page) => (await room(page)).start

for (const chart of CHARTS) {
  for (const width of [390, 1280]) {
    for (const dir of ['ltr', 'rtl']) {
      test(`${chart}: labels in the millions stay inside at ${String(width)}px, ${dir}`, async ({
        page,
        playgroundUrl,
      }) => {
        await open(page, playgroundUrl, { chart, dir }, { width })
        await expect.poll(() => inset(page)).toBeGreaterThanOrEqual(0)
      })
    }
  }

  test(`${chart}: labels in the millions stay inside at 200% text size, right to left`, async ({
    page,
    playgroundUrl,
  }) => {
    await open(
      page,
      playgroundUrl,
      { chart, dir: 'rtl' },
      { css: ':root { font-size: 32px }' },
    )
    await expect.poll(() => inset(page)).toBeGreaterThanOrEqual(0)
    const { region, plot } = await room(page)
    expect(region).toBeGreaterThan(plot * 0.15)
  })

  test(`${chart}: new data gets the room it needs, and gives it back`, async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { chart }, { factor: '1' })
    await expect.poll(() => start(page)).toBe(DEFAULT_START[chart])
    expect(await countLayouts(page, MILLIONS)).toBeLessThan(MOST_LAYOUTS)
    expect(await start(page)).toBeGreaterThan(DEFAULT_START[chart])
    expect(await inset(page)).toBeGreaterThanOrEqual(0)
    await setFactor(page, '1')
    await expect.poll(() => start(page)).toBe(DEFAULT_START[chart])
  })
}

test('a size that the app sets is used as written @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const variable = (size: number) =>
    `.my-chart { --ghost-combo-chart-value-axis-size: ${String(size)}px }`
  for (const size of [20, 120]) {
    await open(
      page,
      playgroundUrl,
      { chart: 'combo' },
      { css: variable(size), width: 391 + size },
    )
    // Read at the next measurement, as every variable is.
    await page.setViewportSize({ width: 600, height: 800 })
    await expect.poll(() => start(page)).toBe(size)
  }
})

for (const dir of ['ltr', 'rtl']) {
  test(`labels on both sides of a combo chart stay inside, ${dir} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { chart: 'axes', dir })
    await expect.poll(() => inset(page)).toBeGreaterThanOrEqual(0)
    const { region, plot } = await room(page)
    expect(region).toBeGreaterThan(plot * 0.2)
  })
}

test('labels beside the lines and a title leave the marks some room at 200% text size', async ({
  page,
  playgroundUrl,
}) => {
  await open(
    page,
    playgroundUrl,
    { chart: 'crowded' },
    { width: 430, css: ':root { font-size: 32px }' },
  )
  // The labels beside the lines take 2 × 96 pixels and the title 2 × 16. The axis
  // needs about 120, and has half of the rest at most.
  await expect
    .poll(async () => {
      const { plot, start: taken } = await room(page)
      return taken - 32 - Math.round((plot - 224) / 2)
    })
    .toBe(0)
})

/*
 * With more room for the axis the bars are narrower, a value no longer fits above
 * its bar, the scale ends at 800,000 and its labels need less room. With less room
 * the value fits, and the scale ends at 1,000,000. A room that followed every
 * change would go back and forth without end at some widths between the two. The
 * font decides which, so the test looks for them first.
 */
test('a bar chart whose value labels change its scale settles', async ({
  page,
  playgroundUrl,
}) => {
  await open(page, playgroundUrl, { chart: 'values' }, { factor: '1' })
  const endAt = async (width: number) => {
    await setFactor(page, '1')
    await page.setViewportSize({ width, height: 800 })
    const layouts = await countLayouts(page, MILLIONS)
    const { labels, inset: free } = await room(page)
    expect(layouts, `layouts at ${String(width)}px`).toBeLessThan(MOST_LAYOUTS)
    expect(free, `label inside at ${String(width)}px`).toBeGreaterThanOrEqual(0)
    return labels.split(' ').at(-1)
  }
  let width = 260
  while (width < 420 && (await endAt(width)) === '800,000') width += 10
  expect(await endAt(width)).toBe('1,000,000')
  for (let near = width - 18; near < width + 10; near += 2) await endAt(near)
})
