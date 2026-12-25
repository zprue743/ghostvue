import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Themed Switch and Checkbox motion. Each check pauses the running transitions
 * and steps their clock, or reads transition events, so nothing depends on
 * sleeps or frame timing.
 */

/** Names every transition that starts, with its pseudo-element. */
async function recordMotion(page: Page): Promise<void> {
  await page.evaluate(() => {
    const log: string[] = []
    Object.assign(window, { ghostMotionLog: log })
    document.addEventListener('transitionrun', (event) => {
      log.push(event.propertyName + event.pseudoElement)
    })
  })
}

/** Returns the motion since the last call, after two frames have rendered. */
async function takeMotion(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    for (let frame = 0; frame < 2; frame += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    const log: unknown = Reflect.get(window, 'ghostMotionLog')
    if (!Array.isArray(log)) throw new Error('Motion is not being recorded')
    return log.splice(0).map(String)
  })
}

/** Slows motion so far that it can't finish while the test looks at it. */
async function stretchMotion(target: Locator): Promise<void> {
  await target.evaluate((element: HTMLElement) => {
    element.style.setProperty('--ghost-motion-intensity', '10000')
  })
}

function runningMotion(target: Locator): Promise<number> {
  return target.evaluate(
    (element) => element.getAnimations({ subtree: true }).length,
  )
}

interface Sample {
  /** Gap from the thumb to each end of the track, in pixels. */
  left: number
  right: number
  /** Boxes of everything around the thumb, which must never move. */
  surroundings: string
}

/** Steps the paused travel from start to end and measures each position. */
async function sampleTravel(target: Locator): Promise<Sample[]> {
  return target.evaluate((element) => {
    const track = element.querySelector('[data-part="track"]')
    const thumb = element.querySelector('[data-part="thumb"]')
    if (!track || !thumb) throw new Error('The switch has no track or thumb')
    const travel = thumb.getAnimations()[0]
    const duration = travel?.effect?.getComputedTiming().duration
    if (!travel || typeof duration !== 'number') {
      throw new Error('The thumb is not moving')
    }
    travel.pause()
    const box = (node: Element) => {
      const { x, y, width, height } = node.getBoundingClientRect()
      return [x, y, width, height]
    }
    const samples = []
    for (let step = 0; step <= 50; step += 1) {
      // Stop just short of the end, where the transition would be gone.
      travel.currentTime = duration * Math.min(step / 50, 0.9999)
      const outer = track.getBoundingClientRect()
      const inner = thumb.getBoundingClientRect()
      samples.push({
        left: inner.left - outer.left,
        right: outer.right - inner.right,
        surroundings: JSON.stringify([
          box(element),
          box(track),
          ...[...(element.parentElement?.children ?? [])].map(box),
        ]),
      })
    }
    return samples
  })
}

/** Which end of the track the thumb rests at, once nothing moves. */
async function restingEnd(target: Locator): Promise<string> {
  await expect.poll(() => runningMotion(target)).toBe(0)
  return target.evaluate((element) => {
    const track = element.querySelector('[data-part="track"]')
    const thumb = element.querySelector('[data-part="thumb"]')
    if (!track || !thumb) throw new Error('The switch has no track or thumb')
    const outer = track.getBoundingClientRect()
    const inner = thumb.getBoundingClientRect()
    const left = inner.left - outer.left
    const right = outer.right - inner.right
    if (Math.abs(Math.min(left, right) - 2) > 0.5) return 'neither'
    return left < right ? 'left' : 'right'
  })
}

