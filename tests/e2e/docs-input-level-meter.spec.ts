import type { Locator, Page } from '@playwright/test'

import { docsTest as test, expect } from '../support/docs'
import { exampleUrl } from '../support/examples'

/*
 * slider/input-level-meter in the playground and on the Motion guide. The
 * example samples an app-supplied test signal every 50 ms and paints at most
 * once per frame. A probe installed before the page scripts records the
 * example's sample timers, intersection observers, and visibility and
 * reduced-motion listeners, so suspension and cleanup are asserted directly
 * instead of inferred from a frozen value.
 */

const EXAMPLE_ID = 'slider/input-level-meter'
const SAMPLE_MS = 50

interface ProbeCounts {
  sampleTimers: number
  samples: number
  frames: number
  meterObservers: number
  visibilityListeners: number
  motionListeners: number
}

declare global {
  interface Window {
    __levelProbe?: {
      counts: () => ProbeCounts
      reset: () => void
    }
  }
}

/** Runs in the page before any app script. */
function installProbe(sampleMs: number): void {
  const sampleTimers = new Set<unknown>()
  const observers = new Set<IntersectionObserver>()
  const visibilityListeners = new Set<unknown>()
  const motionListeners = new Set<unknown>()
  let samples = 0
  let frames = 0

  const setTimer = window.setInterval.bind(window)
  const clearTimer = window.clearInterval.bind(window)
  window.setInterval = ((
    handler: TimerHandler,
    delay?: number,
    ...rest: unknown[]
  ) => {
    if (delay !== sampleMs || typeof handler !== 'function') {
      return setTimer(handler, delay, ...rest)
    }
    const id = setTimer(
      (...args: unknown[]) => {
        samples += 1
        ;(handler as (...values: unknown[]) => void)(...args)
      },
      delay,
      ...rest,
    )
    sampleTimers.add(id)
    return id
  }) as typeof window.setInterval
  window.clearInterval = ((id?: number) => {
    sampleTimers.delete(id)
    clearTimer(id)
  }) as typeof window.clearInterval

  const requestFrame = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (callback) => {
    frames += 1
    return requestFrame(callback)
  }

  const NativeObserver = window.IntersectionObserver
  window.IntersectionObserver = class extends NativeObserver {
    override observe(target: Element): void {
      if (target.closest('.level-check')) observers.add(this)
      super.observe(target)
    }
    override disconnect(): void {
      observers.delete(this)
      super.disconnect()
    }
  }

  const addDocumentListener = document.addEventListener.bind(document)
  const removeDocumentListener = document.removeEventListener.bind(document)
  document.addEventListener = ((
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ) => {
    if (type === 'visibilitychange') visibilityListeners.add(listener)
    addDocumentListener(type, listener, options)
  }) as typeof document.addEventListener
  document.removeEventListener = ((
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ) => {
    if (type === 'visibilitychange') visibilityListeners.delete(listener)
    removeDocumentListener(type, listener, options)
  }) as typeof document.removeEventListener

  const matchMedia = window.matchMedia.bind(window)
  window.matchMedia = (media: string) => {
    const query = matchMedia(media)
    if (!media.includes('prefers-reduced-motion')) return query
    const add = query.addEventListener.bind(query)
    const remove = query.removeEventListener.bind(query)
    query.addEventListener = ((
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions,
    ) => {
      if (type === 'change') motionListeners.add(listener)
      add(type, listener, options)
    }) as typeof query.addEventListener
    query.removeEventListener = ((
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | EventListenerOptions,
    ) => {
      if (type === 'change') motionListeners.delete(listener)
      remove(type, listener, options)
    }) as typeof query.removeEventListener
    return query
  }

  window.__levelProbe = {
    counts: () => ({
      sampleTimers: sampleTimers.size,
      samples,
      frames,
      meterObservers: observers.size,
      visibilityListeners: visibilityListeners.size,
      motionListeners: motionListeners.size,
    }),
    reset: () => {
      samples = 0
      frames = 0
    },
  }
}

async function probe(page: Page): Promise<ProbeCounts> {
  return page.evaluate(() => {
    const current = window.__levelProbe
    if (!current) throw new Error('level probe missing')
    return current.counts()
  })
}

async function setVisibility(
  page: Page,
  state: 'hidden' | 'visible',
): Promise<void> {
  await page.evaluate((value) => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => value,
    })
    document.dispatchEvent(new Event('visibilitychange'))
  }, state)
}

interface MeterParts {
  root: Locator
  meter: Locator
  status: Locator
  slider: Locator
  toggle: Locator
  fill: Locator
}

