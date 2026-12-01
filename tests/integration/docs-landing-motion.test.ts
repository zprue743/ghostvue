import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import {
  evenMarkerPositions,
  landingFadeRootMargin,
  resolveLandingMarkerPositions,
  resolveLandingMotionMode,
  useLandingMotion,
} from '../../apps/docs/.vitepress/theme/landing-motion'
import LandingHeroMark from '../../apps/docs/.vitepress/theme/LandingHeroMark.vue'

/*
 * The motion mode decides whether the hero logo's load sequence and the
 * section fades may play. These tests pin that decision and the rail's
 * marker scale; the animations themselves and the "the middle of the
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

describe('rail marker positions', () => {
  it('places markers at their fragment targets on the scroll range', () => {
    expect(resolveLandingMarkerPositions([0, 250, 500, 1000], 1000)).toEqual([
      0, 0.25, 0.5, 1,
    ])
  })

  it('pins sections the page cannot scroll to the top at the end', () => {
    expect(resolveLandingMarkerPositions([0, 900, 1200], 1000)).toEqual([
      0, 0.9, 1,
    ])
    expect(resolveLandingMarkerPositions([-5, 10], 100)).toEqual([0, 0.1])
  })

  it('spaces markers evenly when the page cannot scroll', () => {
    expect(resolveLandingMarkerPositions([0, 0, 0], 0)).toEqual([0, 0.5, 1])
    expect(resolveLandingMarkerPositions([0, 0], Number.NaN)).toEqual([0, 1])
  })

  it('spaces any count evenly from the first to the last marker', () => {
    expect(evenMarkerPositions(0)).toEqual([])
    expect(evenMarkerPositions(1)).toEqual([0])
    expect(evenMarkerPositions(5)).toEqual([0, 0.25, 0.5, 0.75, 1])
  })
})

describe('section fade fallback band', () => {
  it('keeps the middle fifth of the area below the nav, in pixels', () => {
    // 900px window, 64px nav: 836px visible, 334px trimmed from each end.
    expect(landingFadeRootMargin(900, 64)).toBe('-398px 0px -334px 0px')
  })

  it('does not depend on the viewport width', () => {
    // Portrait phone: the band still comes from the height alone.
    expect(landingFadeRootMargin(844, 64)).toBe('-376px 0px -312px 0px')
  })

  it('never produces a positive margin on a window shorter than the nav', () => {
    expect(landingFadeRootMargin(40, 64)).toBe('-64px 0px -0px 0px')
  })
})