test.describe('Themed switch motion', () => {
  for (const { host, island, offEnd } of [
    { host: 'ltr', island: null, offEnd: 'left' },
    { host: 'rtl', island: null, offEnd: 'right' },
    { host: 'rtl', island: 'ltr', offEnd: 'left' },
  ] as const) {
    const where = island ? `${island} inside ${host}` : host
    test(`the thumb springs across the track without moving its surroundings in ${where} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'switch/themed',
      )
      await page.evaluate((dir) => {
        document.documentElement.dir = dir
      }, host)
      if (island) {
        await preview.evaluate((element, dir) => {
          element.setAttribute('dir', dir)
        }, island)
      }
      const target = preview.getByRole('switch', { name: 'Dark mode' })
      await expect.poll(() => runningMotion(target)).toBe(0)

      await stretchMotion(target)
      await recordMotion(page)
      await target.click()
      await expect(target).toBeChecked()
      const motion = await takeMotion(page)
      expect(motion).toContain('translate')
      expect(
        motion.filter((name) => /left|right|inset|size/.test(name)),
      ).toEqual([])

      const samples = await sampleTravel(target)
      const offGap = (sample: Sample) =>
        offEnd === 'left' ? sample.left : sample.right
      const onGap = (sample: Sample) =>
        offEnd === 'left' ? sample.right : sample.left
      const first = samples[0]
      const last = samples.at(-1)
      if (!first || !last) throw new Error('No travel was measured')
      // It starts at the off end and lands, mirrored, at the on end.
      expect(offGap(first)).toBeCloseTo(2, 0)
      expect(onGap(last)).toBeCloseTo(offGap(first), 1)
      // The spring passes its stop, but the thumb stays inside the track.
      expect(Math.min(...samples.map(onGap))).toBeLessThan(onGap(last))
      expect(
        Math.min(...samples.map(({ left, right }) => Math.min(left, right))),
      ).toBeGreaterThan(0)
      expect(new Set(samples.map((sample) => sample.surroundings)).size).toBe(1)

      // Turning it off again halfway brings the thumb home.
      await target.press('Space')
      await expect(target).not.toBeChecked()
      await target.evaluate((element: HTMLElement) => {
        element.style.removeProperty('--ghost-motion-intensity')
        for (const animation of element.getAnimations({ subtree: true })) {
          animation.finish()
        }
      })
      await expect.poll(() => runningMotion(target)).toBe(0)
      await expect(target).toBeFocused()
      const gap = await target.evaluate((element, end) => {
        const track = element.querySelector('[data-part="track"]')
        const thumb = element.querySelector('[data-part="thumb"]')
        if (!track || !thumb) throw new Error('The switch has no thumb')
        const outer = track.getBoundingClientRect()
        const inner = thumb.getBoundingClientRect()
        return end === 'left'
          ? inner.left - outer.left
          : outer.right - inner.right
      }, offEnd)
      expect(gap).toBeCloseTo(offGap(first), 1)
    })
  }

  test('dir="auto" follows the text, whatever the page language is @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'switch/themed',
    )
    const target = preview.getByRole('switch', { name: 'Dark mode' })
    // The page stays English and left-to-right; only the text decides.
    for (const [mark, offEnd, onEnd] of [
      ['\u05d0', 'right', 'left'],
      ['a', 'left', 'right'],
    ] as const) {
      await preview.evaluate((element, text) => {
        element.setAttribute('dir', 'auto')
        element.prepend(text)
      }, mark)
      await expect(target).not.toBeChecked()
      expect(await restingEnd(target)).toBe(offEnd)
      await target.click()
      await expect(target).toBeChecked()
      expect(await restingEnd(target)).toBe(onEnd)
      await target.click()
    }
  })

  test('forced colors keep both ends of the travel even', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'switch/themed',
    )
    const target = preview.getByRole('switch', { name: 'Dark mode' })
    const gaps = () =>
      target.evaluate((element) => {
        const track = element.querySelector('[data-part="track"]')
        const thumb = element.querySelector('[data-part="thumb"]')
        if (!track || !thumb) throw new Error('The switch has no thumb')
        const outer = track.getBoundingClientRect()
        const inner = thumb.getBoundingClientRect()
        return [inner.left - outer.left, outer.right - inner.right] as const
      })
    const [offGap] = await gaps()
    await target.click()
    await expect(target).toBeChecked()
    const [, onGap] = await gaps()
    expect(onGap).toBeCloseTo(offGap, 1)
  })

  test('reduced motion stops the track, its hover layer and the thumb', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'switch/themed',
    )
    const target = preview.getByRole('switch', { name: 'Dark mode' })
    await recordMotion(page)
    await target.hover()
    await target.click()
    await expect(target).toBeChecked()
    expect(await takeMotion(page)).toEqual([])

    // The same steps animate again without the preference.
    await page.mouse.move(0, 0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await takeMotion(page)
    await target.hover()
    await target.click()
    await expect(target).not.toBeChecked()
    const motion = await takeMotion(page)
    expect(motion).toContain('translate')
    expect(motion).toContain('background-color')
    expect(motion).toContain('opacity::after')
  })
})

/** Painted look of the checkbox box and its mark. */
function readBox(target: Locator) {
  return target.evaluate((element) => {
    const { backgroundSize, color, content, scale } = getComputedStyle(
      element,
      '::before',
    )
    return { backgroundSize, color, content, scale }
  })
}

test.describe('Themed checkbox motion', () => {
  for (const input of ['pointer', 'keyboard'] as const) {
    test(`the box springs back as the check lands from the ${input} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'checkbox/themed',
      )
      const target = preview.getByRole('checkbox', {
        name: 'Unchecked',
        exact: true,
      })
      const boxes = () =>
        preview.evaluate((element) =>
          JSON.stringify(
            [...element.querySelectorAll('label, input')].map((node) => {
              const { x, y, width, height } = node.getBoundingClientRect()
              return [x, y, width, height]
            }),
          ),
        )
      await target.focus()
      if (input === 'pointer') await target.hover()
      await expect.poll(() => runningMotion(target)).toBe(0)
      const resting = await boxes()

      await recordMotion(page)
      if (input === 'pointer') await page.mouse.down()
      else await page.keyboard.down('Space')
      await expect.poll(async () => (await readBox(target)).scale).toBe('0.8')
      expect(await boxes()).toBe(resting)

      await stretchMotion(target)
      await takeMotion(page)
      if (input === 'pointer') await page.mouse.up()
      else await page.keyboard.up('Space')
      await expect(target).toBeChecked()
      const motion = await takeMotion(page)
      expect(motion).toContain('scale::before')
      expect(motion).toContain('color::before')
      expect(await boxes()).toBe(resting)

      // Dropping the preference mid-spring settles the box and the mark.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect.poll(() => runningMotion(target)).toBe(0)
      const settled = await readBox(target)
      expect(settled.scale).toBe('1')
      expect(settled.content).toContain('✓')
      expect(settled.color).not.toMatch(/, 0\)$|\/ 0\)$/)
      await expect(target).toBeFocused()
    })
  }

  test('the check fades in with the box, and settles at once when the preference changes', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'checkbox/themed',
    )
    const target = preview.getByRole('checkbox', {
      name: 'Unchecked',
      exact: true,
    })
    const settledColor = (
      await readBox(
        preview.getByRole('checkbox', { name: 'Checked', exact: true }),
      )
    ).color
    const boxes = () =>
      preview.evaluate((element) =>
        JSON.stringify(
          [...element.querySelectorAll('label')].map((node) => {
            const { x, y, width, height } = node.getBoundingClientRect()
            return [x, y, width, height]
          }),
        ),
      )
    const resting = await boxes()
    await stretchMotion(target)
    await recordMotion(page)
    await target.press('Space')
    await expect(target).toBeChecked()
    const motion = await takeMotion(page)
    expect(motion).toContain('color::before')
    expect(motion).toContain('background-color::before')
    expect(await boxes()).toBe(resting)
    const fading = await readBox(target)
    expect(fading.content).toContain('✓')
    expect(fading.color).not.toBe(settledColor)

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(() => runningMotion(target)).toBe(0)
    expect((await readBox(target)).color).toBe(settledColor)
    await expect(target).toBeFocused()

    // Unchecking while the preference is on clears the mark at once.
    await target.press('Space')
    await expect(target).not.toBeChecked()
    expect((await readBox(target)).content).not.toContain('✓')
  })

  test('the mixed bar grows from the center of its box', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'checkbox/notification-preferences',
    )
    const digest = preview.getByRole('checkbox', { name: /Weekly digest/ })
    const all = preview.getByRole('checkbox', { name: /project activity/i })
    await digest.press('Space')
    await expect(all).toBeChecked()
    await expect.poll(() => runningMotion(all)).toBe(0)

    // One of three off again makes the parent mixed.
    await digest.press('Space')
    await expect(all).toHaveAttribute('data-state', 'indeterminate')
    await all.evaluate((element) => {
      for (const animation of element.getAnimations({ subtree: true })) {
        animation.pause()
        animation.currentTime = 0
      }
    })
    expect((await readBox(all)).backgroundSize).toMatch(/^0(px|%) /)
    await all.evaluate((element) => {
      for (const animation of element.getAnimations({ subtree: true })) {
        animation.finish()
      }
    })
    expect((await readBox(all)).backgroundSize).toMatch(/^50% /)
  })

  test('a checkbox that starts checked or mixed does not animate in', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.addInitScript(() => {
      const log: string[] = []
      Object.assign(window, { ghostMotionLog: log })
      document.addEventListener('transitionrun', (event) => {
        if (
          event.target instanceof Element &&
          event.target.matches('.ghost-checkbox')
        ) {
          log.push(event.propertyName + event.pseudoElement)
        }
      })
    })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'checkbox/themed',
    )
    await expect(
      preview.getByRole('checkbox', { name: 'Checked', exact: true }),
    ).toBeChecked()
    expect(await takeMotion(page)).toEqual([])
  })

  test('reduced motion stops the box and both marks', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'checkbox/themed',
    )
    const target = preview.getByRole('checkbox', {
      name: 'Unchecked',
      exact: true,
    })
    const mixed = preview.getByRole('checkbox', { name: 'Mixed', exact: true })
    await recordMotion(page)
    await target.hover()
    await page.mouse.down()
    expect((await readBox(target)).scale).toBe('1')
    await page.mouse.up()
    await expect(target).toBeChecked()
    await mixed.click()
    await expect(mixed).toBeChecked()
    expect(await takeMotion(page)).toEqual([])
  })
})
