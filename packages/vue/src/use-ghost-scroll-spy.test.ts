import {
  defineComponent,
  h,
  nextTick,
  ref,
  toValue,
  useTemplateRef,
  type MaybeRef,
  type Ref,
} from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostScrollSpy from './GhostScrollSpy.vue'
import GhostScrollSpyItem from './GhostScrollSpyItem.vue'
import GhostScrollSpyLink from './GhostScrollSpyLink.vue'
import GhostScrollSpyList from './GhostScrollSpyList.vue'
import type { GhostScrollSpyExposed } from './ghost-scroll-spy'
import { useGhostScrollSpy } from './use-ghost-scroll-spy'

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  for (const wrapper of attached) {
    wrapper.unmount()
  }
  attached.length = 0
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function flushScrollSpyMeasure(): Promise<void> {
  await nextTick()
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve()
      })
    })
  })
  await nextTick()
}

function rectForTop(top: number) {
  return {
    top,
    left: 0,
    right: 100,
    bottom: top + 40,
    width: 100,
    height: 40,
    x: 0,
    y: top,
    toJSON: () => ({}),
  }
}

interface ContainerHarness {
  wrapper: ReturnType<typeof mount>
  container: HTMLDivElement
  setScrollTop: (value: number) => Promise<void>
  scrollSpy: ReturnType<typeof ref<GhostScrollSpyExposed | null>>
}

interface ScrollportLayout {
  sectionOffsets: Record<string, number>
  scrollHeight: number
  clientHeight: number
}

const defaultLayout: ScrollportLayout = {
  sectionOffsets: { alpha: 0, beta: 400, gamma: 800 },
  scrollHeight: 1200,
  clientHeight: 200,
}

/*
 * A 400px hero above the first section. The 200px scrollport puts the default
 * 0.4 reading line at 80px, so Alpha reaches it at scrollTop 320.
 */
const heroLayout: ScrollportLayout = {
  sectionOffsets: { alpha: 400, beta: 800, gamma: 1200 },
  scrollHeight: 1600,
  clientHeight: 200,
}

function mockScrollport(
  container: HTMLDivElement,
  layout: ScrollportLayout = defaultLayout,
): ContainerHarness['setScrollTop'] {
  const { sectionOffsets } = layout
  let scrollTop = 0

  Object.defineProperty(container, 'scrollTop', {
    configurable: true,
    get: () => scrollTop,
    set: (value: number) => {
      scrollTop = value
    },
  })
  Object.defineProperty(container, 'scrollHeight', {
    configurable: true,
    get: () => layout.scrollHeight,
  })
  Object.defineProperty(container, 'clientHeight', {
    configurable: true,
    get: () => layout.clientHeight,
  })
  container.scrollTo = vi.fn((options?: ScrollToOptions | number) => {
    const top = typeof options === 'number' ? options : options?.top
    if (top === undefined) return
    // Browsers clamp a programmatic scroll to the scrollable range.
    const end = layout.scrollHeight - layout.clientHeight
    scrollTop = Math.min(Math.max(top, 0), end)
  })
  container.getBoundingClientRect = () => rectForTop(0)

  for (const [id, offset] of Object.entries(sectionOffsets)) {
    const section = document.createElement('section')
    section.id = id
    section.tabIndex = -1
    section.getBoundingClientRect = () => rectForTop(offset - scrollTop)
    container.append(section)
  }

  return async (value) => {
    container.scrollTop = value
    container.dispatchEvent(new Event('scroll'))
    await flushScrollSpyMeasure()
  }
}

function mountContainerHarness(
  options: {
    probeOffset?: MaybeRef<number>
    endThreshold?: MaybeRef<number>
    modelValue?: MaybeRef<string | undefined>
    /** Binds `modelValue` like `v-model`: updates write back to the ref. */
    vModel?: Ref<string | undefined>
    style?: MaybeRef<string | undefined>
    extraLinks?: boolean
    showGamma?: ReturnType<typeof ref<boolean>>
    showLinks?: ReturnType<typeof ref<boolean>>
    reversed?: ReturnType<typeof ref<boolean>>
    duplicateBeta?: boolean
    historyMode?: 'replace' | 'push' | 'none'
    beforeFirst?: MaybeRef<'first' | 'none' | undefined>
    defaultValue?: string
    layout?: ScrollportLayout
  } = {},
): ContainerHarness {
  const container = document.createElement('div')
  document.body.append(container)
  const setScrollTop = mockScrollport(container, options.layout)
  const showGamma = options.showGamma ?? ref(options.extraLinks ?? true)
  const scrollSpy = ref<GhostScrollSpyExposed | null>(null)

  const wrapper = mount(
    defineComponent({
      setup() {
        return () => {
          const probeOffset = toValue(options.probeOffset)
          const endThreshold = toValue(options.endThreshold)
          const beforeFirst = toValue(options.beforeFirst)
          const spyProps = {
            container,
            modelValue: toValue(options.vModel ?? options.modelValue),
            ...(options.vModel === undefined
              ? {}
              : {
                  'onUpdate:modelValue': (value: string | undefined) => {
                    if (options.vModel) options.vModel.value = value
                  },
                }),
            style: toValue(options.style),
            historyMode: options.historyMode ?? 'none',
            ref: scrollSpy,
            ...(probeOffset === undefined ? {} : { probeOffset }),
            ...(endThreshold === undefined ? {} : { endThreshold }),
            ...(beforeFirst === undefined ? {} : { beforeFirst }),
            ...(options.defaultValue === undefined
              ? {}
              : { defaultValue: options.defaultValue }),
          }
          const links = [
            { target: 'alpha', label: 'Alpha' },
            { target: 'beta', label: 'Beta' },
          ]
          if (showGamma.value) links.push({ target: 'gamma', label: 'Gamma' })
          if (options.duplicateBeta) {
            links.push({ target: 'beta', label: 'Beta duplicate' })
          }
          if (options.reversed?.value) links.reverse()
          return h(GhostScrollSpy, spyProps, () =>
            h(GhostScrollSpyList, null, () =>
              (options.showLinks?.value === false ? [] : links).map(
                ({ target, label }) =>
                  h(
                    GhostScrollSpyItem,
                    // Items name their target only in beforeFirst cases, which
                    // assert item state; other cases keep the original markup.
                    options.beforeFirst === undefined
                      ? { key: label }
                      : { key: label, target },
                    () => h(GhostScrollSpyLink, { target }, () => label),
                  ),
              ),
            ),
          )
        }
      },
    }),
    { attachTo: document.body },
  )
  attached.push(wrapper)

  return { wrapper, container, setScrollTop, scrollSpy }
}

