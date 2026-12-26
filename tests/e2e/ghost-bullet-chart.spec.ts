import type { Locator, Page } from '@playwright/test'

import { axeScan } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostBulletChart browser evidence (docs/components/bullet-chart-spec.md, "Test
 * plan"): boxes on one scale, in both directions, and a target that stays
 * visible over the bar without color.
 */

const part = (page: Page, name: string) => page.locator(`[data-part='${name}']`)

async function boxOf(target: Locator) {
  const box = await target.boundingBox()
  if (!box) throw new Error('Nothing is drawn')
  return { ...box, end: box.x + box.width }
}

test.describe('GhostBulletChart', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`draws the parts and the target on one scale in ${dir} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await waitForExamplePreview(page, playgroundUrl, 'bullet-chart/goal')
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      const bar = await boxOf(part(page, 'bar'))
      // The distance from the start of the bar, as a share of its length.
      const share = (x: number) =>
        dir === 'ltr' ? (x - bar.x) / bar.width : (bar.end - x) / bar.width
      const segments = part(page, 'segment')
      await expect(segments).toHaveCount(2)
      const first = await boxOf(segments.nth(0))
      const last = await boxOf(segments.nth(1))
      const [start, end] =
        dir === 'ltr' ? [first.x, last.end] : [first.end, last.x]
      expect(share(start)).toBeCloseTo(0, 2)
      // 27 of a scale to 40: far from a full bar.
      expect(share(end)).toBeCloseTo(27 / 40, 2)
      const target = await boxOf(part(page, 'target'))
      expect(share(target.x + target.width / 2)).toBeCloseTo(1, 2)
      // A pixel of the surface between neighbors.
      const gap = dir === 'ltr' ? last.x - first.end : first.x - last.end
      expect(gap).toBeCloseTo(1, 0)
    })
  }

  test('marks the target over the bar, taller than it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'bullet-chart/storage')
    const bar = await boxOf(part(page, 'bar'))
    const target = await boxOf(part(page, 'target'))
    const last = await boxOf(part(page, 'segment').last())
    expect(last.end).toBeGreaterThan(target.end)
    expect(bar.y - target.y).toBeCloseTo(4, 0)
    expect(target.height - bar.height).toBeCloseTo(8, 0)
  })

  test('keeps the target visible over the bar in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await waitForExamplePreview(page, playgroundUrl, 'bullet-chart/storage')
    const colors = await page
      .locator('[data-ghost-bullet-chart]')
      .evaluate((element) => {
        const paint = (selector: string) => {
          const shape = element.querySelector(selector)
          if (!shape) throw new Error(`Nothing matches ${selector}`)
          return getComputedStyle(shape)
        }
        const mark = paint("[data-part='target'] rect")
        const bar = paint("[data-part='segment'] rect")
        return { mark: mark.fill, casing: mark.stroke, bar: bar.fill }
      })
    // Text on canvas: the casing separates it from any bar.
    expect(colors.mark).not.toBe(colors.casing)
    expect(colors.bar).not.toBe(colors.casing)
  })

  // The width of a phone, and of a 1280 pixel window with text at 200%.
  for (const [width, fontSize] of [
    [320, '100%'],
    [640, '200%'],
  ] as const) {
    test(`fits a page ${String(width)}px wide with text at ${fontSize}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 640 })
      await waitForExamplePreview(page, playgroundUrl, 'bullet-chart/goal')
      await page.evaluate((size) => {
        document.documentElement.style.fontSize = size
      }, fontSize)
      const table = await boxOf(page.getByRole('table'))
      expect(table.end).toBeLessThanOrEqual(width)
    })
  }

  test('keeps a hidden table for assistive technology', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'bullet-chart/shared-scale',
    )
    const table = page.getByRole('table', {
      name: 'Support, closed this month',
    })
    await expect(
      table.getByRole('row', { name: 'Compared with Goal 7 over' }),
    ).toHaveCount(1)
    expect((await boxOf(table.locator('..'))).width).toBeLessThanOrEqual(1)
  })

  for (const id of ['goal', 'storage', 'ranges', 'shared-scale'] as const) {
    for (const mode of ['light', 'dark'] as const) {
      test(`${id} passes axe in ${mode}`, async ({ page, playgroundUrl }) => {
        await axeScan(page, playgroundUrl, `bullet-chart/${id}`, { mode })
      })
    }
  }
})