function parts(root: Locator): MeterParts {
  return {
    root,
    meter: root.getByRole('meter', { name: 'Input level' }),
    status: root.getByRole('status'),
    slider: root.getByRole('slider', { name: 'Test signal level' }),
    toggle: root.locator('.level-check__toggle'),
    fill: root.locator('.level-check__fill'),
  }
}

async function openPlayground(
  page: Page,
  playgroundUrl: string,
): Promise<MeterParts> {
  await page.addInitScript(installProbe, SAMPLE_MS)
  await page.goto(exampleUrl(playgroundUrl, EXAMPLE_ID))
  const root = page.locator('.level-check')
  await expect(root).toBeVisible()
  const meter = parts(root)
  // Sampling starts after the first intersection report.
  await expect.poll(async () => (await probe(page)).sampleTimers).toBe(1)
  return meter
}

async function meterValue(meter: Locator): Promise<number> {
  return Number(await meter.getAttribute('aria-valuenow'))
}

/** Reads the meter value and status once per sample period. */
async function watch(
  page: Page,
  { meter, status }: MeterParts,
  ms: number,
): Promise<{ values: number[]; statuses: string[] }> {
  const values: number[] = []
  const statuses: string[] = []
  for (let elapsed = 0; elapsed < ms; elapsed += SAMPLE_MS * 2) {
    await page.waitForTimeout(SAMPLE_MS * 2)
    values.push(await meterValue(meter))
    statuses.push((await status.textContent())?.trim() ?? '')
  }
  return { values, statuses }
}

/** Tabs from the element before the example into the slider. */
async function tabIntoSlider(page: Page, { slider }: MeterParts) {
  for (let presses = 0; presses < 20; presses += 1) {
    if (await slider.evaluate((node) => node === document.activeElement)) break
    await page.keyboard.press('Tab')
  }
  await expect(slider).toBeFocused()
}

/*
 * Pause while a signal is present, make the input quiet, then Resume. Every
 * step uses the keyboard and checks real focus.
 */
async function pauseAndResumeByKeyboard(
  page: Page,
  view: MeterParts,
): Promise<void> {
  const { meter, slider, status, toggle } = view
  await expect(status).toHaveText('Signal detected')
  await expect(slider).toBeFocused()

  await page.keyboard.press('Tab')
  await expect(toggle).toBeFocused()
  await expect(toggle).toHaveAccessibleName('Pause')
  await page.keyboard.press('Enter')
  await expect(toggle).toBeFocused()
  await expect(toggle).toHaveAccessibleName('Resume')
  await expect(status).toHaveText('Paused: Signal detected')
  await expect(meter).toHaveAttribute(
    'aria-valuetext',
    /signal detected, paused$/,
  )
  const held = await meterValue(meter)
  // The fill finishes its short transition and then rests on the held value.
  const heldScale = `matrix(${String(held / 100)}, 0, 0, 1, 0, 0)`
  await expect
    .poll(() => view.fill.evaluate((node) => getComputedStyle(node).transform))
    .toBe(heldScale)

  await page.keyboard.press('Shift+Tab')
  await expect(slider).toBeFocused()
  await page.keyboard.press('Home')
  await expect(slider).toHaveAttribute('aria-valuenow', '0')

  // Several sample periods: the held reading must not move.
  const { values, statuses } = await watch(page, view, 600)
  expect(new Set(values)).toEqual(new Set([held]))
  expect(new Set(statuses)).toEqual(new Set(['Paused: Signal detected']))
  expect(
    await view.fill.evaluate((node) => getComputedStyle(node).transform),
  ).toBe(heldScale)

  await page.keyboard.press('Tab')
  await expect(toggle).toBeFocused()
  await page.keyboard.press('Space')
  await expect(toggle).toBeFocused()
  await expect(toggle).toHaveAccessibleName('Pause')
  // Resume paints the current input without waiting for a sample.
  await expect(status).toHaveText('Quiet', { timeout: 200 })
  expect(await meterValue(meter)).toBeLessThanOrEqual(6)
  await expect(meter).not.toHaveAttribute('data-paused')
}

