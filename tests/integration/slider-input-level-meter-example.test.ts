import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import InputLevelMeter from '../../examples/slider/input-level-meter.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

/*
 * slider/input-level-meter: the app-supplied test signal emits a sample every
 * 50 ms with at most ±6 of seeded fluctuation, and the status uses a 30/15
 * hysteresis band. Each test drives the slider (the signal source) and fake
 * timers, so every reading is reproducible.
 */

type Wrapper = ReturnType<typeof mount<typeof InputLevelMeter>>

const SAMPLE_MS = 50

let reducedMotion = false
let motionListeners: Set<() => void>

function installMatchMedia(): void {
  motionListeners = new Set()
  vi.stubGlobal(
    'matchMedia',
    vi.fn((media: string) => ({
      media,
      get matches() {
        return reducedMotion
      },
      addEventListener: (_type: string, listener: () => void) => {
        motionListeners.add(listener)
      },
      removeEventListener: (_type: string, listener: () => void) => {
        motionListeners.delete(listener)
      },
    })),
  )
}

function setVisibility(state: 'hidden' | 'visible'): void {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  })
  document.dispatchEvent(new Event('visibilitychange'))
}

function mountExample(): Wrapper {
  return mount(InputLevelMeter, { attachTo: document.body })
}

/** Moves the test-signal slider with its keyboard contract: Home, then ArrowRight. */
async function setSource(wrapper: Wrapper, level: number): Promise<void> {
  const thumb = wrapper.get('[role="slider"]')
  await thumb.trigger('keydown', { key: 'Home' })
  for (let step = 0; step < level; step += 1) {
    await thumb.trigger('keydown', { key: 'ArrowRight' })
  }
  expect(thumb.attributes('aria-valuenow')).toBe(String(level))
}

async function advance(ms: number): Promise<void> {
  vi.advanceTimersByTime(ms)
  await nextTick()
}

/** One sample period plus the frame that paints it. */
async function nextReading(): Promise<void> {
  await advance(SAMPLE_MS + 20)
}

/** Sample timers the example holds right now. */
function trackSampleTimers(): () => number {
  const active = new Set<unknown>()
  const setTimer = globalThis.setInterval
  const clearTimer = globalThis.clearInterval
  vi.spyOn(globalThis, 'setInterval').mockImplementation(
    (handler: () => void, delay?: number) => {
      const id = setTimer(handler, delay)
      if (delay === SAMPLE_MS) active.add(id)
      return id
    },
  )
  vi.spyOn(globalThis, 'clearInterval').mockImplementation(
    (id?: Parameters<typeof clearInterval>[0]) => {
      active.delete(id)
      clearTimer(id)
    },
  )
  return () => active.size
}

function meter(wrapper: Wrapper) {
  return wrapper.get('[role="meter"]')
}

function level(wrapper: Wrapper): number {
  return Number(meter(wrapper).attributes('aria-valuenow'))
}

function status(wrapper: Wrapper): string {
  return wrapper.get('[role="status"]').text()
}

function toggle(wrapper: Wrapper) {
  return wrapper.get('button')
}

/** Collects the status after each sample period. */
async function statusesOver(wrapper: Wrapper, ms: number): Promise<string[]> {
  const seen: string[] = []
  for (let elapsed = 0; elapsed < ms; elapsed += SAMPLE_MS) {
    await advance(SAMPLE_MS)
    seen.push(status(wrapper))
  }
  return seen
}

