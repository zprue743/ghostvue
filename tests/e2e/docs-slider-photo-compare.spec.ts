import type { CDPSession, Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { docsTest as test, expect, waitForHydration } from '../support/docs'

/*
 * slider/photo-compare builds two controls on useGhostSlider. The warmth
 * slider keeps every binding; the photo comparison keeps the thumb's slider
 * semantics and keyboard stepping but owns pointer input on the whole photo,
 * with `touch-action: pan-y` so a vertical swipe on the photo still scrolls
 * the page. Touch runs through real Chromium touch input (CDP), so the
 * browser itself decides between panning and sending pointer events.
 */

const EXAMPLE_ID = 'slider/photo-compare'

function compareSlider(root: Locator): Locator {
  return root.getByRole('slider', { name: 'Compare edited photo' })
}

function warmthSlider(root: Locator): Locator {
  return root.getByRole('slider', { name: 'Warmth' })
}

function frameOf(root: Locator): Locator {
  return root.locator('.photo-compare__frame')
}

/** Share of the frame's width the edited photo shows, as a 0–100 number. */
async function editedShare(root: Locator): Promise<number> {
  return root.locator('[data-layer="edited"]').evaluate((element) => {
    const frame = element.parentElement
    if (!frame) return Number.NaN
    const clip = getComputedStyle(element).clipPath
    const match = /inset\(0(?:px)? ([\d.]+)%/.exec(clip)
    return match ? 100 - Number(match[1]) : Number.NaN
  })
}

/** The x coordinate at `percent` of the frame's width, mid-height. */
async function framePoint(
  root: Locator,
  percent: number,
): Promise<{ x: number; y: number }> {
  const box = await frameOf(root).boundingBox()
  if (!box) throw new Error('photo frame is not rendered')
  return {
    x: box.x + (box.width * percent) / 100,
    y: box.y + box.height / 2,
  }
}

async function touch(
  cdp: CDPSession,
  type: 'touchStart' | 'touchMove' | 'touchEnd',
  point?: { x: number; y: number },
): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: point ? [{ x: point.x, y: point.y }] : [],
  })
}

/** A finger swipe in small steps, as a real gesture arrives. */
async function swipe(
  cdp: CDPSession,
  from: { x: number; y: number },
  to: { x: number; y: number },
  steps = 12,
): Promise<void> {
  await touch(cdp, 'touchStart', from)
  for (let step = 1; step <= steps; step += 1) {
    await touch(cdp, 'touchMove', {
      x: from.x + ((to.x - from.x) * step) / steps,
      y: from.y + ((to.y - from.y) * step) / steps,
    })
  }
  await touch(cdp, 'touchEnd')
}

/**
 * Resolves once the page has kept its scroll position for 250 ms. A swipe
 * leaves the page gliding, so a point measured on the photo before that can be
 * under the docs' sticky header by the time the finger lands.
 */
async function waitForScrollEnd(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let position = window.scrollY
        let since = performance.now()
        const check = (now: number) => {
          if (window.scrollY !== position) {
            position = window.scrollY
            since = now
          }
          if (now - since >= 250) resolve()
          else requestAnimationFrame(check)
        }
        requestAnimationFrame(check)
      }),
  )
}

async function centerPhoto(root: Locator): Promise<void> {
  await frameOf(root).evaluate((element) => {
    element.scrollIntoView({ block: 'center', behavior: 'instant' })
  })
}

