import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import {
  resolveLandingMotionMode,
  useLandingMotion,
} from '../../apps/docs/.vitepress/theme/landing-motion'
import LandingHeroMark from '../../apps/docs/.vitepress/theme/LandingHeroMark.vue'

/*
 * The landing page has one motion moment: the hero logo's load sequence.
 * Sections have no motion mode at all. These tests pin when that one
 * sequence may play; the animation itself and the "nothing hides on scroll"
 * guarantee are covered in `tests/e2e/docs-landing.spec.ts`.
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
