import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

test.describe('GhostSlider', () => {
  test('adjusts from keyboard, participates in forms, and has no axe violations', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const heading = page.getByRole('heading', {
        name: 'GhostSlider',
        level: 2,
      })
      await expect(heading).toBeVisible()

      const ceiling = page.getByRole('slider', { name: 'Price ceiling' })
      await expect(ceiling).toHaveAttribute('aria-valuenow', '40')
      await ceiling.focus()
      await page.keyboard.press('ArrowRight')
      await expect(page.getByText('Price ceiling: 50')).toBeVisible()
      await page.keyboard.press('Home')
      await expect(ceiling).toHaveAttribute('aria-valuenow', '0')

      const low = page.getByRole('slider', { name: 'Price band' }).first()
      await low.focus()
      await page.keyboard.press('ArrowRight')
      await expect(page.getByText('Interval: 30–80')).toBeVisible()

      await page.getByRole('button', { name: 'Apply filter' }).click()
      await expect(page.getByText('Filter applied: 30–80')).toBeVisible()

      const singleTrack = page
        .getByTestId('slider-single')
        .locator('[data-part="track"]')
      const trackBox = await singleTrack.boundingBox()
      expect(trackBox).not.toBeNull()
      if (!trackBox) return
      const trackY = trackBox.y + trackBox.height / 2
      await page.mouse.move(trackBox.x + trackBox.width * 0.15, trackY)
      await page.mouse.down()
      await page.mouse.move(trackBox.x + trackBox.width * 0.75, trackY)
      await page.mouse.up()
      await expect(page.getByText('Price ceiling: 150')).toBeVisible()

      const themed = page.getByRole('slider', { name: 'Master volume' })
      await themed.focus()
      await page.keyboard.press('PageUp')
      await expect(themed).toHaveAttribute('aria-valuenow', '65')

      const results = await new AxeBuilder({ page })
        .include('[aria-labelledby="slider-heading"]')
        .analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })

  test('steps a horizontal LTR slider with every documented horizontal key', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      // 0–200 in steps of 10, so the large step is max(10 * 10, 200 / 10).
      const ceiling = page.getByRole('slider', { name: 'Price ceiling' })
      await expect(ceiling).toHaveAttribute('aria-valuenow', '40')
      await ceiling.focus()
      await expect(ceiling).toBeFocused()

      await page.keyboard.press('ArrowRight')
      await expect(ceiling).toHaveAttribute('aria-valuenow', '50')
      await page.keyboard.press('ArrowLeft')
      await expect(ceiling).toHaveAttribute('aria-valuenow', '40')
      await page.keyboard.press('PageUp')
      await expect(ceiling).toHaveAttribute('aria-valuenow', '140')
      await page.keyboard.press('PageDown')
      await expect(ceiling).toHaveAttribute('aria-valuenow', '40')
      await page.keyboard.press('End')
      await expect(ceiling).toHaveAttribute('aria-valuenow', '200')
      await page.keyboard.press('PageUp')
      await expect(ceiling).toHaveAttribute('aria-valuenow', '200')
      await page.keyboard.press('Home')
      await expect(ceiling).toHaveAttribute('aria-valuenow', '0')
      await page.keyboard.press('PageDown')
      await expect(ceiling).toHaveAttribute('aria-valuenow', '0')
      await expect(page.getByText('Price ceiling: 0')).toBeVisible()
    } finally {
      await playground.close()
    }
  })

  test('centers thumbs and vertical rails across LTR/RTL, sizes, pointer drags, keyboard, and reactive dir @cross-browser', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)
      await expect(page.getByTestId('slider-geometry-lab')).toBeVisible()

      const measure = async (testId: string) =>
        page.getByTestId(testId).evaluate((root) => {
          const rectOf = (el: Element | null) => {
            if (!el) throw new Error('missing slider part')
            const r = el.getBoundingClientRect()
            return {
              left: r.left,
              right: r.right,
              top: r.top,
              bottom: r.bottom,
              width: r.width,
              height: r.height,
              centerX: r.left + r.width / 2,
              centerY: r.top + r.height / 2,
            }
          }
          const thumbs = Array.from(
            root.querySelectorAll('[data-part="thumb"]'),
          ).map((el) => rectOf(el))
          return {
            root: rectOf(root),
            rail: rectOf(root.querySelector('[data-part="rail"]')),
            track: rectOf(root.querySelector('[data-part="track"]')),
            thumbs,
          }
        })

      // 1. Inherited dir="rtl": horizontal single at min (sm=12), mid (md=16), max (lg=20)
      const hSmRtl = await measure('slider-lab-h-single-sm')
      expect(hSmRtl.thumbs[0]?.width).toBeCloseTo(12, 0.5)
      expect(hSmRtl.thumbs[0]?.centerX).toBeCloseTo(hSmRtl.track.right, 1)

      const hMdRtl = await measure('slider-lab-h-single-md')
      expect(hMdRtl.thumbs[0]?.width).toBeCloseTo(16, 0.5)
      expect(hMdRtl.thumbs[0]?.centerX).toBeCloseTo(hMdRtl.track.centerX, 1)

      const hLgRtl = await measure('slider-lab-h-single-lg')
      expect(hLgRtl.thumbs[0]?.width).toBeCloseTo(20, 0.5)
      expect(hLgRtl.thumbs[0]?.centerX).toBeCloseTo(hLgRtl.track.left, 1)

      // 2. Inherited dir="rtl": horizontal range at [0, 100]
      const hRangeRtl = await measure('slider-lab-h-range-md')
      expect(hRangeRtl.thumbs[0]?.centerX).toBeCloseTo(hRangeRtl.track.right, 1)
      expect(hRangeRtl.thumbs[1]?.centerX).toBeCloseTo(hRangeRtl.track.left, 1)

      // 3. Inherited dir="rtl": vertical single (sm) and range (lg) rail & thumb inline centering
      const vSmRtl = await measure('slider-lab-v-single-sm')
      expect(vSmRtl.rail.centerX).toBeCloseTo(vSmRtl.root.centerX, 1)
      expect(vSmRtl.thumbs[0]?.centerX).toBeCloseTo(vSmRtl.track.centerX, 1)
      expect(vSmRtl.thumbs[0]?.centerY).toBeCloseTo(vSmRtl.track.centerY, 1)

      const vRangeRtl = await measure('slider-lab-v-range-lg')
      expect(vRangeRtl.rail.centerX).toBeCloseTo(vRangeRtl.root.centerX, 1)
      expect(vRangeRtl.thumbs[0]?.centerX).toBeCloseTo(
        vRangeRtl.track.centerX,
        1,
      )
      expect(vRangeRtl.thumbs[1]?.centerX).toBeCloseTo(
        vRangeRtl.track.centerX,
        1,
      )
      expect(vRangeRtl.thumbs[0]?.centerY).toBeCloseTo(
        vRangeRtl.track.bottom - vRangeRtl.track.height * 0.2,
        1,
      )
      expect(vRangeRtl.thumbs[1]?.centerY).toBeCloseTo(
        vRangeRtl.track.bottom - vRangeRtl.track.height * 0.8,
        1,
      )

      // 4. Keyboard RTL on horizontal single sm (starts at 0)
      const hSmThumb = page
        .getByTestId('slider-lab-h-single-sm')
        .getByRole('slider')
      await hSmThumb.focus()
      await page.keyboard.press('ArrowLeft')
      await expect(hSmThumb).toHaveAttribute('aria-valuenow', '1')
      await page.keyboard.press('End')
      await expect(hSmThumb).toHaveAttribute('aria-valuenow', '100')
      const hSmRtlMax = await measure('slider-lab-h-single-sm')
      expect(hSmRtlMax.thumbs[0]?.centerX).toBeCloseTo(hSmRtlMax.track.left, 1)
      await page.keyboard.press('Home')
      await expect(hSmThumb).toHaveAttribute('aria-valuenow', '0')

      // 5. Pointer drag in RTL: horizontal single md to 25% (from right) and 100% (left endpoint)
      await page.getByTestId('slider-lab-h-single-md').scrollIntoViewIfNeeded()
      const hMdBeforeDrag = await measure('slider-lab-h-single-md')
      const hMdPointerTarget =
        hMdBeforeDrag.track.right - hMdBeforeDrag.track.width * 0.25
      await page.mouse.move(
        hMdBeforeDrag.track.centerX,
        hMdBeforeDrag.track.centerY,
      )
      await page.mouse.down()
      await page.mouse.move(hMdPointerTarget, hMdBeforeDrag.track.centerY)
      await page.mouse.up()
      const hMdThumb = page
        .getByTestId('slider-lab-h-single-md')
        .getByRole('slider')
      await expect(hMdThumb).toHaveAttribute('aria-valuenow', '25')
      const hMdAfterDrag = await measure('slider-lab-h-single-md')
      expect(hMdAfterDrag.thumbs[0]?.centerX).toBeCloseTo(hMdPointerTarget, 1.5)

      // Pointer drag horizontal range in RTL: move low thumb to 30%, high thumb to 70%
      await page.getByTestId('slider-lab-h-range-md').scrollIntoViewIfNeeded()
      const hRangeBeforeDrag = await measure('slider-lab-h-range-md')
      const hRangeLowX =
        hRangeBeforeDrag.track.right - hRangeBeforeDrag.track.width * 0.3
      const hRangeHighX =
        hRangeBeforeDrag.track.right - hRangeBeforeDrag.track.width * 0.7
      await page.mouse.move(
        hRangeBeforeDrag.track.right - 2,
        hRangeBeforeDrag.track.centerY,
      )
      await page.mouse.down()
      await page.mouse.move(hRangeLowX, hRangeBeforeDrag.track.centerY)
      await page.mouse.up()
      await page.mouse.move(
        hRangeBeforeDrag.track.left + 2,
        hRangeBeforeDrag.track.centerY,
      )
      await page.mouse.down()
      await page.mouse.move(hRangeHighX, hRangeBeforeDrag.track.centerY)
      await page.mouse.up()
      const hRangeThumbs = page
        .getByTestId('slider-lab-h-range-md')
        .getByRole('slider')
      await expect(hRangeThumbs.nth(0)).toHaveAttribute('aria-valuenow', '30')
      await expect(hRangeThumbs.nth(1)).toHaveAttribute('aria-valuenow', '70')
      const hRangeAfterDrag = await measure('slider-lab-h-range-md')
      expect(hRangeAfterDrag.thumbs[0]?.centerX).toBeCloseTo(hRangeLowX, 1.5)
      expect(hRangeAfterDrag.thumbs[1]?.centerX).toBeCloseTo(hRangeHighX, 1.5)

      // Pointer drag vertical single in RTL: drag to min (bottom) and max (top)
      await page.getByTestId('slider-lab-v-single-sm').scrollIntoViewIfNeeded()
      const vSmBeforeDrag = await measure('slider-lab-v-single-sm')
      await page.mouse.move(
        vSmBeforeDrag.track.centerX,
        vSmBeforeDrag.track.centerY,
      )
      await page.mouse.down()
      // Overshoot the track edge: Firefox reports integer mouse coordinates,
      // so a pointer exactly on a fractional edge can land a pixel inside the
      // track. Past-the-edge positions clamp to the endpoint in every engine.
      await page.mouse.move(
        vSmBeforeDrag.track.centerX,
        vSmBeforeDrag.track.bottom + 4,
      )
      await page.mouse.up()
      const vSmThumb = page
        .getByTestId('slider-lab-v-single-sm')
        .getByRole('slider')
      await expect(vSmThumb).toHaveAttribute('aria-valuenow', '0')
      const vSmMin = await measure('slider-lab-v-single-sm')
      expect(vSmMin.thumbs[0]?.centerX).toBeCloseTo(vSmMin.track.centerX, 1)
      expect(vSmMin.thumbs[0]?.centerY).toBeCloseTo(vSmMin.track.bottom, 1)

      await page.mouse.move(vSmMin.track.centerX, vSmMin.track.bottom - 2)
      await page.mouse.down()
      await page.mouse.move(vSmMin.track.centerX, vSmMin.track.top - 4)
      await page.mouse.up()
      await expect(vSmThumb).toHaveAttribute('aria-valuenow', '100')
      const vSmMax = await measure('slider-lab-v-single-sm')
      expect(vSmMax.thumbs[0]?.centerX).toBeCloseTo(vSmMax.track.centerX, 1)
      expect(vSmMax.thumbs[0]?.centerY).toBeCloseTo(vSmMax.track.top, 1)

      // 6. Toggle inherited dir from rtl -> ltr: verify endpoints & vertical rail flip cleanly
      await page.getByTestId('slider-toggle-inherited-dir').click()

      const hSmLtr = await measure('slider-lab-h-single-sm')
      expect(hSmLtr.thumbs[0]?.centerX).toBeCloseTo(hSmLtr.track.left, 1)

      const hLgLtr = await measure('slider-lab-h-single-lg')
      expect(hLgLtr.thumbs[0]?.centerX).toBeCloseTo(hLgLtr.track.right, 1)

      const vSmLtr = await measure('slider-lab-v-single-sm')
      expect(vSmLtr.rail.centerX).toBeCloseTo(vSmLtr.root.centerX, 1)
      expect(vSmLtr.thumbs[0]?.centerX).toBeCloseTo(vSmLtr.track.centerX, 1)

      // Pointer drag in LTR after inherited dir switch
      await page.getByTestId('slider-lab-h-single-md').scrollIntoViewIfNeeded()
      const hMdLtrBeforeDrag = await measure('slider-lab-h-single-md')
      const hMdLtrTarget =
        hMdLtrBeforeDrag.track.left + hMdLtrBeforeDrag.track.width * 0.75
      await page.mouse.move(
        hMdLtrBeforeDrag.track.left + hMdLtrBeforeDrag.track.width * 0.25,
        hMdLtrBeforeDrag.track.centerY,
      )
      await page.mouse.down()
      await page.mouse.move(hMdLtrTarget, hMdLtrBeforeDrag.track.centerY)
      await page.mouse.up()
      await expect(hMdThumb).toHaveAttribute('aria-valuenow', '75')
      const hMdLtrAfterDrag = await measure('slider-lab-h-single-md')
      expect(hMdLtrAfterDrag.thumbs[0]?.centerX).toBeCloseTo(hMdLtrTarget, 1.5)

      // 7. Reactive dir prop directly on slider (ltr -> rtl at value 25)
      const reactiveLtr = await measure('slider-lab-reactive-dir')
      expect(reactiveLtr.thumbs[0]?.centerX).toBeCloseTo(
        reactiveLtr.track.left + reactiveLtr.track.width * 0.25,
        1,
      )

      await page.getByTestId('slider-toggle-reactive-dir').click()
      const reactiveRtl = await measure('slider-lab-reactive-dir')
      expect(reactiveRtl.thumbs[0]?.centerX).toBeCloseTo(
        reactiveRtl.track.right - reactiveRtl.track.width * 0.25,
        1,
      )
    } finally {
      await playground.close()
    }
  })

  test('maps vertical pointer drags and arrow keys identically in RTL and LTR @cross-browser', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)
      const lab = page.getByTestId('slider-lab-v-range-lg')
      await lab.scrollIntoViewIfNeeded()
      await expect(
        page.getByTestId('slider-inherited-dir-host'),
      ).toHaveAttribute('dir', 'rtl')
      const [low, high] = [
        lab.getByRole('slider').nth(0),
        lab.getByRole('slider').nth(1),
      ]
      await expect(low).toHaveAttribute('aria-valuenow', '20')
      await expect(high).toHaveAttribute('aria-valuenow', '80')

      const geometry = async () =>
        lab.evaluate((root) => {
          const rect = (el: Element | null) => {
            if (!el) throw new Error('missing slider part')
            const r = el.getBoundingClientRect()
            return {
              top: r.top,
              bottom: r.bottom,
              height: r.height,
              centerX: r.left + r.width / 2,
              centerY: r.top + r.height / 2,
            }
          }
          return {
            track: rect(root.querySelector('[data-part="track"]')),
            thumbs: Array.from(
              root.querySelectorAll('[data-part="thumb"]'),
            ).map((el) => rect(el)),
          }
        })

      // Vertical sliders grow upward in both directions; RTL must not mirror
      // the block axis. Drag the high thumb to 60% (measured from the bottom).
      for (const dir of ['rtl', 'ltr'] as const) {
        if (dir === 'ltr') {
          await page.getByTestId('slider-toggle-inherited-dir').click()
          await expect(
            page.getByTestId('slider-inherited-dir-host'),
          ).toHaveAttribute('dir', 'ltr')
          await lab.scrollIntoViewIfNeeded()
        }
        await high.focus()
        await page.keyboard.press('End')
        await expect(high).toHaveAttribute('aria-valuenow', '100')
        await low.focus()
        await page.keyboard.press('Home')
        await expect(low).toHaveAttribute('aria-valuenow', '0')

        const start = await geometry()
        const highStart = start.thumbs[1]
        expect(highStart, dir).toBeDefined()
        if (!highStart) return
        const targetY = start.track.bottom - start.track.height * 0.6
        await page.mouse.move(highStart.centerX, highStart.centerY)
        await page.mouse.down()
        await page.mouse.move(start.track.centerX, targetY, { steps: 4 })
        await page.mouse.up()
        await expect(high, dir).toHaveAttribute('aria-valuenow', '60')
        await expect(low, dir).toHaveAttribute('aria-valuenow', '0')

        const after = await geometry()
        expect(
          Math.abs((after.thumbs[1]?.centerY ?? 0) - targetY),
        ).toBeLessThan(1.5)
        expect(
          Math.abs((after.thumbs[1]?.centerX ?? 0) - after.track.centerX),
        ).toBeLessThan(1)

        // All four arrows step it. The horizontal pair follows the direction.
        await high.focus()
        await expect(high, dir).toBeFocused()
        await page.keyboard.press('ArrowUp')
        await expect(high, dir).toHaveAttribute('aria-valuenow', '61')
        const [more, less] =
          dir === 'rtl'
            ? ['ArrowLeft', 'ArrowRight']
            : ['ArrowRight', 'ArrowLeft']
        await page.keyboard.press(more)
        await expect(high, dir).toHaveAttribute('aria-valuenow', '62')
        await page.keyboard.press(less)
        await expect(high, dir).toHaveAttribute('aria-valuenow', '61')
        await page.keyboard.press('ArrowDown')
        await expect(high, dir).toHaveAttribute('aria-valuenow', '60')
      }
    } finally {
      await playground.close()
    }
  })

  test('steps one unit at a time between large integers', async ({ page }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(`${playground.url}/slider-pointer.html`)

      // Millisecond timestamps, 1700000000000 to 1700000000100 in steps of 1.
      const min = 1_700_000_000_000
      const max = min + 100
      const thumb = page.getByRole('slider', { name: 'Point' })
      const form = page.getByTestId('large-form')
      const expectPoint = async (value: number) => {
        await expect(thumb).toHaveAttribute('aria-valuenow', String(value))
        await expect(page.getByTestId('value-large')).toHaveText(String(value))
        await expect
          .poll(() =>
            form.evaluate((element) =>
              element instanceof HTMLFormElement
                ? new FormData(element).get('point')
                : null,
            ),
          )
          .toBe(String(value))
        await expect(thumb).toBeFocused()
      }

      await thumb.focus()
      await expectPoint(min)
      const steps = [
        ['ArrowLeft', min],
        ['ArrowRight', min + 1],
        ['ArrowRight', min + 2],
        ['ArrowLeft', min + 1],
        ['End', max],
        ['ArrowRight', max],
        ['ArrowLeft', max - 1],
      ] as const
      for (const [key, value] of steps) {
        await page.keyboard.press(key)
        await expectPoint(value)
      }
      await expect(page.getByTestId('updates-large')).toHaveText(
        JSON.stringify([min + 1, min + 2, min + 1, max, max - 1]),
      )
    } finally {
      await playground.close()
    }
  })
})
