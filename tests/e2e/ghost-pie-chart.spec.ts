import type { Page } from '@playwright/test'

import { axeScan } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostPieChart browser evidence (docs/components/pie-chart-spec.md, "Test
 * plan"): the size and place of the drawing, what lies inside the ring, the
 * highlight, and slices that stay apart without color.
 */

const part = (page: Page, name: string) => page.locator(`[data-part='${name}']`)

/** The text in the middle is inside the largest square of the hole. */
async function expectTextInRing(page: Page) {
  const { text, square } = await part(page, 'center').evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    return {
      text: range.getBoundingClientRect().width,
      square: element.getBoundingClientRect().width,
    }
  })
  expect(text).toBeGreaterThan(0)
  expect(text).toBeLessThanOrEqual(square)
}

test.describe('GhostPieChart', () => {
  test('draws slices clockwise from the top in both directions @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'pie-chart/spending')
    const drawing = part(page, 'drawing')
    // The part at a place in the square, from 0 to 1.
    const at = (x: number, y: number) =>
      drawing.evaluate(
        (element, place) => {
          const box = element.getBoundingClientRect()
          return document
            .elementFromPoint(
              box.x + box.width * place.x,
              box.y + box.height * place.y,
            )
            ?.getAttribute('data-series-index')
        },
        { x, y },
      )
    for (const dir of ['ltr', 'rtl']) {
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      // Rent is 57% and starts at the top, Food is 26%, and Fun ends there.
      expect(await at(0.6, 0.12)).toBe('0')
      expect(await at(0.9, 0.5)).toBe('0')
      expect(await at(0.1, 0.5)).toBe('1')
      expect(await at(0.42, 0.12)).toBe('3')
      // The hole of the ring.
      expect(await at(0.5, 0.5)).toBeNull()
    }
  })

  test('stays square and keeps the total inside the ring @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'pie-chart/spending')
    const drawing = await part(page, 'drawing').boundingBox()
    const center = part(page, 'center')
    expect(drawing?.width).toBeCloseTo(208, 0)
    expect(drawing?.height).toBeCloseTo(drawing?.width ?? 0, 0)
    await expect(center).toHaveText('$2,100')
    await expectTextInRing(page)
  })

  test('is 200 pixels wide without CSS, and shrinks with its container @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'pie-chart/spending')
    const drawing = part(page, 'drawing')
    const root = page.locator('[data-ghost-pie-chart]')
    await root.evaluate((element) => {
      element
        .closest('.ghost-themed-scope')
        ?.classList.remove('ghost-themed-scope')
    })
    expect((await drawing.boundingBox())?.width).toBeCloseTo(200, 0)
    await root.evaluate((element) => {
      element.style.inlineSize = '120px'
    })
    expect((await drawing.boundingBox())?.width).toBeCloseTo(120, 0)
  })

  test('marks a slice and its row under the mouse', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'pie-chart/spending')
    const row = page.getByRole('row', { name: 'Food $540 26%' })
    await row.hover()
    const slice = page.locator("[data-part='slice'][data-series-index='1']")
    await expect(slice).toHaveAttribute('data-highlighted')
    await expect(row).toHaveAttribute('data-highlighted')
    await page.mouse.move(0, 0)
    await expect(slice).not.toHaveAttribute('data-highlighted')
    await slice.hover({ position: { x: 5, y: 40 }, force: true })
    await expect(row).toHaveAttribute('data-highlighted')
  })

  test('puts the table beside the drawing, or below it on a phone', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'pie-chart/spending')
    const boxes = async () => {
      const drawing = await part(page, 'drawing').boundingBox()
      const table = await page.getByRole('table').boundingBox()
      if (!drawing || !table) throw new Error('Nothing is drawn')
      return { drawing, table }
    }
    const wide = await boxes()
    expect(wide.table.x).toBeGreaterThan(wide.drawing.x + wide.drawing.width)

    await page.setViewportSize({ width: 375, height: 800 })
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    const narrow = await boxes()
    expect(narrow.table.y).toBeGreaterThan(
      narrow.drawing.y + narrow.drawing.height,
    )
    // The preview's own padding also doubles, and is not the chart's.
    expect(narrow.table.width).toBeLessThanOrEqual(375)
    await expectTextInRing(page)
  })

  test('stays inside a narrow column with text at 200%', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await waitForExamplePreview(page, playgroundUrl, 'pie-chart/or-bars')
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    // The preview's own padding also doubles, so measure against its content.
    const [column = 0, pie, bars] = await page
      .locator('.pie-or-bars')
      .evaluate((element) =>
        [element, ...element.children].map(
          (box) => box.getBoundingClientRect().width,
        ),
      )
    expect(column).toBeGreaterThan(0)
    expect(pie).toBeLessThanOrEqual(column)
    expect(bars).toBeLessThanOrEqual(column)
  })

  test('keeps patterns and gaps in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await waitForExamplePreview(page, playgroundUrl, 'pie-chart/spending')
    const slices = part(page, 'slice')
    await expect(slices).toHaveCount(4)
    const paints = await slices.evaluateAll((paths) =>
      paths.map((path) => {
        const { fill, stroke } = getComputedStyle(path)
        return { fill, stroke }
      }),
    )
    // One color for every outline, and a pattern for all but the first fill.
    expect(new Set(paints.map(({ stroke }) => stroke)).size).toBe(1)
    expect(new Set(paints.map(({ fill }) => fill)).size).toBe(4)
  })

  for (const id of ['spending', 'full', 'missing-parts', 'or-bars'] as const) {
    for (const mode of ['light', 'dark'] as const) {
      test(`${id} passes axe in ${mode}`, async ({ page, playgroundUrl }) => {
        await axeScan(page, playgroundUrl, `pie-chart/${id}`, { mode })
      })
    }
  }
})
