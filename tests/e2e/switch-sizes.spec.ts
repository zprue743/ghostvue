import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Themed GhostSwitch sizing. The button host keeps the control-size minimum
 * as its hit target, so a switch row lines up with a GhostButton and coarse
 * pointers still get 44px, while the painted track is a ratio of the control
 * label font (sm 1.25, md 1.43, lg 1.6) and stays well under the hit height.
 * See "Rendering and customization" in the switch spec.
 */
const densities = ['compact', 'comfortable', 'spacious'] as const
const sizes = ['sm', 'md', 'lg'] as const

/** `control.size.<size>.min` per density, from the generated tokens. */
const minHeights = {
  compact: { sm: 28, md: 32, lg: 36 },
  comfortable: { sm: 32, md: 36, lg: 40 },
  spacious: { sm: 36, md: 40, lg: 44 },
} as const

/** Comfortable track heights the recipe ratios are tuned for. */
const comfortableTracks = { sm: 16.25, md: 20, lg: 24 } as const

interface SwitchGeometry {
  hit: DOMRect
  track: DOMRect
  thumb: DOMRect
  button: DOMRect
}

async function geometry(
  row: Locator,
  control: string,
): Promise<SwitchGeometry> {
  return row.evaluate((element, name) => {
    const host = element.querySelector<HTMLElement>(`[data-control="${name}"]`)
    const button = element.querySelector<HTMLElement>('[data-control="button"]')
    const track = host?.querySelector('[data-part="track"]')
    const thumb = host?.querySelector('[data-part="thumb"]')
    if (!host || !button || !track || !thumb) {
      throw new Error(`missing ${name} switch parts`)
    }
    return {
      hit: host.getBoundingClientRect().toJSON() as DOMRect,
      track: track.getBoundingClientRect().toJSON() as DOMRect,
      thumb: thumb.getBoundingClientRect().toJSON() as DOMRect,
      button: button.getBoundingClientRect().toJSON() as DOMRect,
    }
  }, control)
}

async function gotoFixture(page: Page, playgroundUrl: string): Promise<void> {
  await page.goto(new URL('/switch-sizes.html', playgroundUrl).href)
  await expect(
    page.getByRole('heading', { name: 'Switch sizes' }),
  ).toBeVisible()
}

test.describe('themed switch sizes', () => {
  test.beforeEach(async ({ page, playgroundUrl }) => {
    await gotoFixture(page, playgroundUrl)
  })

  test('the hit target matches GhostButton while the track stays smaller', async ({
    page,
  }) => {
    for (const density of densities) {
      for (const size of sizes) {
        const row = page.getByTestId(`row-${density}-${size}`)
        const name = `${density} ${size}`
        const { hit, track, button } = await geometry(row, 'on')

        expect(hit.height, `${name} hit`).toBeCloseTo(
          minHeights[density][size],
          1,
        )
        expect(
          Math.abs(hit.height - button.height),
          `${name} button`,
        ).toBeLessThan(0.5)
        expect(track.height, `${name} track`).toBeLessThan(hit.height * 0.7)
        expect(track.width / track.height, `${name} aspect`).toBeCloseTo(1.8, 1)
        expect(
          Math.abs(track.top + track.height / 2 - (hit.top + hit.height / 2)),
          `${name} centered`,
        ).toBeLessThan(0.5)
      }
    }
  })

  test('comfortable tracks step 16, 20 and 24px across sizes', async ({
    page,
  }) => {
    for (const size of sizes) {
      const row = page.getByTestId(`row-comfortable-${size}`)
      const { track } = await geometry(row, 'off')
      expect(track.height, size).toBeCloseTo(comfortableTracks[size], 1)
    }
  })

  test('the thumb sits inside the track and travels to the end inset', async ({
    page,
  }) => {
    for (const density of densities) {
      for (const size of sizes) {
        const row = page.getByTestId(`row-${density}-${size}`)
        const name = `${density} ${size}`
        const off = await geometry(row, 'off')
        const on = await geometry(row, 'on')
        const inset = off.thumb.left - off.track.left

        expect(inset, `${name} inset`).toBeGreaterThan(1)
        expect(
          off.thumb.top - off.track.top,
          `${name} block inset`,
        ).toBeCloseTo(inset, 1)
        expect(
          on.track.right - on.thumb.right,
          `${name} end inset`,
        ).toBeCloseTo(inset, 1)
      }
    }
  })

  test('has no axe violations', async ({ page }) => {
    await expectNoAxeViolations(page)
  })
})

test.describe('themed switch sizes on a coarse pointer', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('every size keeps a 44px hit target without growing the track', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoFixture(page, playgroundUrl)
    expect(
      await page.evaluate(() => matchMedia('(pointer: coarse)').matches),
    ).toBe(true)

    for (const size of sizes) {
      const row = page.getByTestId(`row-comfortable-${size}`)
      const { hit, track } = await geometry(row, 'on')
      expect(hit.height, size).toBeCloseTo(44, 1)
      expect(hit.width, size).toBeGreaterThanOrEqual(44)
      expect(track.height, size).toBeCloseTo(comfortableTracks[size], 1)
    }
  })
})
