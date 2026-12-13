import type { Locator, Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * Evidence for the opt-in layout utilities
 * (docs/plans/layout-primitives.md#decisions). The fixture page
 * (apps/playground/layout-recipe.html) renders each utility with each gap and
 * the nested cases from the plan's section 4 on a `.ghost-theme` body with
 * `@ghostvue/themes/recipes/layout.css` and no page CSS that lays anything
 * out. Gaps are compared with the spacing token resolved on the same
 * element, so the checks hold at every density.
 */

type Density = 'compact' | 'comfortable' | 'spacious'

interface Host {
  density?: Density
  dir?: 'rtl'
  recipe?: 'manual'
}

async function openRecipe(
  page: Page,
  playgroundUrl: string,
  host: Host = {},
): Promise<void> {
  const url = new URL('/layout-recipe.html', playgroundUrl)
  for (const key of ['density', 'dir', 'recipe'] as const) {
    const value = host[key]
    if (value) url.searchParams.set(key, value)
  }
  await page.goto(url.href)
  await expect(byId(page, 'other-value')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

const byId = (page: Page, id: string) => page.getByTestId(id)

/** A spacing token resolved on the element, in px. */
async function token(target: Locator, name: string): Promise<number> {
  return target.evaluate((element, property) => {
    const probe = document.createElement('div')
    probe.style.inlineSize = `var(${property})`
    element.append(probe)
    const size = probe.getBoundingClientRect().width
    probe.remove()
    return size
  }, name)
}

async function rootFontSize(page: Page): Promise<number> {
  return page.evaluate(() =>
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
  )
}

async function gaps(target: Locator): Promise<{ row: number; column: number }> {
  return target.evaluate((element) => {
    const computed = getComputedStyle(element)
    return {
      row: Number.parseFloat(computed.rowGap),
      column: Number.parseFloat(computed.columnGap),
    }
  })
}

/** Widths of the grid's resolved column tracks, in px. */
async function tracks(target: Locator): Promise<number[]> {
  return target.evaluate((element) =>
    getComputedStyle(element)
      .gridTemplateColumns.split(' ')
      .map((track) => Number.parseFloat(track)),
  )
}

const densities = ['compact', 'comfortable', 'spacious'] as const

test.describe('Layout recipe', () => {
  for (const density of densities) {
    test(`stack, inline and grid read space.stack.* at ${density} density`, async ({
      page,
      playgroundUrl,
    }) => {
      await openRecipe(page, playgroundUrl, { density })
      const body = page.locator('body')
      const sm = await token(body, '--ghost-space-stack-sm')
      const md = await token(body, '--ghost-space-stack-md')
      const lg = await token(body, '--ghost-space-stack-lg')
      expect(sm).toBeGreaterThan(0)
      expect(lg).toBeGreaterThan(md)

      for (const [id, expected] of [
        ['stack-sm', sm],
        ['stack-md', md],
        ['stack-lg', lg],
      ] as const) {
        const stack = byId(page, id)
        await expect(stack).toHaveCSS('display', 'flex')
        await expect(stack).toHaveCSS('flex-direction', 'column')
        expect((await gaps(stack)).row, id).toBeCloseTo(expected, 1)
      }

      const inline = byId(page, 'inline')
      await expect(inline).toHaveCSS('display', 'flex')
      await expect(inline).toHaveCSS('flex-wrap', 'wrap')
      await expect(inline).toHaveCSS('align-items', 'center')
      // Every layout defaults to md, including inline and grid.
      expect((await gaps(inline)).column).toBeCloseTo(md, 1)
      const grid = byId(page, 'grid')
      await expect(grid).toHaveCSS('display', 'grid')
      const gridGaps = await gaps(grid)
      expect(gridGaps.row).toBeCloseTo(md, 1)
      expect(gridGaps.column).toBeCloseTo(md, 1)
      expect((await gaps(byId(page, 'grid-min'))).column).toBeCloseTo(sm, 1)
    })
  }

  test('nested layouts keep their own gap and resolve nested density', async ({
    page,
    playgroundUrl,
  }) => {
    await openRecipe(page, playgroundUrl)
    const body = page.locator('body')
    const md = await token(body, '--ghost-space-stack-md')
    const lg = await token(body, '--ghost-space-stack-lg')

    // The outer stack uses lg; the inline row inside it keeps md.
    expect((await gaps(byId(page, 'nested-stack'))).row).toBeCloseTo(lg, 1)
    expect((await gaps(byId(page, 'nested-inline'))).column).toBeCloseTo(md, 1)

    // lg under a nested compact density resolves compact's lg, not the page's.
    const compact = byId(page, 'nested-compact')
    const compactLg = await token(compact, '--ghost-space-stack-lg')
    expect(compactLg).toBeLessThan(lg)
    expect((await gaps(compact)).row).toBeCloseTo(compactLg, 1)
  })

  test('--ghost-layout-min sets the track minimum on the grid itself only', async ({
    page,
    playgroundUrl,
  }) => {
    await openRecipe(page, playgroundUrl)
    const rem = await rootFontSize(page)

    // Default 16rem tracks.
    for (const width of await tracks(byId(page, 'grid'))) {
      expect(width).toBeGreaterThanOrEqual(16 * rem - 0.5)
    }
    // 8rem set on the grid: narrower tracks, more of them.
    const own = await tracks(byId(page, 'grid-min'))
    expect(own.length).toBeGreaterThan(
      (await tracks(byId(page, 'grid'))).length,
    )
    for (const width of own) {
      expect(width).toBeGreaterThanOrEqual(8 * rem - 0.5)
      expect(width).toBeLessThan(16 * rem)
    }

    // A parent layout's 8rem does not reach a nested grid…
    for (const width of await tracks(byId(page, 'nested-grid-default'))) {
      expect(width).toBeGreaterThanOrEqual(16 * rem - 0.5)
    }
    // …while a nested grid that sets 8rem on itself uses it.
    const nestedOwn = await tracks(byId(page, 'nested-grid-own'))
    expect(nestedOwn.length).toBeGreaterThan(1)
    for (const width of nestedOwn) expect(width).toBeLessThan(16 * rem)
  })

  test('a grid narrower than its track minimum keeps one column without overflow', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 240, height: 800 })
    await openRecipe(page, playgroundUrl)
    const grid = byId(page, 'grid')
    expect(await tracks(grid)).toHaveLength(1)
    const overflow = await grid.evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('leaves other data-layout values and pages without the import alone', async ({
    page,
    playgroundUrl,
  }) => {
    await openRecipe(page, playgroundUrl)
    // GhostLineChart's root uses data-layout="narrow" for its own purpose.
    await expect(byId(page, 'other-value')).toHaveCSS('display', 'block')
    await expect(byId(page, 'other-value')).toHaveCSS('row-gap', 'normal')

    // default.css alone (no recipes/layout.css) lays nothing out.
    await openRecipe(page, playgroundUrl, { recipe: 'manual' })
    for (const id of ['stack-md', 'inline', 'grid']) {
      await expect(byId(page, id)).toHaveCSS('display', 'block')
      await expect(byId(page, id)).toHaveCSS('row-gap', 'normal')
    }
  })

  test('any consumer rule wins over the utilities', async ({
    page,
    playgroundUrl,
  }) => {
    await openRecipe(page, playgroundUrl)
    // A single attribute selector, like an app's media query turning a
    // stack into a row.
    await page.addStyleTag({
      content:
        "[data-testid='stack-md'] { flex-direction: row; gap: 3px; } [data-testid='grid'] { --ghost-layout-min: 8rem; }",
    })
    const stack = byId(page, 'stack-md')
    await expect(stack).toHaveCSS('flex-direction', 'row')
    await expect(stack).toHaveCSS('column-gap', '3px')
    const rem = await rootFontSize(page)
    for (const width of await tracks(byId(page, 'grid'))) {
      expect(width).toBeLessThan(16 * rem)
    }
  })

  test('inline rows follow dir="rtl"', async ({ page, playgroundUrl }) => {
    await openRecipe(page, playgroundUrl, { dir: 'rtl' })
    const inline = byId(page, 'inline')
    const [first, second] = await inline
      .locator('> .cell')
      .evaluateAll((cells) =>
        cells.slice(0, 2).map((cell) => cell.getBoundingClientRect().left),
      )
    expect(first).toBeGreaterThan(second ?? Number.POSITIVE_INFINITY)
  })
})

async function expectSnapshot(page: Page, name: string): Promise<void> {
  await expect(page.locator('#app')).toHaveScreenshot(`${name}.png`)
}

test.describe('Layout recipe visual references', { tag: '@visual' }, () => {
  test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

  // The utilities set no color, so one mode is enough; each density changes
  // every gap, and 390 px shows the grids and the inline row wrapping.
  for (const density of densities) {
    for (const width of [1280, 390] as const) {
      test(`${density} at ${String(width)}px matches the snapshot`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        await openRecipe(page, playgroundUrl, { density })
        await expectSnapshot(page, `layout-recipe-${density}-${String(width)}`)
      })
    }
  }

  test('dir="rtl" matches the snapshot', async ({ page, playgroundUrl }) => {
    await openRecipe(page, playgroundUrl, { dir: 'rtl' })
    await expectSnapshot(page, 'layout-recipe-rtl-1280')
  })
})