test.describe('slider/photo-compare', () => {
  test('both sliders step with every documented key', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const compare = compareSlider(root)
    await expect(compare).toHaveAttribute('aria-valuenow', '50')
    await expect(compare).toHaveAttribute('aria-valuemin', '0')
    await expect(compare).toHaveAttribute('aria-valuemax', '100')
    await expect(compare).toHaveAttribute('aria-valuetext', '50 percent edited')
    expect(await editedShare(root)).toBeCloseTo(50)

    await compare.focus()
    await expect(compare).toBeFocused()
    const steps: [string, string][] = [
      ['ArrowRight', '51'],
      ['ArrowRight', '52'],
      ['ArrowLeft', '51'],
      ['PageUp', '61'],
      ['PageDown', '51'],
      ['End', '100'],
      ['Home', '0'],
    ]
    for (const [key, value] of steps) {
      await page.keyboard.press(key)
      await expect(compare, key).toHaveAttribute('aria-valuenow', value)
    }
    await expect(compare).toHaveAttribute('aria-valuetext', '0 percent edited')
    expect(await editedShare(root)).toBeCloseTo(0)
    await expect(compare).toBeFocused()

    // The conventional slider is the next Tab stop and keeps its own keys.
    await page.keyboard.press('Tab')
    const warmth = warmthSlider(root)
    await expect(warmth).toBeFocused()
    await expect(warmth).toHaveAttribute('aria-valuenow', '40')
    await page.keyboard.press('ArrowRight')
    await expect(warmth).toHaveAttribute('aria-valuenow', '45')
    await expect(warmth).toHaveAttribute('aria-valuetext', '45 percent')
    await expect(root.getByText('45%')).toBeVisible()
    // Page keys move ten steps or a tenth of the range, whichever is larger:
    // ten steps of 5 here.
    await page.keyboard.press('PageDown')
    await expect(warmth).toHaveAttribute('aria-valuenow', '0')
    await page.keyboard.press('PageUp')
    await expect(warmth).toHaveAttribute('aria-valuenow', '50')
    await page.keyboard.press('End')
    await expect(warmth).toHaveAttribute('aria-valuenow', '100')
    await page.keyboard.press('Home')
    await expect(warmth).toHaveAttribute('aria-valuenow', '0')
    await expect(root.locator('input[name="warmth"]')).toHaveValue('0')
  })

  test('a mouse press anywhere on the photo drags the divider and focuses the handle', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const compare = compareSlider(root)

    const start = await framePoint(root, 20)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await expect(compare).toHaveAttribute('aria-valuenow', '20')
    await expect(compare).toBeFocused()
    const end = await framePoint(root, 80)
    await page.mouse.move(end.x, end.y, { steps: 8 })
    await expect(compare).toHaveAttribute('aria-valuenow', '80')
    // Pointer capture keeps the drag going past the frame's edge, clamped.
    const beyond = await framePoint(root, 130)
    await page.mouse.move(beyond.x, beyond.y, { steps: 4 })
    await expect(compare).toHaveAttribute('aria-valuenow', '100')
    await page.mouse.up()
    expect(await editedShare(root)).toBeCloseTo(100)

    // After release, moving the mouse changes nothing.
    await page.mouse.move(start.x, start.y)
    await expect(compare).toHaveAttribute('aria-valuenow', '100')

    // The handle sits on the divider.
    const handle = await compare.boundingBox()
    const divider = await root.locator('.photo-compare__divider').boundingBox()
    if (!handle || !divider) throw new Error('handle or divider missing')
    expect(handle.x + handle.width / 2).toBeCloseTo(
      divider.x + divider.width / 2,
      0,
    )

    // The warmth slider keeps the composable's own track drag.
    const warmth = warmthSlider(root)
    const track = await root.locator('[data-part="track"]').boundingBox()
    if (!track) throw new Error('warmth track missing')
    await page.mouse.move(track.x + 2, track.y + track.height / 2)
    await page.mouse.down()
    await page.mouse.move(
      track.x + track.width * 0.7,
      track.y + track.height / 2,
      { steps: 6 },
    )
    await page.mouse.up()
    await expect(warmth).toHaveAttribute('aria-valuenow', '70')
    await expect(warmth).toBeFocused()
  })

  test.describe('on a touch screen', () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 700 } })

    test('a vertical swipe on the photo scrolls the page and a sideways swipe drags', async ({
      page,
      docsUrl,
    }) => {
      await page.goto(`${docsUrl}/components/slider.html`)
      const root = page.locator(
        `[data-example-id="${EXAMPLE_ID}"] [data-testid="ghost-example-preview"]`,
      )
      await waitForHydration(page)
      await expect(frameOf(root)).toHaveCSS('touch-action', 'pan-y')
      // Center the photo so there is page to scroll both ways.
      await centerPhoto(root)
      const compare = compareSlider(root)
      await expect(compare).toHaveAttribute('aria-valuenow', '50')
      const cdp = await page.context().newCDPSession(page)

      const scrollBefore = await page.evaluate(() => window.scrollY)
      const middle = await framePoint(root, 50)
      await swipe(
        cdp,
        { x: middle.x + 20, y: middle.y + 40 },
        { x: middle.x + 20, y: middle.y - 160 },
      )
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(scrollBefore + 100)
      await expect(compare).toHaveAttribute('aria-valuenow', '50')

      await waitForScrollEnd(page)
      await centerPhoto(root)
      const from = await framePoint(root, 50)
      const to = await framePoint(root, 25)
      await swipe(cdp, from, to)
      await expect(compare).toHaveAttribute('aria-valuenow', '25')
      expect(await editedShare(root)).toBeCloseTo(25)

      // A tap moves the divider to the tapped point.
      const tap = await framePoint(root, 75)
      await page.touchscreen.tap(tap.x, tap.y)
      await expect(compare).toHaveAttribute('aria-valuenow', '75')
    })
  })
})