/**
 * Mounts a spy that observes the viewport, its default scroll container.
 * `scrollY` is the page position the browser restored before mount.
 */
function mountWindowHarness(options: {
  beforeFirst: 'first' | 'none'
  layout?: ScrollportLayout
  scrollY?: number
}): {
  wrapper: ReturnType<typeof mount>
  setScrollY: (value: number) => Promise<void>
} {
  const layout = options.layout ?? heroLayout
  let scrollY = options.scrollY ?? 0
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrollY)
  vi.stubGlobal('innerHeight', layout.clientHeight)
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockImplementation(
    () => layout.scrollHeight,
  )
  for (const [id, offset] of Object.entries(layout.sectionOffsets)) {
    const section = document.createElement('section')
    section.id = id
    section.getBoundingClientRect = () => rectForTop(offset - scrollY)
    document.body.append(section)
  }

  const wrapper = mount(
    () =>
      h(
        GhostScrollSpy,
        { beforeFirst: options.beforeFirst, historyMode: 'none' },
        () =>
          h(GhostScrollSpyList, null, () =>
            Object.keys(layout.sectionOffsets).map((target) =>
              h(GhostScrollSpyItem, { key: target, target }, () =>
                h(GhostScrollSpyLink, { target }, () => target),
              ),
            ),
          ),
      ),
    { attachTo: document.body },
  )
  attached.push(wrapper)

  return {
    wrapper,
    setScrollY: async (value) => {
      scrollY = value
      window.dispatchEvent(new Event('scroll'))
      await flushScrollSpyMeasure()
    },
  }
}

function activeLinkText(wrapper: ReturnType<typeof mount>): string {
  return wrapper.get('a[data-state="active"]').text()
}

/** Links and items carrying any active state, as `tag:text` pairs. */
function activeState(wrapper: ReturnType<typeof mount>): string[] {
  return wrapper
    .findAll('[aria-current], [data-state="active"]')
    .map(
      (element) => `${element.element.tagName.toLowerCase()}:${element.text()}`,
    )
}

function sectionProgress(wrapper: ReturnType<typeof mount>): string {
  return wrapper
    .get('nav')
    .element.style.getPropertyValue('--ghost-scroll-spy-section-progress')
}

