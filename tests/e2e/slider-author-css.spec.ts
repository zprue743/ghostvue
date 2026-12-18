import type { Locator, Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * Headless GhostSlider sizing: author classes and media queries, without
 * `!important`, size and hide the root, and the rail and thumbs follow the
 * author-sized root. The fixture sizes `.scrubber` at 20rem x 1.5rem and
 * `.tall` at 1.5rem x 10rem, at the default 16px root size, and hides
 * `.scrubber-wide-only` at 30rem and narrower.
 */
const SCRUBBER = { width: 320, height: 24 }
const TALL = { width: 24, height: 160 }

async function box(locator: Locator) {
  const rect = await locator.boundingBox()
  if (!rect) throw new Error('Expected a rendered box')
  return rect
}

function slider(page: Page, testId: string): Locator {
  return page.getByTestId(testId)
}

test.beforeEach(async ({ page, playgroundUrl }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(new URL('/slider-author-css.html', playgroundUrl).href)
  await expect(
    page.getByRole('slider', { name: 'Film position' }),
  ).toBeVisible()
})

test('a class sizes and a media query hides a headless slider at 390px', async ({
  page,
}) => {
  const classed = await box(slider(page, 'slider-classed'))
  expect(Math.round(classed.width)).toBe(SCRUBBER.width)
  expect(Math.round(classed.height)).toBe(SCRUBBER.height)

  // The media query wins over the component's own layout at 390px...
  const wideOnly = slider(page, 'slider-wide-only')
  await expect(wideOnly).toBeHidden()
  await expect(wideOnly).toHaveCSS('display', 'none')
  // ...while the class size still applies to the hidden root.
  await expect(wideOnly).toHaveCSS('inline-size', `${String(SCRUBBER.width)}px`)

  // Above the breakpoint the same slider shows at the class size.
  await page.setViewportSize({ width: 1024, height: 844 })
  await expect(wideOnly).toBeVisible()
  expect(Math.round((await box(wideOnly)).width)).toBe(SCRUBBER.width)
})

test('an unstyled headless slider keeps the 12rem x 2.5rem default in a flex row', async ({
  page,
}) => {
  const fallback = await box(slider(page, 'slider-default'))
  expect(Math.round(fallback.width)).toBe(192)
  expect(Math.round(fallback.height)).toBe(40)
})

for (const id of ['h-ltr', 'h-rtl', 'v-ltr', 'v-rtl'] as const) {
  test(`rail and thumb follow an author-sized ${id} root`, async ({ page }) => {
    const vertical = id.startsWith('v-')
    const rtl = id.endsWith('-rtl')
    const root = slider(page, `slider-geometry-${id}`)
    await root.scrollIntoViewIfNeeded()

    const rootBox = await box(root)
    const expected = vertical ? TALL : SCRUBBER
    expect(Math.round(rootBox.width)).toBe(expected.width)
    expect(Math.round(rootBox.height)).toBe(expected.height)

    const railBox = await box(root.locator('[data-part="rail"]'))
    const thumbBox = await box(root.getByRole('slider'))
    const thumbX = thumbBox.x + thumbBox.width / 2
    const thumbY = thumbBox.y + thumbBox.height / 2
    const centerX = rootBox.x + rootBox.width / 2
    const centerY = rootBox.y + rootBox.height / 2

    if (vertical) {
      // The rail spans the root's full height, centered on its inline axis.
      expect(railBox.y).toBeCloseTo(rootBox.y, 0)
      expect(railBox.height).toBeCloseTo(rootBox.height, 0)
      expect(railBox.x + railBox.width / 2).toBeCloseTo(centerX, 0)
      // Value 25 of 0-100 sits a quarter up from the bottom in both directions.
      expect(thumbY).toBeCloseTo(
        rootBox.y + rootBox.height - rootBox.height * 0.25,
        0,
      )
      expect(thumbX).toBeCloseTo(centerX, 0)
    } else {
      // The rail spans the root's full width, centered on its block axis.
      expect(railBox.x).toBeCloseTo(rootBox.x, 0)
      expect(railBox.width).toBeCloseTo(rootBox.width, 0)
      expect(railBox.y + railBox.height / 2).toBeCloseTo(centerY, 0)
      // Value 25 sits a quarter in from the inline start, mirrored in RTL.
      const fromStart = rootBox.width * 0.25
      expect(thumbX).toBeCloseTo(
        rtl ? rootBox.x + rootBox.width - fromStart : rootBox.x + fromStart,
        0,
      )
      expect(thumbY).toBeCloseTo(centerY, 0)
    }
  })
}
