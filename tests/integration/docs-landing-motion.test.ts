import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import {
  landingFadeRootMargin,
  resolveLandingRailProgress,
  resolveLandingMotionMode,
  useLandingMotion,
} from '../../apps/docs/.vitepress/theme/landing-motion'
import LandingHeroMark from '../../apps/docs/.vitepress/theme/LandingHeroMark.vue'

/*
 * The motion mode decides whether the hero logo's load sequence and the
 * section fades may play. These tests pin that decision and the fallback's
 * reading band; the animations themselves and the "the middle of the
 * viewport is never faded" guarantee are covered in
 * `tests/e2e/docs-landing.spec.ts`.
 *
 * jsdom has no `matchMedia`, so each test installs a reduced-motion query
 * whose preference it can flip mid-visit.
 */

interface FakeMotionQuery {
  matches: boolean
  listeners: Set<() => void>
  set: (matches: boolean) => void
}

function stubReducedMotion(initial: boolean): FakeMotionQuery {
  const query: FakeMotionQuery = {
    matches: initial,
    listeners: new Set(),
    set(matches) {
      query.matches = matches
      for (const listener of query.listeners) listener()
    },
  }
  vi.stubGlobal(
    'matchMedia',
    vi.fn((media: string) => ({
      media,
      get matches() {
        return media === '(prefers-reduced-motion: reduce)' && query.matches
      },
      addEventListener: (_type: string, listener: () => void) => {
        query.listeners.add(listener)
      },
      removeEventListener: (_type: string, listener: () => void) => {
        query.listeners.delete(listener)
      },
    })),
  )
  return query
}

/** The same wiring as `GhostLanding`: the composable drives the hero mark. */
const LandingHarness = defineComponent({
  setup() {
    const { motionMode } = useLandingMotion()
    return () =>
      h('div', { 'data-landing-motion': motionMode.value }, [
        h(LandingHeroMark, { motionMode: motionMode.value }),
      ])
  },
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('resolveLandingMotionMode', () => {
  it('allows the hero sequence when motion is not reduced', () => {
    expect(resolveLandingMotionMode(false)).toBe('hero')
  })

  it('keeps the page static under reduced motion', () => {
    expect(resolveLandingMotionMode(true)).toBe('static')
  })
})

describe('useLandingMotion', () => {
  it('starts the single hero sequence once the client has mounted', async () => {
    stubReducedMotion(false)
    const wrapper = mount(LandingHarness)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-landing-motion')).toBe('hero')
    // The hero logo is the only part of the page that plays.
    expect(wrapper.findAll('[data-landing-mark="playing"]')).toHaveLength(1)
    wrapper.unmount()
  })

  it('stays static under reduced motion, as before', async () => {
    stubReducedMotion(true)
    const wrapper = mount(LandingHarness)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-landing-motion')).toBe('static')
    expect(wrapper.find('[data-landing-mark]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('stops the sequence when reduced motion turns on mid-visit', async () => {
    const query = stubReducedMotion(false)
    const wrapper = mount(LandingHarness)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-landing-motion')).toBe('hero')
    query.set(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-landing-motion')).toBe('static')
    expect(wrapper.find('[data-landing-mark]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('stops listening for preference changes after unmount', () => {
    const query = stubReducedMotion(false)
    const wrapper = mount(LandingHarness)
    expect(query.listeners.size).toBe(1)
    wrapper.unmount()
    expect(query.listeners.size).toBe(0)
  })
})

describe('section fade fallback band', () => {
  it('trims 30% from each end of the area below the nav, in pixels', () => {
    // 900px window, 64px nav: 836px visible, 250px trimmed from each end.
    expect(landingFadeRootMargin(900, 64)).toBe('-314px 0px -250px 0px')
  })

  it('does not depend on the viewport width', () => {
    // Portrait phone: the band still comes from the height alone.
    expect(landingFadeRootMargin(844, 64)).toBe('-298px 0px -234px 0px')
  })

  it('never produces a positive margin on a window shorter than the nav', () => {
    expect(landingFadeRootMargin(40, 64)).toBe('-64px 0px -0px 0px')
  })
})

describe('rail ghost progress', () => {
  // Four sections whose links land at 0, 1000, 2000 and 2600 on a page that
  // scrolls 3000px: one ring per landing.
  const targets = [0, 1000, 2000, 2600]

  it('rests on a ring exactly where its link lands', () => {
    expect(resolveLandingRailProgress(targets, 0, 3000)).toBe(0)
    expect(resolveLandingRailProgress(targets, 1000, 3000)).toBeCloseTo(1 / 3)
    expect(resolveLandingRailProgress(targets, 2000, 3000)).toBeCloseTo(2 / 3)
    expect(resolveLandingRailProgress(targets, 2600, 3000)).toBe(1)
  })

  it('moves in proportion between two landings', () => {
    expect(resolveLandingRailProgress(targets, 500, 3000)).toBeCloseTo(1 / 6)
    expect(resolveLandingRailProgress(targets, 2300, 3000)).toBeCloseTo(5 / 6)
  })

  it('stays on the last ring past its landing', () => {
    expect(resolveLandingRailProgress(targets, 2900, 3000)).toBe(1)
  })

  it('lands sections the page cannot reach at the end of the range', () => {
    // The last link would land at 3400, beyond the 3000px range.
    const short = [0, 1000, 2000, 3400]
    expect(resolveLandingRailProgress(short, 2500, 3000)).toBeCloseTo(5 / 6)
    expect(resolveLandingRailProgress(short, 3000, 3000)).toBe(1)
  })

  it('is 0 when the page cannot scroll or has one section', () => {
    expect(resolveLandingRailProgress(targets, 0, 0)).toBe(0)
    expect(resolveLandingRailProgress([0], 100, 3000)).toBe(0)
  })
})
