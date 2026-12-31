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

test('a disabled themed GhostSlider fades its fill and keeps the thumb solid', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'slider/audio-mixer',
    { theme: 'default', density: 'comfortable', mode: 'light' },
  )
  const paint = (name: RegExp) =>
    preview
      .getByRole('slider', { name })
      .first()
      .evaluate((thumb) => {
        const read = (part: string) =>
          getComputedStyle(
            thumb.parentElement?.querySelector(`[data-part="${part}"]`) ??
              thumb,
          )
        return {
          track: read('track').opacity,
          range: read('range').opacity,
          fill: read('range').backgroundColor,
          thumb: read('thumb').opacity,
          edge: read('thumb').borderTopColor,
        }
      })

  const enabled = await paint(/master output/i)
  expect(enabled).toMatchObject({ track: '1', range: '1', thumb: '1' })
  expect(enabled.edge).toBe(enabled.fill)

  const disabled = await paint(/safety limiter/i)
  expect(disabled).toMatchObject({ track: '0.55', range: '0.55', thumb: '1' })
  expect(disabled.edge).not.toBe(disabled.fill)

  await page.emulateMedia({ forcedColors: 'active' })
  const forced = await paint(/safety limiter/i)
  expect(forced).toMatchObject({ track: '1', range: '1', thumb: '1' })
  expect(forced.edge).toBe(forced.fill)
  expect(forced.fill).not.toBe((await paint(/master output/i)).fill)
})

test('GhostSlider ignores the pointer and keys inside a disabled fieldset @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await gotoFixture(page, playgroundUrl)
  const slider = page.getByTestId('slider-disabled-fieldset')
  const thumb = slider.getByRole('slider')

  await clickTrack(page, slider, 0.3)
  await dragTrack(page, slider, 0.6, 0.9)
  await thumb.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('End')
  await expectValues(slider, [60])
})

test('GhostSlider in a disabled fieldset is no Tab stop until the fieldset is enabled @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await gotoFixture(page, playgroundUrl)
  const slider = page.getByTestId('slider-disabled-fieldset')
  const thumb = slider.getByRole('slider')
  await expect(thumb).toHaveAttribute('aria-disabled', 'true')
  await expect(thumb).toHaveAttribute('tabindex', '-1')

  await page
    .getByRole('group', { name: 'Disabled group' })
    .evaluate((fieldset: HTMLFieldSetElement) => {
      fieldset.disabled = false
    })
  await expect(thumb).not.toHaveAttribute('aria-disabled')
  await expect(thumb).toHaveAttribute('tabindex', '0')
  await clickTrack(page, slider, 0.3)
  await expectValues(slider, [30])
})

test('GhostSlider pulls apart thumbs that share a value in either direction @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await gotoFixture(page, playgroundUrl)
  const slider = page.getByTestId('slider-stacked')
  const updates = page.getByTestId('updates-stacked')
  const low = slider.getByRole('slider').nth(0)
  const high = slider.getByRole('slider').nth(1)

  // A press without movement picks no thumb. The high one is on top.
  await clickTrack(page, slider, 0.5)
  await expect(high).toBeFocused()
  await expect(updates).toHaveText('[]')

  await dragTrack(page, slider, 0.5, 0.3)
  await expectValues(slider, [30, 50])
  await expect(low).toBeFocused()

  // Back together, then up from the stacked pair.
  await dragTrack(page, slider, 0.3, 0.9)
  await expectValues(slider, [50, 50])
  await expect(low).toBeFocused()
  await dragTrack(page, slider, 0.5, 0.7)
  await expectValues(slider, [50, 70])
  await expect(high).toBeFocused()

  // Together at the maximum, where only the low thumb can move.
  await dragTrack(page, slider, 0.7, 1.05)
  await dragTrack(page, slider, 0.5, 1.05)
  await expectValues(slider, [100, 100])
  await dragTrack(page, slider, 1, 0.8)
  await expectValues(slider, [80, 100])
  await expect(low).toBeFocused()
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

/*
 * Update counts come from the fixture's log of every emitted payload. The
 * final value alone would hide a repeated update.
 */
test('GhostSlider emits one update for one controlled track click', async ({
  page,
  playgroundUrl,
}) => {
  await gotoFixture(page, playgroundUrl)
  const single = page.getByTestId('slider-controlled-single')
  const singleUpdates = page.getByTestId('updates-controlled-single')
  await clickTrack(page, single, 0.95)
  await expectValues(single, [95])
  await expect(singleUpdates).toHaveText('[95]')
  await expect(single.getByRole('slider')).toBeFocused()

  // A press that snaps to the current value changes nothing.
  await clickTrack(page, single, 0.95)
  await clickTrack(page, single, 0.5)
  await expectValues(single, [50])
  await expect(singleUpdates).toHaveText('[95,50]')

  const range = page.getByTestId('slider-controlled-range')
  await clickTrack(page, range, 0.95)
  await expectValues(range, [5, 95])
  await expect(page.getByTestId('updates-controlled-range')).toHaveText(
    '[[5,95]]',
  )
  await expect(range.getByRole('slider').nth(1)).toBeFocused()
})

test('GhostSlider emits each new value once while dragging', async ({
  page,
  playgroundUrl,
}) => {
  await gotoFixture(page, playgroundUrl)
  const single = page.getByTestId('slider-controlled-single')
  const start = await trackPoint(single, 0.2)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  for (const fraction of [0.2, 0.3, 0.3, 0.4, 0.3]) {
    const { x, y } = await trackPoint(single, fraction)
    await page.mouse.move(x, y)
  }
  await page.mouse.up()
  const updates = page.getByTestId('updates-controlled-single')
  await expect(updates).toHaveText('[20,30,40,30]')
  await expect(single.getByRole('slider')).toBeFocused()

  // The release ended the drag.
  const away = await trackPoint(single, 0.9)
  await page.mouse.move(away.x, away.y)
  await expectValues(single, [30])
  await expect(updates).toHaveText('[20,30,40,30]')
})

test('GhostSlider asks a declining parent once per gesture and position', async ({
  page,
  playgroundUrl,
}) => {
  await gotoFixture(page, playgroundUrl)
  const slider = page.getByTestId('slider-declined')
  const updates = page.getByTestId('updates-declined')
  const { x, y } = await trackPoint(slider, 0.95)

  // Pointer jitter inside one step repeats the position, not the request.
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + 2)
  await page.mouse.move(x, y)
  await page.mouse.up()
  await expect(updates).toHaveText('[95]')
  await expectValues(slider, [5])

  // A later gesture asks again.
  await page.mouse.click(x, y)
  await expect(updates).toHaveText('[95,95]')
  await expectValues(slider, [5])
})
