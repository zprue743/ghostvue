import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick, type VNodeChild } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type {
  GhostCarouselControls,
  GhostCarouselExposed,
  GhostCarouselProps,
  GhostCarouselSlideSlotProps,
} from './ghost-carousel'
import GhostCarousel from './GhostCarousel.vue'

/*
 * jsdom has no layout, so slides get made-up positions, 100 pixels apart, and
 * `scrollTo` moves at once. Real scrolling, swiping and focus are checked in
 * tests/e2e/ghost-carousel.spec.ts.
 */
const [kitchen, garden, attic] = [
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'garden', label: 'Garden' },
  { value: 'attic', label: 'Attic' },
] as const
const rooms = [kitchen, garden, attic]

let mounted: { unmount: () => void }[] = []
let isMotionReduced = false
let scrolls: ScrollToOptions[] = []

beforeEach(() => {
  isMotionReduced = false
  scrolls = []
  vi.stubGlobal('matchMedia', () => ({
    matches: isMotionReduced,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(
    function (this: HTMLElement) {
      const siblings = Array.from(this.parentElement?.children ?? [])
      return this.dataset['part'] === 'slide' ? siblings.indexOf(this) * 100 : 0
    },
  )
  Object.assign(HTMLElement.prototype, {
    scrollTo(this: HTMLElement, options: ScrollToOptions) {
      scrolls.push(options)
      this.scrollLeft = options.left ?? 0
      this.dispatchEvent(new Event('scroll'))
      this.dispatchEvent(new Event('scrollend'))
    },
  })
})

afterEach(() => {
  for (const wrapper of mounted) wrapper.unmount()
  mounted = []
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const link = ({ slide }: GhostCarouselSlideSlotProps): VNodeChild =>
  h('a', { href: '#', id: slide.value }, slide.label)

function setup(
  props: Partial<GhostCarouselProps> = {},
  slots: Record<string, (props: never) => VNodeChild> = {},
) {
  const wrapper = mount(GhostCarousel, {
    attachTo: document.body,
    props: { slides: rooms, ...props },
    attrs: { 'aria-label': 'Rooms' },
    slots: { slide: link, ...slots },
  })
  mounted.push(wrapper)
  const viewport = wrapper.get<HTMLElement>('[data-part=viewport]')
  return {
    wrapper,
    viewport,
    exposed: wrapper.vm as unknown as GhostCarouselExposed,
    current: () => wrapper.get('[data-current]').attributes('aria-label'),
    status: () => wrapper.get('[role=status]').text(),
    click: (part: string) =>
      wrapper.get(`button[data-part=${part}]`).trigger('click'),
    emitted: (): unknown[] =>
      (wrapper.emitted('update:modelValue') ?? []).flat(),
    /** Scrolls as a finger or trackpad does, and comes to rest at `left`. */
    swipe: async (left: number) => {
      await viewport.trigger('touchstart')
      viewport.element.scrollLeft = left - 30
      await viewport.trigger('scroll')
      await viewport.trigger('touchend')
      viewport.element.scrollLeft = left
      await viewport.trigger('scroll')
      await viewport.trigger('scrollend')
      await nextTick()
    },
  }
}

describe('GhostCarousel', () => {
  it('names the parts, and makes every slide but the current one inert', () => {
    const { wrapper, viewport } = setup({ defaultValue: 'garden' })
    expect(wrapper.find('section[data-part=root]').exists()).toBe(true)
    expect(wrapper.attributes()).toMatchObject({
      'aria-label': 'Rooms',
      'aria-roledescription': 'carousel',
      'data-part': 'root',
      tabindex: '-1',
    })
    expect(wrapper.get('[data-part=viewport]').attributes('tabindex')).toBe(
      '-1',
    )
    const slides = wrapper.findAll('[role=group]')
    expect(slides.map((slide) => slide.attributes('aria-label'))).toEqual([
      '1 of 3: Kitchen',
      '2 of 3: Garden',
      '3 of 3: Attic',
    ])
    expect(slides[1]?.attributes('aria-roledescription')).toBe('slide')
    expect(
      slides.map((slide) => slide.attributes('inert') === undefined),
    ).toEqual([false, true, false])
    expect(
      slides.map((slide) => slide.attributes('data-current') === ''),
    ).toEqual([false, true, false])
    expect(wrapper.get('[data-part=position]').text()).toBe('2 / 3')
    // The controls come before the slides.
    expect(
      Array.from(viewport.element.parentElement?.children ?? []).map((part) =>
        part.getAttribute('data-part'),
      ),
    ).toEqual(['controls', 'viewport', 'status'])
  })

  it('moves with the buttons, announces each move and stops at the ends', async () => {
    const { wrapper, click, current, status, emitted } = setup()
    const next = wrapper.get('[data-part=next]')
    const previous = wrapper.get('[data-part=previous]')
    expect(status()).toBe('')
    expect(previous.attributes('aria-disabled')).toBe('true')
    expect(next.attributes('aria-disabled')).toBeUndefined()
    await click('next')
    expect(current()).toBe('2 of 3: Garden')
    expect(status()).toBe('2 of 3: Garden')
    await click('next')
    expect(next.attributes('aria-disabled')).toBe('true')
    await click('next')
    expect(emitted()).toEqual(['garden', 'attic'])
    await click('previous')
    expect(status()).toBe('2 of 3: Garden')
    expect(scrolls.at(-1)).toEqual({ left: 100, behavior: 'smooth' })
  })

  it('goes around with loop', async () => {
    const { wrapper, click, emitted } = setup({ loop: true })
    expect(wrapper.find('[aria-disabled]').exists()).toBe(false)
    await click('previous')
    await click('next')
    expect(emitted()).toEqual(['attic', 'kitchen'])
  })

  it('follows a swipe once it has settled', async () => {
    const { viewport, swipe, current, status, emitted } = setup()
    viewport.element.scrollLeft = 80
    await viewport.trigger('scroll')
    expect(emitted()).toEqual([])
    await swipe(200)
    expect(current()).toBe('3 of 3: Attic')
    expect(status()).toBe('3 of 3: Attic')
    expect(emitted()).toEqual(['attic'])
    // Back where it was: not a change.
    await swipe(200)
    expect(emitted()).toEqual(['attic'])
  })

  it('does not take its own scrolling for a swipe', async () => {
    const { viewport, click, emitted } = setup()
    const targets: number[] = []
    vi.spyOn(viewport.element, 'scrollTo').mockImplementation(((
      options: ScrollToOptions,
    ) => {
      targets.push(options.left ?? 0)
    }) as typeof viewport.element.scrollTo)
    await click('next')
    await click('next')
    // The second press ends the first animation halfway.
    viewport.element.scrollLeft = 40
    await viewport.trigger('scroll')
    await viewport.trigger('scrollend')
    viewport.element.scrollLeft = 200
    await viewport.trigger('scroll')
    await viewport.trigger('scrollend')
    expect(new Set(targets)).toEqual(new Set([100, 200]))
    expect(emitted()).toEqual(['garden', 'attic'])
  })

  it('goes on once when the browser stops its scroll between two slides', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const { viewport, click, emitted } = setup()
    const scrollTo = vi
      .spyOn(viewport.element, 'scrollTo')
      .mockImplementation(() => undefined)
    await click('next')
    scrollTo.mockClear()
    // As Safari does when focus moves into the new slide.
    viewport.element.scrollLeft = 40
    await viewport.trigger('scroll')
    await viewport.trigger('scrollend')
    expect(scrollTo).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1000)
    // Not again and again where a slide is out of reach.
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({
      left: 100,
      behavior: 'smooth',
    })
    expect(emitted()).toEqual(['garden'])
  })

  it('turns around where the animation passes the slide to go back to', async () => {
    const { viewport, click } = setup({ defaultValue: 'attic' })
    await nextTick()
    const scrollTo = vi
      .spyOn(viewport.element, 'scrollTo')
      .mockImplementation(() => undefined)
    await click('previous')
    await click('previous')
    viewport.element.scrollLeft = 100
    await viewport.trigger('scroll')
    await click('next')
    expect(scrollTo).toHaveBeenLastCalledWith({
      left: 100,
      behavior: 'smooth',
    })
  })

  it('returns to the slide of a parent that ignores updates', async () => {
    const { viewport, swipe, click, current, status, emitted } = setup({
      modelValue: 'kitchen',
    })
    await swipe(100)
    expect(viewport.element.scrollLeft).toBe(0)
    await click('next')
    expect(emitted()).toEqual(['garden', 'garden'])
    expect(current()).toBe('1 of 3: Kitchen')
    expect(status()).toBe('')
  })

  it('is silent for a change by the app, and drops the old text', async () => {
    const { wrapper, click, current, status } = setup()
    await click('next')
    await wrapper.setProps({ modelValue: 'attic' })
    expect(current()).toBe('3 of 3: Attic')
    expect(status()).toBe('')
  })

  it('adopts a v-model that starts undefined', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper, click, current } = setup({ modelValue: undefined })
    await click('next')
    await wrapper.setProps({ modelValue: 'garden' })
    expect(current()).toBe('2 of 3: Garden')
    expect(warn).not.toHaveBeenCalled()
  })

  it('exposes the root and the buttons', async () => {
    const { wrapper, exposed, current } = setup()
    expect(exposed.element).toBe(wrapper.element)
    exposed.next()
    exposed.next()
    await nextTick()
    // The second call comes before the first one is drawn.
    expect(current()).toBe('2 of 3: Garden')
    exposed.previous()
    await nextTick()
    expect(current()).toBe('1 of 3: Kitchen')
  })

  it('replaces the texts', () => {
    const { wrapper } = setup({
      autoplay: 6000,
      messages: {
        next: 'Weiter',
        carousel: 'Karussell',
        position: (index, count, label) =>
          `${label} (${String(index)}/${String(count)})`,
      },
    })
    expect(wrapper.attributes('aria-roledescription')).toBe('Karussell')
    expect(wrapper.get('[data-part=next]').attributes('aria-label')).toBe(
      'Weiter',
    )
    expect(wrapper.get('[data-part=previous]').attributes('aria-label')).toBe(
      'Previous slide',
    )
    expect(wrapper.get('[role=group]').attributes('aria-label')).toBe(
      'Kitchen (1/3)',
    )
  })

  it('gives custom controls what the buttons use', async () => {
    let controls: GhostCarouselControls | undefined
    const { wrapper, current, status, emitted } = setup(
      {},
      {
        controls: (slotProps: GhostCarouselControls) => {
          controls = slotProps
          return h('i')
        },
      },
    )
    expect(wrapper.find('button').exists()).toBe(false)
    expect(controls).toMatchObject({
      index: 0,
      count: 3,
      canPrevious: false,
      canNext: true,
    })
    controls?.select('attic')
    await nextTick()
    expect(current()).toBe('3 of 3: Attic')
    expect(status()).toBe('3 of 3: Attic')
    expect(controls).toMatchObject({ index: 2, canNext: false })
    controls?.select('cellar')
    controls?.next()
    controls?.previous()
    await nextTick()
    expect(emitted()).toEqual(['attic', 'garden'])
  })
})

describe('GhostCarousel slides', () => {
  it('renders nothing without slides, and no controls for one', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const wrapper = mount(GhostCarousel, {
      props: { slides: [], autoplay: 6000 },
      attrs: { 'aria-label': 'Rooms' },
      slots: { slide: link },
    })
    mounted.push(wrapper)
    expect(wrapper.find('section').exists()).toBe(false)
    await wrapper.setProps({ slides: [kitchen] })
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.find('[data-part=controls]').exists()).toBe(false)
    expect(wrapper.get('[data-current]').text()).toBe('Kitchen')
    await wrapper.setProps({ slides: rooms })
    expect(wrapper.findAll('button')).toHaveLength(3)
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([undefined, 'garden'])(
    'keeps the current slide when slides are inserted and reordered (v-model: %s)',
    async (modelValue) => {
      const { wrapper, viewport, current, emitted } = setup({
        modelValue,
        defaultValue: 'garden',
      })
      await nextTick()
      expect(viewport.element.scrollLeft).toBe(100)
      const porch = { value: 'porch', label: 'Porch' }
      await wrapper.setProps({ slides: [porch, ...rooms] })
      await nextTick()
      expect(current()).toBe('3 of 4: Garden')
      expect(viewport.element.scrollLeft).toBe(200)
      expect(scrolls.at(-1)?.behavior).toBe('instant')
      await wrapper.setProps({ slides: [garden, attic, kitchen] })
      await nextTick()
      expect(current()).toBe('1 of 3: Garden')
      expect(viewport.element.scrollLeft).toBe(0)
      expect(emitted()).toEqual([])
    },
  )

  it('shows the slide that takes the place of a removed one', async () => {
    const { wrapper, click, current, emitted } = setup({
      defaultValue: 'garden',
    })
    await wrapper.setProps({ slides: [kitchen, attic] })
    expect(current()).toBe('2 of 2: Attic')
    await wrapper.setProps({ slides: [kitchen] })
    expect(current()).toBe('1 of 1: Kitchen')
    expect(emitted()).toEqual([])
    // The slide that is on screen stays when the old one is back.
    await wrapper.setProps({ slides: rooms })
    expect(current()).toBe('1 of 3: Kitchen')
    await click('next')
    expect(current()).toBe('2 of 3: Garden')
    expect(emitted()).toEqual(['garden'])
  })

  it('emits for the next action after a removal, also with a v-model', async () => {
    const { wrapper, click, current, emitted } = setup({
      modelValue: 'kitchen',
    })
    await wrapper.setProps({ slides: [garden, attic] })
    expect(current()).toBe('1 of 2: Garden')
    await click('next')
    expect(emitted()).toEqual(['attic'])
  })

  it('shows the first slide for a value that matches none, until it does', async () => {
    const { wrapper, current } = setup({ modelValue: 'porch' })
    expect(current()).toBe('1 of 3: Kitchen')
    await wrapper.setProps({
      slides: [...rooms, { value: 'porch', label: 'Porch' }],
    })
    expect(current()).toBe('4 of 4: Porch')
  })
})

describe('GhostCarousel autoplay', () => {
  const playing = (wrapper: { attributes: (name: string) => unknown }) =>
    wrapper.attributes('data-playing') === ''
  const advance = (milliseconds: number): Promise<unknown> =>
    vi.advanceTimersByTimeAsync(milliseconds)

  function setupPlayer(props: Partial<GhostCarouselProps> = {}) {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    return setup({ autoplay: 6000, loop: true, ...props })
  }

  it('advances without a word, and shows a pause button first', async () => {
    const { wrapper, current, status, emitted } = setupPlayer()
    await nextTick()
    const play = wrapper.get('[data-part=controls]').element.firstElementChild
    expect(play?.getAttribute('aria-label')).toBe('Pause slides')
    await advance(5999)
    expect(current()).toBe('1 of 3: Kitchen')
    await advance(1)
    expect(current()).toBe('2 of 3: Garden')
    await advance(12000)
    expect(emitted()).toEqual(['garden', 'attic', 'kitchen'])
    expect(status()).toBe('')
  })

  it('pauses and plays with its button', async () => {
    const { wrapper, click, current } = setupPlayer()
    await nextTick()
    await click('play')
    expect(playing(wrapper)).toBe(false)
    expect(wrapper.get('[data-part=play]').attributes('aria-label')).toBe(
      'Play slides',
    )
    await advance(20000)
    expect(current()).toBe('1 of 3: Kitchen')
    await click('play')
    await advance(6000)
    expect(current()).toBe('2 of 3: Garden')
  })

  it('waits for the pointer and for a hidden page, and still says Pause', async () => {
    const { wrapper, current } = setupPlayer()
    await nextTick()
    await wrapper.trigger('pointerenter')
    await advance(20000)
    expect(current()).toBe('1 of 3: Kitchen')
    expect(playing(wrapper)).toBe(true)
    await wrapper.trigger('pointerleave')

    const visibility = vi.spyOn(document, 'visibilityState', 'get')
    visibility.mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    await advance(20000)
    expect(current()).toBe('1 of 3: Kitchen')
    visibility.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    await nextTick()
    await advance(6000)
    expect(current()).toBe('2 of 3: Garden')
  })

  it('stops for good for a button, a swipe and focus in a slide', async () => {
    for (const act of [
      (carousel: ReturnType<typeof setup>) => carousel.click('next'),
      (carousel: ReturnType<typeof setup>) => carousel.swipe(200),
      // Too short to leave the slide.
      (carousel: ReturnType<typeof setup>) => carousel.swipe(0),
      (carousel: ReturnType<typeof setup>) => {
        carousel.wrapper.get<HTMLElement>('#kitchen').element.focus()
        return nextTick()
      },
      (carousel: ReturnType<typeof setup>) => {
        carousel.exposed.next()
        return nextTick()
      },
    ]) {
      const carousel = setupPlayer()
      await nextTick()
      expect(playing(carousel.wrapper)).toBe(true)
      await act(carousel)
      const now = carousel.current()
      expect(playing(carousel.wrapper)).toBe(false)
      await advance(20000)
      expect(carousel.current()).toBe(now)
      carousel.wrapper.unmount()
    }
  })

  it('stops for a swipe that follows one the app overtook', async () => {
    const { wrapper, viewport, click, current, swipe } = setupPlayer({
      modelValue: 'kitchen',
    })
    await nextTick()
    await viewport.trigger('touchstart')
    viewport.element.scrollLeft = 30
    await viewport.trigger('scroll')
    await wrapper.setProps({ modelValue: 'garden' })
    await nextTick()
    await viewport.trigger('touchend')
    await advance(200)
    expect(current()).toBe('2 of 3: Garden')

    await click('play')
    expect(playing(wrapper)).toBe(true)
    await swipe(100)
    expect(playing(wrapper)).toBe(false)
  })

  it('stops at the last slide without loop, and plays from the first', async () => {
    const { wrapper, click, current } = setupPlayer({ loop: false })
    await nextTick()
    await advance(12000)
    expect(current()).toBe('3 of 3: Attic')
    expect(playing(wrapper)).toBe(false)
    await click('play')
    expect(current()).toBe('1 of 3: Kitchen')
    expect(playing(wrapper)).toBe(true)
    await advance(6000)
    expect(current()).toBe('2 of 3: Garden')
  })

  it('never starts by itself under reduced motion', async () => {
    isMotionReduced = true
    const { wrapper, click, current } = setupPlayer()
    await nextTick()
    await advance(20000)
    expect(current()).toBe('1 of 3: Kitchen')
    await click('play')
    await advance(6000)
    expect(current()).toBe('2 of 3: Garden')
    expect(scrolls.at(-1)?.behavior).toBe('instant')
    expect(playing(wrapper)).toBe(true)
  })

  it('starts and ends with the prop, and leaves no timer behind', async () => {
    const { wrapper, current } = setupPlayer({ autoplay: false })
    expect(wrapper.find('[data-part=play]').exists()).toBe(false)
    await wrapper.setProps({ autoplay: 5000 })
    await nextTick()
    await advance(5000)
    expect(current()).toBe('2 of 3: Garden')
    await wrapper.setProps({ autoplay: false })
    await advance(20000)
    expect(current()).toBe('2 of 3: Garden')
    await wrapper.setProps({ autoplay: 5000 })
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('GhostCarousel focus, diagnostics and server', () => {
  const focus = (id: string): void => document.getElementById(id)?.focus()

  it('moves focus from a slide that goes to the next button', async () => {
    const { wrapper } = setup({ modelValue: 'kitchen' })
    focus('kitchen')
    await wrapper.setProps({ modelValue: 'garden' })
    await nextTick()
    expect(document.activeElement?.getAttribute('data-part')).toBe('next')

    focus('garden')
    await wrapper.setProps({ slides: [kitchen, attic] })
    await nextTick()
    expect(document.activeElement?.getAttribute('data-part')).toBe('next')

    focus('attic')
    await wrapper.setProps({ slides: [kitchen] })
    await nextTick()
    expect(document.activeElement).toBe(wrapper.element)
  })

  it('moves it to the root when the app has its own controls', async () => {
    const { wrapper, swipe } = setup({}, { controls: () => h('i') })
    focus('kitchen')
    await swipe(100)
    await nextTick()
    expect(document.activeElement).toBe(wrapper.element)
  })

  it('leaves focus outside the slides alone', async () => {
    const { wrapper } = setup({ modelValue: 'kitchen' })
    const button = wrapper.get<HTMLElement>('[data-part=previous]').element
    button.focus()
    await wrapper.setProps({ modelValue: 'garden' })
    await nextTick()
    expect(document.activeElement).toBe(button)
  })

  it('reports repeated values, a short autoplay and a missing name', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const wrapper = mount(GhostCarousel, {
      props: { slides: [...rooms, kitchen], autoplay: 1000 },
      slots: { slide: link },
    })
    mounted.push(wrapper)
    await nextTick()
    expect(wrapper.findAll('[role=group]')).toHaveLength(3)
    const messages = warn.mock.calls.map(([message]) => String(message)).join()
    expect(warn).toHaveBeenCalledTimes(3)
    expect(messages).toContain('GHOST219')
    expect(messages).toContain('GHOST220')
    expect(messages).toContain('GHOST221')
  })

  it('renders every slide on the server and hydrates', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const App = {
      render: () =>
        h(
          GhostCarousel,
          {
            slides: rooms,
            modelValue: 'garden',
            autoplay: 6000,
            'aria-label': 'Rooms',
          },
          { slide: link },
        ),
    }
    const html = await renderToString(createSSRApp(App))
    expect(html.match(/role="group"/g)).toHaveLength(3)
    expect(html).not.toContain('data-playing')
    const host = document.createElement('div')
    host.innerHTML = html
    const app = createSSRApp(App)
    app.mount(host)
    await nextTick()
    expect(host.querySelector('[data-part=viewport]')?.scrollLeft).toBe(100)
    expect(host.querySelector('[data-playing]')).not.toBeNull()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
  })
})
