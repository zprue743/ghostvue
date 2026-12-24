import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostSlider pointer input with real coordinates, so the browser picks the
 * event target. Dispatching an event to the track would miss a fill or thumb
 * that sits on top of it.
 */

/** Viewport point at `fraction` of the track, measured from its left edge. */
async function trackPoint(slider: Locator, fraction: number) {
  const track = slider.locator('[data-part="track"]')
  await track.scrollIntoViewIfNeeded()
  const rect = await track.boundingBox()
  if (!rect) throw new Error('Expected a rendered track')
  return { x: rect.x + rect.width * fraction, y: rect.y + rect.height / 2 }
}

async function clickTrack(page: Page, slider: Locator, fraction: number) {
  const { x, y } = await trackPoint(slider, fraction)
  await page.mouse.click(x, y)
}

async function dragTrack(
  page: Page,
  slider: Locator,
  from: number,
  to: number,
) {
  const start = await trackPoint(slider, from)
  const end = await trackPoint(slider, to)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(end.x, end.y, { steps: 4 })
  await page.mouse.up()
}

async function expectValues(slider: Locator, values: readonly number[]) {
  const thumbs = slider.getByRole('slider')
  await expect(thumbs).toHaveCount(values.length)
  for (const [index, value] of values.entries()) {
    await expect(thumbs.nth(index)).toHaveAttribute(
      'aria-valuenow',
      String(value),
    )
  }
}

async function gotoFixture(page: Page, playgroundUrl: string) {
  await page.goto(new URL('/slider-pointer.html', playgroundUrl).href)
  await expect(
    page.getByRole('heading', { name: 'Slider pointer input' }),
  ).toBeVisible()
}

test('GhostSlider without a theme takes presses and drags on both sides of a single thumb @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'slider/basic',
  )
  const slider = preview.locator('.ghost-slider')
  const thumb = slider.getByRole('slider')
  await expectValues(slider, [35])

  for (const percent of [20, 70, 20]) {
    await clickTrack(page, slider, percent / 100)
    await expectValues(slider, [percent])
    await expect(thumb).toBeFocused()
  }

  await clickTrack(page, slider, 0.7)
  await dragTrack(page, slider, 0.3, 0.5)
  await expectValues(slider, [50])
  await expect(thumb).toBeFocused()

  // The drag ended with the button release.
  const away = await trackPoint(slider, 0.9)
  await page.mouse.move(away.x, away.y)
  await expectValues(slider, [50])
})

test('GhostSlider without a theme moves the nearest range thumb from the fill @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'slider/range',
  )
  const slider = preview.locator('.ghost-slider')
  const [low, high] = [
    slider.getByRole('slider').nth(0),
    slider.getByRole('slider').nth(1),
  ]
  await expectValues(slider, [25, 75])

  // Halfway between the thumbs is a tie, which the lower thumb wins.
  await clickTrack(page, slider, 0.5)
  await expectValues(slider, [50, 75])
  await expect(low).toBeFocused()

  await clickTrack(page, slider, 0.25)
  await expectValues(slider, [25, 75])

  await clickTrack(page, slider, 0.4)
  await expectValues(slider, [40, 75])
  await expect(low).toBeFocused()

  await dragTrack(page, slider, 0.65, 0.55)
  await expectValues(slider, [40, 55])
  await expect(high).toBeFocused()
})

test('GhostSlider ignores presses on the fill and track while disabled', async ({
  page,
  playgroundUrl,
}) => {
  await gotoFixture(page, playgroundUrl)
  const single = page.getByTestId('slider-disabled-single')
  const range = page.getByTestId('slider-disabled-range')

  for (const fraction of [0.3, 0.9]) {
    await clickTrack(page, single, fraction)
    await dragTrack(page, range, fraction, 0.5)
  }
  await expectValues(single, [60])
  await expectValues(range, [25, 75])
  await expect(single.getByRole('slider')).not.toBeFocused()
})

test('themed GhostSlider keeps track presses, fill presses and thumb drags', async ({
  page,
  playgroundUrl,
}) => {
  await gotoFixture(page, playgroundUrl)
  const single = page.getByTestId('slider-themed-single')
  await clickTrack(page, single, 0.8)
  await expectValues(single, [80])
  await clickTrack(page, single, 0.3)
  await expectValues(single, [30])
  await dragTrack(page, single, 0.3, 0.7)
  await expectValues(single, [70])

  const range = page.getByTestId('slider-themed-range')
  await clickTrack(page, range, 0.4)
  await expectValues(range, [40, 75])
  await dragTrack(page, range, 0.75, 0.9)
  await expectValues(range, [40, 90])
})