beforeEach(() => {
  reducedMotion = false
  installMatchMedia()
  vi.useFakeTimers({
    toFake: [
      'setInterval',
      'clearInterval',
      'requestAnimationFrame',
      'cancelAnimationFrame',
    ],
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(document, 'visibilityState')
  document.body.innerHTML = ''
})

describe('slider/input-level-meter example', () => {
  it('server renders and hydrates the slider default as a stable first reading', async () => {
    await expectSsrHydration(InputLevelMeter, {
      assertServerHtml(html) {
        expect(html).toContain('role="meter"')
        expect(html).toContain('aria-valuenow="64"')
        expect(html).toContain('aria-valuetext="64%, signal detected"')
        expect(html).toMatch(/role="status"[^>]*>\s*Signal detected\s*</)
        expect(html).toMatch(/>\s*Pause\s*</)
      },
    })
  })

  it('names the meter and keeps the status through fluctuation inside each state', async () => {
    const wrapper = mountExample()
    const bar = meter(wrapper)
    expect(bar.attributes('aria-labelledby')).toBe('level-check-meter-label')
    expect(wrapper.get('#level-check-meter-label').text()).toBe('Input level')
    expect(bar.attributes('aria-describedby')).toBe('level-check-status')

    const signalLevels = new Set<number>()
    for (let index = 0; index < 20; index += 1) {
      await advance(SAMPLE_MS)
      signalLevels.add(level(wrapper))
      expect(status(wrapper)).toBe('Signal detected')
    }
    // Standard motion follows the samples, within the ±6 fluctuation.
    expect(signalLevels.size).toBeGreaterThan(1)
    for (const value of signalLevels) {
      expect(value).toBeGreaterThanOrEqual(58)
      expect(value).toBeLessThanOrEqual(70)
    }

    // 22 ± 6 never drops below 15, so a detected signal stays detected.
    await setSource(wrapper, 22)
    expect(new Set(await statusesOver(wrapper, 1000))).toEqual(
      new Set(['Signal detected']),
    )

    await setSource(wrapper, 0)
    await nextReading()
    expect(status(wrapper)).toBe('Quiet')
    expect(meter(wrapper).attributes('aria-valuetext')).toMatch(/, quiet$/)

    // 22 ± 6 never reaches 30, so a quiet input stays quiet.
    await setSource(wrapper, 22)
    expect(new Set(await statusesOver(wrapper, 1000))).toEqual(
      new Set(['Quiet']),
    )

    await setSource(wrapper, 40)
    await nextReading()
    expect(status(wrapper)).toBe('Signal detected')
    wrapper.unmount()
  })

  it('keeps the bar still under reduced motion and still updates the status', async () => {
    reducedMotion = true
    const wrapper = mountExample()

    await advance(1000)
    expect(level(wrapper)).toBe(64)
    expect(status(wrapper)).toBe('Signal detected')

    await setSource(wrapper, 0)
    await nextReading()
    expect(status(wrapper)).toBe('Quiet')
    const quietLevel = level(wrapper)
    expect(quietLevel).toBeLessThanOrEqual(6)
    await advance(1000)
    expect(level(wrapper)).toBe(quietLevel)

    await setSource(wrapper, 80)
    await nextReading()
    expect(status(wrapper)).toBe('Signal detected')
    const signalLevel = level(wrapper)
    await advance(1000)
    expect(level(wrapper)).toBe(signalLevel)

    await setSource(wrapper, 0)
    await nextReading()
    expect(status(wrapper)).toBe('Quiet')
    wrapper.unmount()
  })

  it('follows a reduced-motion change made while mounted', async () => {
    const wrapper = mountExample()
    reducedMotion = true
    for (const listener of motionListeners) listener()

    await advance(SAMPLE_MS)
    const held = level(wrapper)
    await advance(1000)
    expect(level(wrapper)).toBe(held)
    wrapper.unmount()
  })

  it('holds the paused reading and resumes at the current input', async () => {
    const wrapper = mountExample()
    await advance(200)
    expect(status(wrapper)).toBe('Signal detected')

    await toggle(wrapper).trigger('click')
    expect(toggle(wrapper).text()).toBe('Resume')
    const held = level(wrapper)
    expect(status(wrapper)).toBe('Paused: Signal detected')
    expect(meter(wrapper).attributes('aria-valuetext')).toBe(
      `${String(held)}%, signal detected, paused`,
    )
    expect(meter(wrapper).attributes('data-paused')).toBe('')

    await setSource(wrapper, 0)
    await advance(1000)
    expect(level(wrapper)).toBe(held)
    expect(status(wrapper)).toBe('Paused: Signal detected')

    await toggle(wrapper).trigger('click')
    expect(toggle(wrapper).text()).toBe('Pause')
    // No timer advance: Resume paints the current input synchronously.
    expect(status(wrapper)).toBe('Quiet')
    expect(level(wrapper)).toBeLessThanOrEqual(6)
    expect(meter(wrapper).attributes('data-paused')).toBeUndefined()
    wrapper.unmount()
  })

  it('suspends sampling in a hidden tab and keeps a user pause across it', async () => {
    const sampleTimers = trackSampleTimers()
    const wrapper = mountExample()
    expect(sampleTimers()).toBe(1)

    setVisibility('hidden')
    expect(sampleTimers()).toBe(0)
    await advance(SAMPLE_MS)
    const hiddenLevel = level(wrapper)
    await advance(1000)
    expect(level(wrapper)).toBe(hiddenLevel)

    setVisibility('visible')
    expect(sampleTimers()).toBe(1)

    await toggle(wrapper).trigger('click')
    setVisibility('hidden')
    await setSource(wrapper, 0)
    setVisibility('visible')
    await advance(500)
    expect(toggle(wrapper).text()).toBe('Resume')
    expect(status(wrapper)).toBe('Paused: Signal detected')

    await toggle(wrapper).trigger('click')
    expect(status(wrapper)).toBe('Quiet')
    wrapper.unmount()
  })

  it('suspends sampling offscreen and releases every subscription on unmount', () => {
    const observers: {
      callback: IntersectionObserverCallback
      disconnected: boolean
    }[] = []
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        record: (typeof observers)[number]
        constructor(callback: IntersectionObserverCallback) {
          this.record = { callback, disconnected: false }
          observers.push(this.record)
        }
        observe(): void {
          // Intersections are reported by hand through `report`.
        }
        disconnect(): void {
          this.record.disconnected = true
        }
      },
    )
    const report = (isIntersecting: boolean) => {
      const [observer] = observers
      if (!observer) throw new Error('No IntersectionObserver')
      observer.callback(
        [{ isIntersecting } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      )
    }
    const addListener = vi.spyOn(document, 'addEventListener')
    const removeListener = vi.spyOn(document, 'removeEventListener')

    const sampleTimers = trackSampleTimers()
    const wrapper = mountExample()
    // Sampling waits for the first intersection report.
    expect(sampleTimers()).toBe(0)
    report(true)
    expect(sampleTimers()).toBe(1)
    report(false)
    expect(sampleTimers()).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
    report(true)
    // The resubscribe sample queued a paint: unmount must cancel it along
    // with the sample timer.
    expect(vi.getTimerCount()).toBe(2)

    wrapper.unmount()
    expect(sampleTimers()).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
    expect(observers[0]?.disconnected).toBe(true)
    expect(motionListeners.size).toBe(0)
    const visibilityAdds = addListener.mock.calls.filter(
      ([type]) => type === 'visibilitychange',
    )
    const visibilityRemoves = removeListener.mock.calls.filter(
      ([type]) => type === 'visibilitychange',
    )
    expect(visibilityAdds).toHaveLength(1)
    expect(visibilityRemoves).toEqual(visibilityAdds)
  })
})