describe('useGhostScrollSpy', () => {
  it('warns once and uses only the first enabled link for a duplicate target', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper, setScrollTop } = mountContainerHarness({
      duplicateBeta: true,
    })
    await setScrollTop(320)

    const duplicateWarnings = warn.mock.calls.filter((call) =>
      String(call[0]).includes('GHOST013'),
    )
    expect(duplicateWarnings).toHaveLength(1)
    expect(
      wrapper.findAll('a[aria-current="location"]').map((link) => link.text()),
    ).toEqual(['Beta'])
    expect(
      wrapper
        .get('nav')
        .element.style.getPropertyValue('--ghost-scroll-spy-section-progress'),
    ).toBe('0.5000')
    await setScrollTop(1000)
    expect(activeLinkText(wrapper)).toBe('Gamma')
  })

  it('remeasures when keyed links move without a scroll or resize event', async () => {
    const reversed = ref(false)
    const { wrapper, setScrollTop } = mountContainerHarness({
      reversed,
      extraLinks: false,
    })
    await setScrollTop(450)
    expect(activeLinkText(wrapper)).toBe('Beta')

    reversed.value = true
    await flushScrollSpyMeasure()
    expect(activeLinkText(wrapper)).toBe('Alpha')
  })

  it('resolves the active section from container scroll position', async () => {
    const { wrapper, setScrollTop } = mountContainerHarness()
    await flushScrollSpyMeasure()
    expect(activeLinkText(wrapper)).toBe('Alpha')

    await setScrollTop(350)
    expect(activeLinkText(wrapper)).toBe('Beta')

    await setScrollTop(950)
    expect(activeLinkText(wrapper)).toBe('Gamma')
  })

  it('tracks a sibling template ref after it resolves and when its element is replaced', async () => {
    const key = ref(0)
    const wrapper = mount(
      defineComponent({
        setup() {
          const scrollport = useTemplateRef<HTMLDivElement>('scrollport')
          return () => [
            h(GhostScrollSpy, { container: scrollport.value }, () =>
              h(GhostScrollSpyList, null, () =>
                ['alpha', 'beta'].map((target) =>
                  h(GhostScrollSpyItem, { key: target }, () =>
                    h(GhostScrollSpyLink, { target }, () => target),
                  ),
                ),
              ),
            ),
            h('div', { key: key.value, ref: 'scrollport' }),
          ]
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)

    const first = wrapper.get('div').element
    const scrollFirst = mockScrollport(first)
    await flushScrollSpyMeasure()
    expect(activeLinkText(wrapper)).toBe('alpha')
    await scrollFirst(350)
    expect(activeLinkText(wrapper)).toBe('beta')

    const removeListener = vi.spyOn(first, 'removeEventListener')
    key.value += 1
    await nextTick()
    const scrollSecond = mockScrollport(wrapper.get('div').element)
    await flushScrollSpyMeasure()
    expect(activeLinkText(wrapper)).toBe('alpha')
    expect(wrapper.get('nav').attributes('data-travel')).toBeUndefined()
    expect(removeListener).toHaveBeenCalledWith('scroll', expect.any(Function))

    await scrollSecond(350)
    expect(activeLinkText(wrapper)).toBe('beta')
  })

  it('resets both progress properties when the last link is removed', async () => {
    const showLinks = ref(true)
    const { wrapper, setScrollTop } = mountContainerHarness({ showLinks })
    const { style } = wrapper.get('nav').element
    await setScrollTop(350)
    expect(style.getPropertyValue('--ghost-scroll-spy-progress')).toBe('0.3500')

    showLinks.value = false
    await flushScrollSpyMeasure()
    expect(style.getPropertyValue('--ghost-scroll-spy-progress')).toBe('0.0000')
    expect(style.getPropertyValue('--ghost-scroll-spy-section-progress')).toBe(
      '0.0000',
    )

    await setScrollTop(500)
    expect(style.getPropertyValue('--ghost-scroll-spy-progress')).toBe('0.0000')
    expect(style.getPropertyValue('--ghost-scroll-spy-section-progress')).toBe(
      '0.0000',
    )
    expect(wrapper.find('[aria-current]').exists()).toBe(false)
  })

  it('measures targets inserted into or removed from a fixed scrollport', async () => {
    const { wrapper, container, setScrollTop } = mountContainerHarness()
    const content = document.createElement('main')
    content.append(...Array.from(container.children))
    await setScrollTop(350)
    expect(wrapper.find('[aria-current]').exists()).toBe(false)

    container.append(content)
    await flushScrollSpyMeasure()
    expect(activeLinkText(wrapper)).toBe('Beta')
    const { style } = wrapper.get('nav').element
    expect(style.getPropertyValue('--ghost-scroll-spy-progress')).toBe('0.3500')

    content.remove()
    await flushScrollSpyMeasure()
    expect(wrapper.find('[aria-current]').exists()).toBe(false)
    expect(style.getPropertyValue('--ghost-scroll-spy-progress')).toBe('0.0000')
  })

  it('writes progress custom properties on the root while scrolling', async () => {
    const { wrapper, setScrollTop } = mountContainerHarness()
    await flushScrollSpyMeasure()
    const nav = wrapper.get('nav')
    expect(nav.attributes('style')).toContain('--ghost-scroll-spy-progress')
    expect(nav.attributes('style')).toContain(
      '--ghost-scroll-spy-section-progress',
    )

    await setScrollTop(500)
    const style = nav.attributes('style') ?? ''
    expect(style).toMatch(/--ghost-scroll-spy-progress:\s*[\d.]+/)
    expect(style).toMatch(/--ghost-scroll-spy-section-progress:\s*[\d.]+/)
  })

  it('preserves measured progress when the consumer changes or removes a style string', async () => {
    const consumerStyle = ref<string | undefined>('color: red')
    const { wrapper, setScrollTop } = mountContainerHarness({
      style: consumerStyle,
    })
    const { style } = wrapper.get('nav').element
    await setScrollTop(350)
    const progress = '--ghost-scroll-spy-progress'
    const sectionProgress = '--ghost-scroll-spy-section-progress'
    const measuredSectionProgress = style.getPropertyValue(sectionProgress)
    expect(style.color).toBe('red')
    expect(style.getPropertyValue(progress)).toBe('0.3500')
    expect(measuredSectionProgress).not.toBe('')

    consumerStyle.value = 'color: blue'
    await nextTick()
    expect(style.color).toBe('blue')
    expect(style.getPropertyValue(progress)).toBe('0.3500')
    expect(style.getPropertyValue(sectionProgress)).toBe(
      measuredSectionProgress,
    )

    consumerStyle.value = undefined
    await nextTick()
    expect(style.color).toBe('')
    expect(style.getPropertyValue(progress)).toBe('0.3500')
    expect(style.getPropertyValue(sectionProgress)).toBe(
      measuredSectionProgress,
    )
  })

  it('only requests a controlled update once for repeated measurements of the same section', async () => {
    const modelValue = ref('alpha')
    const { wrapper, setScrollTop } = mountContainerHarness({ modelValue })
    const spy = wrapper.getComponent(GhostScrollSpy)
    await setScrollTop(350)
    await setScrollTop(370)
    expect(spy.emitted('update:modelValue')).toEqual([['beta']])
    expect(activeLinkText(wrapper)).toBe('Alpha')

    await setScrollTop(750)
    await setScrollTop(350)
    expect(spy.emitted('update:modelValue')).toEqual([
      ['beta'],
      ['gamma'],
      ['beta'],
    ])

    modelValue.value = 'gamma'
    await setScrollTop(365)
    expect(spy.emitted('update:modelValue')).toEqual([
      ['beta'],
      ['gamma'],
      ['beta'],
      ['beta'],
    ])
    expect(activeLinkText(wrapper)).toBe('Gamma')
  })

  it('honors probeOffset and endThreshold from options', async () => {
    const { wrapper, setScrollTop } = mountContainerHarness({
      probeOffset: 120,
      endThreshold: 0.5,
    })
    await flushScrollSpyMeasure()
    expect(activeLinkText(wrapper)).toBe('Alpha')

    await setScrollTop(300)
    expect(activeLinkText(wrapper)).toBe('Beta')

    await setScrollTop(520)
    expect(activeLinkText(wrapper)).toBe('Gamma')
    expect(
      wrapper
        .get('nav')
        .element.style.getPropertyValue('--ghost-scroll-spy-section-progress'),
    ).toBe('1.0000')
  })

  it.each([
    {
      option: 'probeOffset',
      initial: 0.4,
      next: 120,
      scrollTop: 300,
      before: 'Alpha',
      after: 'Beta',
      progress: '0.5250',
    },
    {
      option: 'endThreshold',
      initial: 0.995,
      next: 0.5,
      scrollTop: 520,
      before: 'Beta',
      after: 'Gamma',
      progress: '1.0000',
    },
  ] as const)(
    'remeasures when $option changes at a fixed scroll position',
    async ({ option, initial, next, scrollTop, before, after, progress }) => {
      const threshold = ref<number>(initial)
      const { wrapper, container, setScrollTop } = mountContainerHarness({
        [option]: threshold,
      })
      await setScrollTop(scrollTop)
      const currentLink = () => wrapper.get('a[aria-current="location"]').text()
      expect(currentLink()).toBe(before)

      threshold.value = next
      await flushScrollSpyMeasure()

      expect(container.scrollTop).toBe(scrollTop)
      expect(currentLink()).toBe(after)
      expect(
        wrapper
          .get('nav')
          .element.style.getPropertyValue(
            '--ghost-scroll-spy-section-progress',
          ),
      ).toBe(progress)
    },
  )

  it('keeps an activated target active while navigation passes other sections', async () => {
    const { wrapper, container, setScrollTop, scrollSpy } =
      mountContainerHarness()
    await flushScrollSpyMeasure()
    const seen: string[] = []

    // Smooth scrolling passes Beta in both directions before it settles.
    await wrapper.get('a[href="#gamma"]').trigger('click')
    for (const top of [150, 350, 600, 800]) {
      await setScrollTop(top)
      seen.push(activeLinkText(wrapper))
    }
    container.dispatchEvent(new Event('scrollend'))
    await flushScrollSpyMeasure()
    seen.push(activeLinkText(wrapper))

    scrollSpy.value?.scrollTo('alpha')
    for (const top of [600, 350, 0]) {
      await setScrollTop(top)
      seen.push(activeLinkText(wrapper))
    }
    container.dispatchEvent(new Event('scrollend'))
    await flushScrollSpyMeasure()
    seen.push(activeLinkText(wrapper))

    expect(seen).toEqual([
      ...Array<string>(5).fill('Gamma'),
      ...Array<string>(4).fill('Alpha'),
    ])
  })

  it('resumes tracking when the user scrolls during navigation', async () => {
    const { wrapper, setScrollTop } = mountContainerHarness()
    await flushScrollSpyMeasure()

    await wrapper.get('a[href="#gamma"]').trigger('click')
    await setScrollTop(350)
    expect(activeLinkText(wrapper)).toBe('Gamma')

    window.dispatchEvent(new Event('wheel'))
    await setScrollTop(340)
    expect(activeLinkText(wrapper)).toBe('Beta')
    await setScrollTop(100)
    expect(activeLinkText(wrapper)).toBe('Alpha')
  })

  it('confirms the settled section after navigation goes idle without scrollend', async () => {
    const { wrapper, setScrollTop } = mountContainerHarness()
    await flushScrollSpyMeasure()

    // A cancelled or blocked scroll can stop short of its target.
    await wrapper.get('a[href="#gamma"]').trigger('click')
    await setScrollTop(350)
    expect(activeLinkText(wrapper)).toBe('Gamma')

    await new Promise((resolve) => setTimeout(resolve, 250))
    await flushScrollSpyMeasure()
    expect(activeLinkText(wrapper)).toBe('Beta')
  })

  it('releases navigation listeners on unmount', async () => {
    const removeListener = vi.spyOn(window, 'removeEventListener')
    const { wrapper } = mountContainerHarness()
    await flushScrollSpyMeasure()
    await wrapper.get('a[href="#beta"]').trigger('click')

    wrapper.unmount()
    attached.pop()
    expect(removeListener).toHaveBeenCalledWith(
      'wheel',
      expect.any(Function),
      true,
    )
  })

  it('aligns nested-container navigation to its padded scrollport and target margin', async () => {
    const { wrapper, container } = mountContainerHarness()
    Object.defineProperty(container, 'clientTop', { value: 5 })
    container.style.scrollPaddingTop = '10%'
    container
      .querySelector<HTMLElement>('#beta')
      ?.style.setProperty('scroll-margin-top', '15px')
    const scrollTo = vi.spyOn(container, 'scrollTo')
    const outerScroll = vi.spyOn(window, 'scrollTo')
    await wrapper.get('a[href="#beta"]').trigger('click')
    expect(scrollTo).toHaveBeenCalledWith({
      top: 360,
      behavior: 'smooth',
    })
    expect(outerScroll).not.toHaveBeenCalled()
  })

  it('forces instant scrolling for both navigation methods under reduced motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const { wrapper, container, scrollSpy } = mountContainerHarness()
    container.style.scrollBehavior = 'smooth'
    const scrollTo = vi.spyOn(container, 'scrollTo')

    await wrapper.get('a[href="#beta"]').trigger('click')
    scrollSpy.value?.scrollTo('gamma', { behavior: 'smooth' })

    expect(scrollTo).toHaveBeenNthCalledWith(1, {
      top: 400,
      behavior: 'instant',
    })
    expect(scrollTo).toHaveBeenNthCalledWith(2, {
      top: 800,
      behavior: 'instant',
    })
  })

  it('remeasures on viewport resize and removes the listener on unmount', async () => {
    const removeListener = vi.spyOn(window, 'removeEventListener')
    const { wrapper, container, setScrollTop } = mountContainerHarness()
    await setScrollTop(260)
    expect(activeLinkText(wrapper)).toBe('Alpha')

    Object.defineProperty(container, 'clientHeight', { value: 400 })
    window.dispatchEvent(new Event('resize'))
    await flushScrollSpyMeasure()
    expect(activeLinkText(wrapper)).toBe('Beta')

    wrapper.unmount()
    attached.pop()
    expect(removeListener).toHaveBeenCalledWith('resize', expect.any(Function))
  })

  it('remeasures when content inside a fixed scrollport resizes and releases removed targets', async () => {
    const observer = {
      observe: vi.fn(),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    }
    const Observer = vi.fn<
      (callback: ResizeObserverCallback) => ResizeObserver
    >(function () {
      return observer
    })
    vi.stubGlobal('ResizeObserver', Observer)
    const showGamma = ref(true)
    const { wrapper, container, setScrollTop } = mountContainerHarness({
      showGamma,
    })
    await setScrollTop(350)
    const alpha = container.querySelector('#alpha')
    const gamma = container.querySelector('#gamma')
    expect(observer.observe).toHaveBeenCalledWith(alpha)
    expect(observer.observe).toHaveBeenCalledWith(gamma)
    expect(activeLinkText(wrapper)).toBe('Beta')

    // An earlier section expands, moving Beta below the probe and increasing scrollHeight.
    Object.defineProperty(container, 'scrollHeight', { value: 1400 })
    const beta = container.querySelector('#beta')
    if (!beta) throw new Error('Missing Beta section')
    vi.spyOn(beta, 'getBoundingClientRect').mockReturnValue(rectForTop(250))
    Observer.mock.calls[0]?.[0]([], observer)
    await flushScrollSpyMeasure()
    expect(activeLinkText(wrapper)).toBe('Alpha')
    expect(
      wrapper
        .get('nav')
        .element.style.getPropertyValue('--ghost-scroll-spy-progress'),
    ).toBe('0.2917')

    gamma?.remove()
    showGamma.value = false
    await flushScrollSpyMeasure()
    expect(observer.unobserve).toHaveBeenCalledWith(gamma)
    wrapper.unmount()
    attached.pop()
    expect(observer.disconnect).toHaveBeenCalledOnce()
  })

  it('reselects when the active registration is removed at runtime', async () => {
    const showGamma = ref(true)
    const { wrapper, setScrollTop } = mountContainerHarness({ showGamma })
    await flushScrollSpyMeasure()
    await setScrollTop(950)
    expect(activeLinkText(wrapper)).toBe('Gamma')

    showGamma.value = false
    await nextTick()
    await setScrollTop(0)
    expect(activeLinkText(wrapper)).toBe('Alpha')
  })

  it('sets data-travel on the root after scroll movement', async () => {
    const { wrapper, setScrollTop } = mountContainerHarness()
    await flushScrollSpyMeasure()
    await setScrollTop(100)
    const nav = wrapper.get('nav')
    expect(['down', 'up']).toContain(nav.attributes('data-travel'))

    await new Promise<void>((resolve) => {
      setTimeout(resolve, 220)
    })
    expect(nav.attributes('data-travel')).toBeUndefined()
  })

  it('does not construct IntersectionObserver', async () => {
    const observerSpy = vi.fn().mockImplementation(() => ({
      observe: vi.fn(),
      disconnect: vi.fn(),
      unobserve: vi.fn(),
    }))
    vi.stubGlobal('IntersectionObserver', observerSpy)
    mountContainerHarness({ extraLinks: false })
    await flushScrollSpyMeasure()
    expect(observerSpy).not.toHaveBeenCalled()
  })

  it('removes scroll listeners on unmount', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    const section = document.createElement('section')
    section.id = 'only'
    container.append(section)
    const removeSpy = vi.spyOn(container, 'removeEventListener')
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostScrollSpy, { container, historyMode: 'none' }, () =>
              h(GhostScrollSpyList, null, () =>
                h(GhostScrollSpyItem, null, () =>
                  h(GhostScrollSpyLink, { target: 'only' }, () => 'Only'),
                ),
              ),
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushScrollSpyMeasure()
    wrapper.unmount()
    attached.pop()
    expect(removeSpy).toHaveBeenCalledWith('scroll', expect.any(Function))
  })

  it('updates the URL hash on plain link activation', async () => {
    const replaceState = vi
      .spyOn(window.history, 'replaceState')
      .mockImplementation(() => undefined)
    const { wrapper } = mountContainerHarness({
      extraLinks: false,
      historyMode: 'replace',
    })
    await flushScrollSpyMeasure()
    await wrapper.get('a[href="#beta"]').trigger('click')
    expect(replaceState).toHaveBeenCalled()
    const hashCall = replaceState.mock.calls.at(-1)
    expect(String(hashCall?.[2])).toContain('#beta')
  })

  it('leaves a hash-router route in the URL when historyMode is none', async () => {
    // A hash-mode router keeps its route in the hash, so any write would replace it.
    window.history.replaceState(null, '', '/#/theme-lab')
    const replaceState = vi.spyOn(window.history, 'replaceState')
    const pushState = vi.spyOn(window.history, 'pushState')
    const { wrapper } = mountContainerHarness({
      extraLinks: false,
      historyMode: 'none',
    })
    await flushScrollSpyMeasure()
    await wrapper.get('a[href="#beta"]').trigger('click')
    expect(activeLinkText(wrapper)).toBe('Beta')
    expect(replaceState).not.toHaveBeenCalled()
    expect(pushState).not.toHaveBeenCalled()
    expect(window.location.hash).toBe('#/theme-lab')
    window.history.replaceState(null, '', '/')
  })

  it('skips disabled links when resolving the active section', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostScrollSpy, { historyMode: 'none' }, () =>
              h(GhostScrollSpyList, null, () => [
                h(GhostScrollSpyItem, null, () =>
                  h(GhostScrollSpyLink, { target: 'alpha' }, () => 'Alpha'),
                ),
                h(GhostScrollSpyItem, null, () =>
                  h(
                    GhostScrollSpyLink,
                    { target: 'beta', disabled: true },
                    () => 'Beta',
                  ),
                ),
              ]),
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await nextTick()
    expect(activeLinkText(wrapper)).toBe('Alpha')
    const beta = wrapper.findAll('a.ghost-scroll-spy-link').at(1)
    expect(beta?.attributes('data-state')).toBe('disabled')
  })

  it('exposes link styling hooks without changing GhostLink', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostScrollSpy, null, () =>
              h(GhostScrollSpyList, null, () =>
                h(GhostScrollSpyItem, null, () =>
                  h(GhostScrollSpyLink, { target: 'solo' }, () => 'Solo'),
                ),
              ),
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await nextTick()
    const link = wrapper.get('a.ghost-scroll-spy-link')
    expect(link.attributes('data-part')).toBe('link')
    expect(link.classes()).toContain('ghost-link')
  })

  it('leaves modelValue undefined before client mount when defaultValue is omitted', () => {
    let active: string | undefined
    const Harness = defineComponent({
      setup() {
        const spy = useGhostScrollSpy()
        active = spy.activeId.value
        spy.attachRoot(document.createElement('nav'))
        return () => h('div')
      },
    })
    const wrapper = mount(Harness)
    attached.push(wrapper)
    expect(active).toBeUndefined()
  })

  describe('beforeFirst', () => {
    it('keeps the first link active above a hero by default', async () => {
      const { wrapper } = mountContainerHarness({ layout: heroLayout })
      expect(activeLinkText(wrapper)).toBe('Alpha')
      await flushScrollSpyMeasure()
      expect(activeLinkText(wrapper)).toBe('Alpha')
    })

    it('marks no link above the first section at load, past it, and back at the top', async () => {
      const { wrapper, setScrollTop, scrollSpy } = mountContainerHarness({
        layout: heroLayout,
        beforeFirst: 'none',
      })
      const spy = wrapper.getComponent(GhostScrollSpy)
      // Before the first measurement too: setup does not pick the first link.
      expect(activeState(wrapper)).toEqual([])
      await flushScrollSpyMeasure()
      expect(activeState(wrapper)).toEqual([])
      expect(scrollSpy.value?.activeId).toBeUndefined()
      expect(sectionProgress(wrapper)).toBe('0.0000')

      await setScrollTop(319)
      expect(activeState(wrapper)).toEqual([])
      expect(sectionProgress(wrapper)).toBe('0.0000')

      await setScrollTop(320)
      expect(activeState(wrapper)).toEqual(['li:Alpha', 'a:Alpha'])
      expect(sectionProgress(wrapper)).toBe('0.0000')

      await setScrollTop(520)
      expect(activeLinkText(wrapper)).toBe('Alpha')
      expect(sectionProgress(wrapper)).toBe('0.2500')

      await setScrollTop(750)
      expect(activeLinkText(wrapper)).toBe('Beta')

      await setScrollTop(0)
      expect(activeState(wrapper)).toEqual([])
      expect(sectionProgress(wrapper)).toBe('0.0000')
      expect(spy.emitted('update:modelValue')).toEqual([
        ['alpha'],
        ['beta'],
        [undefined],
      ])
    })

    it('proposes undefined to a controlled parent above the first section', async () => {
      const modelValue = ref<string | undefined>('alpha')
      const { wrapper, setScrollTop } = mountContainerHarness({
        layout: heroLayout,
        beforeFirst: 'none',
        modelValue,
      })
      const spy = wrapper.getComponent(GhostScrollSpy)
      await flushScrollSpyMeasure()
      expect(spy.emitted('update:modelValue')).toEqual([[undefined]])
      // The parent kept its value, so the rendered state follows the prop.
      expect(activeLinkText(wrapper)).toBe('Alpha')

      await setScrollTop(10)
      expect(spy.emitted('update:modelValue')).toEqual([[undefined]])

      modelValue.value = undefined
      await flushScrollSpyMeasure()
      expect(activeState(wrapper)).toEqual([])

      await setScrollTop(750)
      expect(spy.emitted('update:modelValue')).toEqual([[undefined], ['beta']])
    })

    it.each(['first', 'none'] as const)(
      'adopts its first pick into a v-model bound to an empty ref without GHOST001 (%s)',
      async (beforeFirst) => {
        const warn = vi
          .spyOn(console, 'warn')
          .mockImplementation(() => undefined)
        const active = ref<string>()
        const { wrapper, setScrollTop } = mountContainerHarness({
          layout: heroLayout,
          beforeFirst,
          vModel: active,
        })
        // 'first' proposes Alpha during setup; 'none' waits for a measurement.
        expect(active.value).toBe(beforeFirst === 'first' ? 'alpha' : undefined)
        await flushScrollSpyMeasure()

        await setScrollTop(320)
        expect(active.value).toBe('alpha')
        expect(activeLinkText(wrapper)).toBe('Alpha')
        await setScrollTop(750)
        expect(active.value).toBe('beta')
        expect(activeLinkText(wrapper)).toBe('Beta')

        expect(warn).not.toHaveBeenCalledWith(
          expect.stringContaining('GHOST001'),
        )
      },
    )

    it('stays empty when a v-model parent clears the model above the first section', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const active = ref<string>()
      const { wrapper, setScrollTop } = mountContainerHarness({
        layout: heroLayout,
        beforeFirst: 'none',
        vModel: active,
      })
      await setScrollTop(320)
      expect(active.value).toBe('alpha')

      await setScrollTop(0)
      expect(active.value).toBeUndefined()
      expect(activeState(wrapper)).toEqual([])

      // A parent-driven clear stays controlled and empty, with no fallback
      // to the first link and no mode-switch warning.
      await setScrollTop(320)
      active.value = undefined
      await flushScrollSpyMeasure()
      expect(activeState(wrapper)).toEqual([])
      expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('GHOST001'))
    })

    it('still reports GHOST001 when a one-way modelValue is set after an empty start', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const modelValue = ref<string>()
      const { wrapper } = mountContainerHarness({
        layout: heroLayout,
        beforeFirst: 'none',
        modelValue,
      })
      await flushScrollSpyMeasure()
      expect(activeState(wrapper)).toEqual([])

      modelValue.value = 'beta'
      await flushScrollSpyMeasure()
      expect(activeLinkText(wrapper)).toBe('Beta')
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('[ghostvue GHOST001]'),
      )
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('uncontrolled to controlled'),
      )
    })

    it('renders defaultValue first, then reconciles to no section above the first', async () => {
      const { wrapper } = mountContainerHarness({
        layout: heroLayout,
        beforeFirst: 'none',
        defaultValue: 'beta',
      })
      const spy = wrapper.getComponent(GhostScrollSpy)
      expect(activeLinkText(wrapper)).toBe('Beta')
      await flushScrollSpyMeasure()
      expect(activeState(wrapper)).toEqual([])
      expect(spy.emitted('update:modelValue')).toEqual([[undefined]])
    })

    it('applies the reading line in a container that cannot scroll', async () => {
      const { wrapper } = mountContainerHarness({
        layout: { ...heroLayout, scrollHeight: 200 },
        beforeFirst: 'none',
      })
      await flushScrollSpyMeasure()
      expect(activeState(wrapper)).toEqual([])
      expect(
        wrapper
          .get('nav')
          .element.style.getPropertyValue('--ghost-scroll-spy-progress'),
      ).toBe('0.0000')
    })

    it('clears instead of falling back to the first link when the active link is removed', async () => {
      const showGamma = ref(true)
      const { wrapper, setScrollTop } = mountContainerHarness({
        layout: heroLayout,
        beforeFirst: 'none',
        showGamma,
      })
      await setScrollTop(1400)
      expect(activeLinkText(wrapper)).toBe('Gamma')

      showGamma.value = false
      await nextTick()
      // The default would select Alpha here; 'none' waits for a measurement.
      expect(activeState(wrapper)).toEqual([])
      await flushScrollSpyMeasure()
      // Without Gamma the end threshold marks Beta, now the last target.
      expect(activeLinkText(wrapper)).toBe('Beta')
    })

    it('remeasures when beforeFirst changes at a fixed scroll position', async () => {
      const beforeFirst = ref<'first' | 'none'>('none')
      const { wrapper } = mountContainerHarness({
        layout: heroLayout,
        beforeFirst,
      })
      await flushScrollSpyMeasure()
      expect(activeState(wrapper)).toEqual([])

      beforeFirst.value = 'first'
      await flushScrollSpyMeasure()
      expect(activeLinkText(wrapper)).toBe('Alpha')

      beforeFirst.value = 'none'
      await flushScrollSpyMeasure()
      expect(activeState(wrapper)).toEqual([])
    })

    it('clears a clicked link whose target cannot reach the reading line once navigation settles', async () => {
      // The page cannot scroll, so Alpha stays 400px down, below the line.
      const { wrapper } = mountContainerHarness({
        layout: { ...heroLayout, scrollHeight: 200 },
        beforeFirst: 'none',
      })
      const spy = wrapper.getComponent(GhostScrollSpy)
      await flushScrollSpyMeasure()

      await wrapper.get('a[href="#alpha"]').trigger('click')
      expect(activeState(wrapper)).toEqual(['li:Alpha', 'a:Alpha'])

      await vi.waitFor(() => {
        expect(activeState(wrapper)).toEqual([])
      })
      expect(spy.emitted('update:modelValue')).toEqual([['alpha'], [undefined]])
    })

    it('marks the section at a restored scroll position in one step', async () => {
      const { wrapper, container } = mountContainerHarness({
        layout: heroLayout,
        beforeFirst: 'none',
      })
      const spy = wrapper.getComponent(GhostScrollSpy)
      // The browser restores the position before the first measured frame and
      // the spy has not seen a scroll event yet.
      container.scrollTop = 750
      expect(activeState(wrapper)).toEqual([])

      await flushScrollSpyMeasure()
      expect(activeState(wrapper)).toEqual(['li:Beta', 'a:Beta'])
      expect(spy.emitted('update:modelValue')).toEqual([['beta']])
      // Restoring is not travel, so the indicator must not animate from it.
      expect(wrapper.get('nav').attributes('data-travel')).toBeUndefined()
    })

    it('marks a later target above the line in a container that cannot scroll', async () => {
      const { wrapper } = mountContainerHarness({
        layout: {
          sectionOffsets: { alpha: 0, beta: 60, gamma: 160 },
          scrollHeight: 200,
          clientHeight: 200,
        },
        beforeFirst: 'none',
      })
      await flushScrollSpyMeasure()
      // The line is at 80px: Beta has passed it and Gamma has not. The end
      // threshold does not apply, because nothing scrolled to an end.
      expect(activeState(wrapper)).toEqual(['li:Beta', 'a:Beta'])
      const { style } = wrapper.get('nav').element
      expect(style.getPropertyValue('--ghost-scroll-spy-progress')).toBe(
        '0.0000',
      )
      expect(sectionProgress(wrapper)).toBe('0.0000')
    })

    it.each([
      { beforeFirst: 'first', aboveFirst: ['li:alpha', 'a:alpha'] },
      { beforeFirst: 'none', aboveFirst: [] },
    ] as const)(
      'applies to the viewport when no container is set ($beforeFirst)',
      async ({ beforeFirst, aboveFirst }) => {
        const { wrapper, setScrollY } = mountWindowHarness({ beforeFirst })
        await flushScrollSpyMeasure()
        expect(activeState(wrapper)).toEqual(aboveFirst)

        await setScrollY(319)
        expect(activeState(wrapper)).toEqual(aboveFirst)
        await setScrollY(320)
        expect(activeState(wrapper)).toEqual(['li:alpha', 'a:alpha'])
        await setScrollY(750)
        expect(activeState(wrapper)).toEqual(['li:beta', 'a:beta'])
        await setScrollY(0)
        expect(activeState(wrapper)).toEqual(aboveFirst)
      },
    )
  })
})