test.describe('slider/input-level-meter', () => {
  test('standard motion follows the signal with a stable status and pauses by keyboard', async ({
    page,
    playgroundUrl,
  }) => {
    const view = await openPlayground(page, playgroundUrl)
    const { meter, status, fill } = view

    await expect(meter).toHaveAttribute('aria-valuemin', '0')
    await expect(meter).toHaveAttribute('aria-valuemax', '100')
    await expect(status).toHaveText('Signal detected')
    await expect(meter).toHaveAttribute('aria-valuetext', /signal detected$/)
    // Shared motion tokens: fast duration (120ms) and standard easing.
    await expect(fill).toHaveCSS('transition-duration', '0.12s')
    await expect(fill).toHaveCSS(
      'transition-timing-function',
      /cubic-bezier\(0?\.2, 0, 0, 1\)/,
    )

    const { values, statuses } = await watch(page, view, 1000)
    expect(new Set(values).size).toBeGreaterThan(1)
    for (const value of values) {
      expect(value).toBeGreaterThanOrEqual(58)
      expect(value).toBeLessThanOrEqual(70)
    }
    expect(new Set(statuses)).toEqual(new Set(['Signal detected']))

    await page.getByRole('link', { name: 'All examples' }).focus()
    await tabIntoSlider(page, view)
    await pauseAndResumeByKeyboard(page, view)
  })

  test('reduced motion keeps the bar still while the status changes', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const view = await openPlayground(page, playgroundUrl)
    const { meter, slider, status, fill } = view

    await expect(fill).toHaveCSS('transition-duration', '0s')
    const still = await watch(page, view, 800)
    expect(new Set(still.values)).toEqual(new Set([64]))

    await page.getByRole('link', { name: 'All examples' }).focus()
    await tabIntoSlider(page, view)

    // quiet -> signal detected -> quiet, each held still once reached.
    for (const [key, expected] of [
      ['Home', 'Quiet'],
      ['End', 'Signal detected'],
      ['Home', 'Quiet'],
    ] as const) {
      await page.keyboard.press(key)
      await expect(status).toHaveText(expected)
      const reached = await meterValue(meter)
      const held = await watch(page, view, 600)
      expect(new Set(held.values)).toEqual(new Set([reached]))
      expect(new Set(held.statuses)).toEqual(new Set([expected]))
    }

    await page.keyboard.press('End')
    await expect(slider).toHaveAttribute('aria-valuenow', '100')
    await expect(status).toHaveText('Signal detected')
    await pauseAndResumeByKeyboard(page, view)
  })

  test('respects subtree motion intensity', async ({ page, playgroundUrl }) => {
    const view = await openPlayground(page, playgroundUrl)
    const { root, fill, status } = view

    await root.evaluate((node) => {
      ;(node as HTMLElement).style.setProperty(
        '--ghost-motion-intensity',
        '0.5',
      )
    })
    await expect(fill).toHaveCSS('transition-duration', '0.06s')
    const halved = await watch(page, view, 600)
    expect(new Set(halved.values).size).toBeGreaterThan(1)

    // Intensity 0 freezes interpolation, and the bar holds still between
    // status changes, as under reduced motion.
    await root.evaluate((node) => {
      ;(node as HTMLElement).style.setProperty('--ghost-motion-intensity', '0')
    })
    await expect(fill).toHaveCSS('transition-duration', '0s')
    await page.waitForTimeout(SAMPLE_MS * 3)
    const frozen = await watch(page, view, 800)
    expect(new Set(frozen.values).size).toBe(1)

    await page.getByRole('link', { name: 'All examples' }).focus()
    await tabIntoSlider(page, view)
    await page.keyboard.press('Home')
    await expect(status).toHaveText('Quiet')
  })

  test('suspends in a hidden tab and keeps an explicit pause across it', async ({
    page,
    playgroundUrl,
  }) => {
    const view = await openPlayground(page, playgroundUrl)
    const { meter, status, toggle } = view

    await setVisibility(page, 'hidden')
    expect((await probe(page)).sampleTimers).toBe(0)
    await page.waitForTimeout(SAMPLE_MS * 2)
    const hiddenValue = await meterValue(meter)
    await page.evaluate(() => {
      window.__levelProbe?.reset()
    })
    const hidden = await watch(page, view, 500)
    expect(new Set(hidden.values)).toEqual(new Set([hiddenValue]))
    expect((await probe(page)).samples).toBe(0)

    await setVisibility(page, 'visible')
    expect((await probe(page)).sampleTimers).toBe(1)
    await expect
      .poll(async () => new Set((await watch(page, view, 500)).values).size)
      .toBeGreaterThan(1)

    await toggle.focus()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Paused: Signal detected')
    await setVisibility(page, 'hidden')
    await setVisibility(page, 'visible')
    await page.waitForTimeout(SAMPLE_MS * 4)
    await expect(toggle).toHaveAccessibleName('Resume')
    await expect(status).toHaveText('Paused: Signal detected')
    await expect(meter).toHaveAttribute('data-paused', '')
  })

  test('sample rate is 20 per second with at most one paint per sample', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    await openPlayground(page, playgroundUrl)
    await page.clock.pauseAt(new Date(Date.now() + 60_000))
    await page.evaluate(() => {
      window.__levelProbe?.reset()
    })

    await page.clock.runFor(1000)
    const counts = await probe(page)
    expect(counts.samples).toBe(20)
    expect(counts.frames).toBeGreaterThan(0)
    expect(counts.frames).toBeLessThanOrEqual(counts.samples)
  })

  test('frame time stays within one display frame while the meter updates', async ({
    page,
    playgroundUrl,
  }) => {
    const view = await openPlayground(page, playgroundUrl)
    const intervals = await page.evaluate(
      () =>
        new Promise<number[]>((resolve) => {
          const deltas: number[] = []
          let last: number | undefined
          const step = (time: number) => {
            if (last !== undefined) deltas.push(time - last)
            last = time
            if (deltas.length < 90) requestAnimationFrame(step)
            else resolve(deltas)
          }
          requestAnimationFrame(step)
        }),
    )
    const sorted = [...intervals].sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)] ?? Infinity
    expect(median).toBeLessThan(20)
    // The meter kept updating during the measurement.
    expect(new Set((await watch(page, view, 400)).values).size).toBeGreaterThan(
      1,
    )
  })

  test('releases timers, frames, observers and listeners on unmount', async ({
    page,
    playgroundUrl,
  }) => {
    await openPlayground(page, playgroundUrl)
    const mounted = await probe(page)
    expect(mounted.meterObservers).toBe(1)
    expect(mounted.visibilityListeners).toBeGreaterThanOrEqual(1)
    expect(mounted.motionListeners).toBeGreaterThanOrEqual(1)

    await page.evaluate(() => {
      const host = document.querySelector<
        HTMLElement & { __vue_app__?: { unmount: () => void } }
      >('#app')
      host?.__vue_app__?.unmount()
    })
    await expect(page.locator('.level-check')).toHaveCount(0)

    const released = await probe(page)
    expect(released.sampleTimers).toBe(0)
    expect(released.meterObservers).toBe(0)
    expect(released.visibilityListeners).toBe(mounted.visibilityListeners - 1)
    expect(released.motionListeners).toBe(mounted.motionListeners - 1)

    // No sample or paint is scheduled once the example is gone.
    await page.evaluate(() => {
      window.__levelProbe?.reset()
    })
    await page.waitForTimeout(SAMPLE_MS * 6)
    const after = await probe(page)
    expect(after.samples).toBe(0)
    expect(after.frames).toBe(0)
  })

  test('the Motion guide runs it with keyboard focus, offscreen suspension and cleanup', async ({
    page,
    docsUrl,
  }) => {
    test.setTimeout(60_000)
    await page.addInitScript(installProbe, SAMPLE_MS)
    await page.goto(`${docsUrl}/themes/tokens.html`)

    // Client-side navigation so the guide mounts, and later unmounts, the
    // example inside one document.
    await page
      .locator('.VPSidebar')
      .getByRole('link', { name: 'Motion', exact: true })
      .click()
    await expect(page).toHaveURL(/\/themes\/motion(?:\.html)?$/)

    const frame = page.locator(`[data-example-id="${EXAMPLE_ID}"]`)
    await expect(frame).toContainText('Input level meter')
    const root = frame.locator('.level-check')
    await root.scrollIntoViewIfNeeded()
    const view = parts(root)
    await expect(view.meter).toBeVisible()
    await expect(view.status).toHaveText('Signal detected')
    await expect.poll(async () => (await probe(page)).sampleTimers).toBe(1)

    // Offscreen: sampling stops; back on screen it resumes.
    await page.evaluate(() => {
      window.scrollTo(0, 0)
    })
    await expect.poll(async () => (await probe(page)).sampleTimers).toBe(0)
    await root.scrollIntoViewIfNeeded()
    await expect.poll(async () => (await probe(page)).sampleTimers).toBe(1)

    await view.slider.focus()
    await pauseAndResumeByKeyboard(page, view)
  })

  test('the Motion guide releases the example on client-side navigation', async ({
    page,
    docsUrl,
  }) => {
    await page.addInitScript(installProbe, SAMPLE_MS)
    await page.goto(`${docsUrl}/themes/tokens.html`)
    const before = await probe(page)

    await page
      .locator('.VPSidebar')
      .getByRole('link', { name: 'Motion', exact: true })
      .click()
    const root = page.locator(`[data-example-id="${EXAMPLE_ID}"] .level-check`)
    await root.scrollIntoViewIfNeeded()
    await expect.poll(async () => (await probe(page)).sampleTimers).toBe(1)
    expect((await probe(page)).meterObservers).toBe(1)

    await page
      .locator('.VPSidebar')
      .getByRole('link', { name: 'Tokens', exact: true })
      .click()
    await expect(root).toHaveCount(0)

    const after = await probe(page)
    expect(after.sampleTimers).toBe(0)
    expect(after.meterObservers).toBe(0)
    expect(after.visibilityListeners).toBe(before.visibilityListeners)
    expect(after.motionListeners).toBe(before.motionListeners)
  })
})
