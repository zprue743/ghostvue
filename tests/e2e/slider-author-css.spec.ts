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

test('default-slot content starts at the top of the root and leaves its size alone', async ({
  page,
}) => {
  const cases = [
    // Unstyled in a flex row: the 12rem x 2.5rem default.
    { id: 'slider-slot-default', width: 192, height: 40 },
    { id: 'slider-slot-vertical', width: TALL.width, height: TALL.height },
    { id: 'slider-slot-classed', ...SCRUBBER },
  ]
  for (const { id, width, height } of cases) {
    const root = slider(page, id)
    await root.scrollIntoViewIfNeeded()
    const rootBox = await box(root)
    expect(Math.round(rootBox.width), id).toBe(width)
    expect(Math.round(rootBox.height), id).toBe(height)

    const labelBox = await box(root.locator('.slot-label'))
    // The label shares the root's box with the default size instead of
    // following it in block flow.
    expect(labelBox.y, id).toBeCloseTo(rootBox.y, 0)
    expect(labelBox.y + labelBox.height, id).toBeLessThanOrEqual(
      rootBox.y + rootBox.height + 0.5,
    )

    // The rail still spans the root on its value axis.
    const railBox = await box(root.locator('[data-part="rail"]'))
    if (id === 'slider-slot-vertical') {
      expect(railBox.height, id).toBeCloseTo(rootBox.height, 0)
    } else {
      expect(railBox.width, id).toBeCloseTo(rootBox.width, 0)
      expect(railBox.y + railBox.height / 2, id).toBeCloseTo(
        rootBox.y + rootBox.height / 2,
        0,
      )
    }
  }
})

test('an unstyled slider beside an outside float keeps its height', async ({
  page,
}) => {
  const root = slider(page, 'slider-beside-float')
  await root.scrollIntoViewIfNeeded()
  const rootBox = await box(root)
  const floatBox = await box(page.getByTestId('external-float'))
  // The slider's sizing never clears floats outside it, so it stays 2.5rem
  // tall instead of growing to the float's bottom.
  expect(Math.round(rootBox.height)).toBe(40)
  expect(rootBox.y + rootBox.height).toBeLessThan(floatBox.y + floatBox.height)
  // Its rail and label stay on the slider's own box.
  const railBox = await box(root.locator('[data-part="rail"]'))
  expect(railBox.y + railBox.height / 2).toBeCloseTo(
    rootBox.y + rootBox.height / 2,
    0,
  )
  const labelBox = await box(root.locator('.slot-label'))
  expect(labelBox.y).toBeCloseTo(rootBox.y, 0)
  // Following content starts right after the slider, not after the float.
  const after = await box(page.getByTestId('after-float-slider'))
  expect(after.y).toBeLessThan(floatBox.y + floatBox.height)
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
