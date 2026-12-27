import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import type {
  GhostScrollAreaExposed,
  GhostScrollAreaOrientation,
} from './ghost-scroll-area'
import GhostScrollArea from './GhostScrollArea.vue'
import { useGhostScrollArea } from './use-ghost-scroll-area'

/*
 * jsdom has no layout. Each root gets a small scroll model: scrollHeight and
 * clientHeight are test-controlled, scrollTop clamps like a browser, and
 * scrollTo records its behavior. ResizeObserver and animation frames are
 * driven by hand so the tests decide exactly when observers and frames run.
 */

interface Layout {
  scrollHeight: number
  clientHeight: number
  scrollTop: number
}

const layouts = new WeakMap<HTMLElement, Layout>()
const scrollToCalls: { top: number; behavior: ScrollBehavior | undefined }[] =
  []

function maxTop(layout: Layout): number {
  return Math.max(0, layout.scrollHeight - layout.clientHeight)
}

/** Layout for a scroll root, created on first read with the pending metrics. */
function layoutFor(el: Element): Layout | undefined {
  if (!el.classList.contains('ghost-scroll-area')) return undefined
  let layout = layouts.get(el as HTMLElement)
  if (!layout) {
    layout = {
      scrollHeight: 1000,
      clientHeight: 200,
      scrollTop: 0,
      ...pendingLayout.value,
    }
    layouts.set(el as HTMLElement, layout)
  }
  return layout
}

const LAYOUT_PROPERTIES = [
  'scrollHeight',
  'clientHeight',
  'scrollWidth',
  'clientWidth',
  'scrollTop',
  'scrollTo',
] as const

/**
 * Replaces the layout properties on Element.prototype. Scroll roots read the
 * fake model; every other element keeps jsdom's zero layout.
 */
function installLayoutModel(): () => void {
  const saved = LAYOUT_PROPERTIES.map(
    (name) =>
      [name, Object.getOwnPropertyDescriptor(Element.prototype, name)] as const,
  )
  const metric = (name: 'scrollHeight' | 'clientHeight', fallback: number) => ({
    configurable: true,
    get(this: Element): number {
      return layoutFor(this)?.[name] ?? fallback
    },
  })
  Object.defineProperties(Element.prototype, {
    scrollHeight: metric('scrollHeight', 0),
    clientHeight: metric('clientHeight', 0),
    scrollWidth: { configurable: true, get: () => 100 },
    clientWidth: { configurable: true, get: () => 100 },
    scrollTop: {
      configurable: true,
      get(this: Element): number {
        return layoutFor(this)?.scrollTop ?? 0
      },
      set(this: Element, value: number) {
        const layout = layoutFor(this)
        if (layout) {
          layout.scrollTop = Math.min(Math.max(0, value), maxTop(layout))
        }
      },
    },
    scrollTo: {
      configurable: true,
      writable: true,
      value(this: Element, options: ScrollToOptions) {
        scrollToCalls.push({
          top: options.top ?? 0,
          behavior: options.behavior,
        })
        // A smooth scroll animates later; tests dispatch its scroll events.
        if (options.behavior !== 'smooth') {
          this.scrollTop = options.top ?? 0
        }
      },
    },
  })
  return () => {
    for (const [name, descriptor] of saved) {
      if (descriptor) {
        Object.defineProperty(Element.prototype, name, descriptor)
      } else {
        Reflect.deleteProperty(Element.prototype, name)
      }
    }
  }
}

/** Decides whether `:focus-visible` matches, which jsdom cannot tell. */
function stubFocusVisible(element: Element, focusVisible: boolean): void {
  Object.defineProperty(element, 'matches', {
    configurable: true,
    value: (selector: string) =>
      selector === ':focus-visible'
        ? focusVisible
        : Element.prototype.matches.call(element, selector),
  })
}

/** Applies the browser's clamp after content shrinks. */
function clamp(el: HTMLElement): void {
  const layout = layouts.get(el)
  if (layout) layout.scrollTop = Math.min(layout.scrollTop, maxTop(layout))
}

const STICK_EVENTS = [
  'scroll',
  'wheel',
  'keydown',
  'touchstart',
  'pointerdown',
] as const

const pendingLayout: { value: Partial<Layout> } = { value: {} }

let frames: FrameRequestCallback[] = []
let frameId = 0
const resizeCallbacks = new Set<ResizeObserverCallback>()

class FakeResizeObserver {
  callback: ResizeObserverCallback
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
    resizeCallbacks.add(callback)
  }
  observe(): void {
    // Observation is driven by observeResize().
  }
  unobserve(): void {
    // Observation is driven by observeResize().
  }
  disconnect(): void {
    resizeCallbacks.delete(this.callback)
  }
}

/** Runs every ResizeObserver callback, as after a layout change. */
function observeResize(): void {
  for (const callback of [...resizeCallbacks]) {
    callback([], {} as ResizeObserver)
  }
}

/** Runs one animation frame. */
function flushFrame(): void {
  const current = frames
  frames = []
  for (const callback of current) callback(performance.now())
}

function scroll(el: HTMLElement, top: number): void {
  el.scrollTop = top
  el.dispatchEvent(new Event('scroll'))
}

function grow(el: HTMLElement, by = 100): void {
  const layout = layouts.get(el)
  if (!layout) throw new Error('no layout')
  layout.scrollHeight += by
}

function distance(el: HTMLElement): number {
  return el.scrollHeight - el.clientHeight - el.scrollTop
}

interface MountOptions {
  stickToBottom?: boolean
  stuck?: boolean
  orientation?: GhostScrollAreaOrientation
  layout?: Partial<Layout>
  attrs?: Record<string, unknown>
}

function mountArea(options: MountOptions = {}) {
  pendingLayout.value = options.layout ?? {}
  const wrapper = mount(GhostScrollArea, {
    props: {
      stickToBottom: options.stickToBottom ?? true,
      ...(options.stuck === undefined ? {} : { stuck: options.stuck }),
      ...(options.orientation ? { orientation: options.orientation } : {}),
      label: 'Log',
    },
    attrs: options.attrs ?? {},
    slots: {
      default: () =>
        h('ol', [
          h('li', [h('button', { type: 'button', id: 'early' }, 'Copy')]),
          h('li', 'Line'),
        ]),
    },
    attachTo: document.body,
  })
  const root = wrapper.element as HTMLElement
  return { wrapper, root }
}

function stuckEvents(events: unknown[][] | undefined): boolean[] {
  return (events ?? []).map((args) => args[0] as boolean)
}

let restoreLayout: (() => void) | undefined

beforeEach(() => {
  frames = []
  frameId = 0
  resizeCallbacks.clear()
  scrollToCalls.length = 0
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback)
    frameId += 1
    return frameId
  })
  vi.stubGlobal('cancelAnimationFrame', () => undefined)
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false }) as unknown as MediaQueryList),
  )
  restoreLayout = installLayoutModel()
})

afterEach(() => {
  restoreLayout?.()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('GhostScrollArea stickToBottom', () => {
  describe('ST1 opt-in', () => {
    it('adds no listeners, no data-stuck, and never emits when off', () => {
      const add = vi.spyOn(HTMLElement.prototype, 'addEventListener')
      const typesOn = (el: HTMLElement): string[] =>
        add.mock.calls
          .filter((_, index) => add.mock.contexts[index] === el)
          .map(([type]) => type)
          .filter((type) => (STICK_EVENTS as readonly string[]).includes(type))
      const { wrapper, root } = mountArea({ stickToBottom: false })
      const on = mountArea({ stickToBottom: true })
      // jsdom registers its own handlers on every element; compare only the
      // stick-to-bottom event types against an instance that opts in.
      for (const type of STICK_EVENTS) {
        const count = (el: HTMLElement): number =>
          typesOn(el).filter((entry) => entry === type).length
        expect(count(on.root)).toBe(count(root) + 1)
      }
      on.wrapper.unmount()
      expect(root.hasAttribute('data-stuck')).toBe(false)
      expect(root.scrollTop).toBe(0)

      scroll(root, 300)
      grow(root)
      observeResize()
      expect(root.scrollTop).toBe(300)
      expect(wrapper.emitted('update:stuck')).toBeUndefined()

      // scrollToBottom still works without stickToBottom.
      ;(wrapper.vm as unknown as GhostScrollAreaExposed).scrollToBottom()
      expect(distance(root)).toBe(0)
      expect(wrapper.emitted('update:stuck')).toBeUndefined()
    })

    it('ignores horizontal orientation with one development warning per instance', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { wrapper, root } = mountArea({ orientation: 'horizontal' })
      expect(root.hasAttribute('data-stuck')).toBe(false)
      expect(root.scrollTop).toBe(0)
      expect(warn).toHaveBeenCalledTimes(1)
      expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST028')

      await wrapper.setProps({ stickToBottom: false })
      await wrapper.setProps({ stickToBottom: true })
      expect(warn).toHaveBeenCalledTimes(1)
    })
  })

  it('ST3 scrolls to the bottom in the mount hook without emitting', () => {
    const { wrapper, root } = mountArea()
    expect(distance(root)).toBe(0)
    expect(root.getAttribute('data-stuck')).toBe('true')
    expect(scrollToCalls).toEqual([{ top: 800, behavior: 'instant' }])
    expect(wrapper.emitted('update:stuck')).toBeUndefined()
  })

  it('does not scroll on mount when the controlled state is false', () => {
    const { root } = mountArea({ stuck: false })
    expect(root.scrollTop).toBe(0)
    expect(root.getAttribute('data-stuck')).toBe('false')
  })

  describe('ST4 follow', () => {
    it('follows content growth inside the ResizeObserver callback', () => {
      const { root } = mountArea()
      grow(root, 150)
      observeResize()
      expect(distance(root)).toBe(0)
      expect(scrollToCalls.every((call) => call.behavior === 'instant')).toBe(
        true,
      )
    })

    it('follows when the root itself shrinks', () => {
      const { root } = mountArea()
      const layout = layouts.get(root)
      if (!layout) throw new Error('no layout')
      layout.clientHeight = 120
      observeResize()
      expect(distance(root)).toBe(0)
    })

    it('follows text placed directly in the root on the backstop frame', async () => {
      const { root } = mountArea()
      grow(root, 40)
      root.append(document.createTextNode('direct text'))
      await Promise.resolve()
      expect(distance(root)).toBe(40)
      flushFrame()
      expect(distance(root)).toBe(0)
    })

    it('follows growth inside a display: contents child on the backstop frame', async () => {
      const { root } = mountArea()
      const contents = document.createElement('div')
      contents.style.display = 'contents'
      root.append(contents)
      await Promise.resolve()
      flushFrame()
      grow(root, 60)
      contents.append(document.createElement('p'))
      await Promise.resolve()
      flushFrame()
      expect(distance(root)).toBe(0)
    })

    it('does not move focus or emit while following', () => {
      const { wrapper, root } = mountArea()
      const button = root.querySelector('button')
      if (!button) throw new Error('no button')
      // Pointer focus: jsdom would otherwise report :focus-visible (ST6).
      stubFocusVisible(button, false)
      button.focus()
      grow(root)
      observeResize()
      expect(document.activeElement).toBe(button)
      expect(wrapper.emitted('update:stuck')).toBeUndefined()
    })
  })

  describe('ST5 release when the reader scrolls up', () => {
    it('holds on wheel up and releases on the upward scroll', async () => {
      const { wrapper, root } = mountArea()
      root.dispatchEvent(new WheelEvent('wheel', { deltaY: -40 }))
      // Content arriving before the browser scrolls cannot snap back.
      grow(root)
      observeResize()
      expect(root.scrollTop).toBe(800)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([])

      scroll(root, 760)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])
      await nextTick()
      expect(root.getAttribute('data-stuck')).toBe('false')

      grow(root)
      observeResize()
      flushFrame()
      flushFrame()
      expect(root.scrollTop).toBe(760)
    })

    it.each([
      ['ArrowUp', false],
      ['PageUp', false],
      ['Home', false],
      [' ', true],
    ])('holds for %s (shift %s) on the focused root', (key, shiftKey) => {
      const { wrapper, root } = mountArea()
      root.dispatchEvent(
        new KeyboardEvent('keydown', { key, shiftKey, bubbles: true }),
      )
      grow(root)
      observeResize()
      expect(root.scrollTop).toBe(800)
      scroll(root, 700)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])
    })

    it('ends the hold after two frames without an upward scroll and follows', () => {
      const { wrapper, root } = mountArea()
      root.dispatchEvent(new WheelEvent('wheel', { deltaY: -40 }))
      grow(root)
      observeResize()
      expect(distance(root)).toBe(100)
      flushFrame()
      expect(distance(root)).toBe(100)
      flushFrame()
      expect(distance(root)).toBe(0)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([])
      expect(root.getAttribute('data-stuck')).toBe('true')
    })

    it('treats a wheel over a nested scroller as a hold that expires', () => {
      const { wrapper, root } = mountArea()
      const nested = root.querySelector('li')
      nested?.dispatchEvent(
        new WheelEvent('wheel', { deltaY: -40, bubbles: true }),
      )
      flushFrame()
      flushFrame()
      grow(root)
      observeResize()
      expect(distance(root)).toBe(0)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([])
    })

    it('starts no hold for Ctrl+wheel zoom', () => {
      const { root } = mountArea()
      root.dispatchEvent(
        new WheelEvent('wheel', { deltaY: -40, ctrlKey: true }),
      )
      grow(root)
      observeResize()
      expect(distance(root)).toBe(0)
    })

    it('does not release or re-engage from the scroll event of its own write after a hold', () => {
      const { wrapper, root } = mountArea()
      root.dispatchEvent(new WheelEvent('wheel', { deltaY: -40 }))
      grow(root)
      observeResize()
      flushFrame()
      flushFrame()
      // The scroll event queued by the follow write arrives late.
      root.dispatchEvent(new Event('scroll'))
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([])
    })

    it('ignores keys on a focused descendant and scrolls that move down', () => {
      const { wrapper, root } = mountArea()
      const button = root.querySelector('button')
      button?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
      )
      grow(root)
      observeResize()
      expect(distance(root)).toBe(0)

      // Released by an earlier upward scroll; a downward one does not touch it.
      scroll(root, 500)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])
      scroll(root, 600)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])
    })

    it('never prevents default on the events it observes', () => {
      const { root } = mountArea()
      const wheel = new WheelEvent('wheel', { deltaY: -40, cancelable: true })
      root.dispatchEvent(wheel)
      const key = new KeyboardEvent('keydown', {
        key: 'PageUp',
        cancelable: true,
      })
      root.dispatchEvent(key)
      expect(wheel.defaultPrevented).toBe(false)
      expect(key.defaultPrevented).toBe(false)
    })
  })

  describe('ST6 keyboard focus', () => {
    function stubFocusGeometry(
      root: HTMLElement,
      button: HTMLElement,
      focusVisible: boolean,
    ): void {
      root.getBoundingClientRect = () => new DOMRect(0, 0, 300, 200)
      button.getBoundingClientRect = () => new DOMRect(0, 20, 80, 24)
      stubFocusVisible(button, focusVisible)
    }

    it('releases instead of scrolling a keyboard-focused descendant out of view', () => {
      const { wrapper, root } = mountArea()
      const button = root.querySelector('button')
      if (!button) throw new Error('no button')
      stubFocusGeometry(root, button, true)
      button.focus()
      grow(root, 100)
      observeResize()
      expect(root.scrollTop).toBe(800)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])
      expect(document.activeElement).toBe(button)
    })

    it('keeps following for pointer focus', () => {
      const { wrapper, root } = mountArea()
      const button = root.querySelector('button')
      if (!button) throw new Error('no button')
      stubFocusGeometry(root, button, false)
      button.focus()
      grow(root, 100)
      observeResize()
      expect(distance(root)).toBe(0)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([])
    })

    it('keeps following when the focused descendant stays partly visible', () => {
      const { wrapper, root } = mountArea()
      const button = root.querySelector('button')
      if (!button) throw new Error('no button')
      stubFocusGeometry(root, button, true)
      button.focus()
      grow(root, 10)
      observeResize()
      expect(distance(root)).toBe(0)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([])
    })
  })

  describe('ST7 re-engage at the bottom', () => {
    it('re-engages within 2px and not at 3px', () => {
      const { wrapper, root } = mountArea()
      scroll(root, 400)
      scroll(root, 797)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])
      scroll(root, 798)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([
        false,
        true,
      ])
      expect(root.getAttribute('data-stuck')).toBe('true')
      grow(root)
      observeResize()
      expect(distance(root)).toBe(0)
    })
  })

  describe('ST8 return on request', () => {
    it('scrollToBottom sets and emits stuck only when it changes', () => {
      const { wrapper, root } = mountArea()
      const area = wrapper.vm as unknown as GhostScrollAreaExposed
      area.scrollToBottom()
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([])
      scroll(root, 100)
      area.scrollToBottom()
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([
        false,
        true,
      ])
      expect(distance(root)).toBe(0)
      expect(scrollToCalls.at(-1)?.behavior).toBe('instant')
    })

    it('animates smooth returns and does not release on the way down', () => {
      const { wrapper, root } = mountArea()
      scroll(root, 100)
      ;(wrapper.vm as unknown as GhostScrollAreaExposed).scrollToBottom({
        behavior: 'smooth',
      })
      expect(scrollToCalls.at(-1)).toEqual({ top: 800, behavior: 'smooth' })
      scroll(root, 400)
      scroll(root, 700)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([
        false,
        true,
      ])
      // Content during the animation follows instantly to the new bottom.
      grow(root)
      observeResize()
      expect(distance(root)).toBe(0)
    })

    describe('while the browser still animates an upward scroll', () => {
      let now = 0
      /** Scrolls up, waits, then returns with a consumer write of `true`. */
      async function returnAfter(pause: number) {
        now = 1000
        vi.spyOn(performance, 'now').mockImplementation(() => now)
        const area = mountArea({ stuck: true })
        scroll(area.root, 700)
        await area.wrapper.setProps({ stuck: false })
        now += pause
        await area.wrapper.setProps({ stuck: true })
        expect(area.root.scrollTop).toBe(800)
        return area
      }

      it('undoes the rest of that scroll', async () => {
        const { wrapper, root } = await returnAfter(16)
        for (const top of [600, 750, 790]) {
          now += 16
          scroll(root, top)
          expect(root.scrollTop).toBe(800)
        }
        expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])

        // Later, an upward scroll without input counts as the reader's again.
        now += 400
        scroll(root, 700)
        expect(root.scrollTop).toBe(700)
        expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([
          false,
          false,
        ])
      })

      it('does the same for scrollToBottom', () => {
        now = 1000
        vi.spyOn(performance, 'now').mockImplementation(() => now)
        const { wrapper, root } = mountArea()
        scroll(root, 700)
        ;(wrapper.vm as unknown as GhostScrollAreaExposed).scrollToBottom()
        scroll(root, 600)
        expect(root.scrollTop).toBe(800)
        expect(root.getAttribute('data-stuck')).toBe('true')
      })

      it('undoes a key scroll that has not moved the view yet', () => {
        now = 1000
        vi.spyOn(performance, 'now').mockImplementation(() => now)
        const { wrapper, root } = mountArea()
        scroll(root, 700)
        now += 1000
        root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }))
        ;(wrapper.vm as unknown as GhostScrollAreaExposed).scrollToBottom()
        scroll(root, 600)
        expect(root.scrollTop).toBe(800)
        expect(root.getAttribute('data-stuck')).toBe('true')
      })

      it.each([
        new KeyboardEvent('keydown', { key: 'Home' }),
        new WheelEvent('wheel', { deltaY: -10 }),
        new Event('touchstart'),
        new MouseEvent('pointerdown'),
      ])('releases at once after new input: $type', async (input) => {
        const { wrapper, root } = await returnAfter(16)
        root.dispatchEvent(input)
        scroll(root, 600)
        expect(root.scrollTop).toBe(600)
        expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([
          false,
          false,
        ])
      })

      it('releases for a scripted scroll after a return from rest', async () => {
        const { wrapper, root } = await returnAfter(250)
        scroll(root, 600)
        expect(root.scrollTop).toBe(600)
        expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([
          false,
          false,
        ])
      })
    })

    it('falls back to an instant return under reduced motion (ST12)', () => {
      vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: true }) as unknown as MediaQueryList),
      )
      const { wrapper, root } = mountArea()
      scroll(root, 100)
      ;(wrapper.vm as unknown as GhostScrollAreaExposed).scrollToBottom({
        behavior: 'smooth',
      })
      expect(scrollToCalls.at(-1)?.behavior).toBe('instant')
      expect(distance(root)).toBe(0)
    })

    it('is a no-op after unmount', () => {
      const { wrapper } = mountArea()
      const area = wrapper.vm as unknown as GhostScrollAreaExposed
      wrapper.unmount()
      scrollToCalls.length = 0
      area.scrollToBottom()
      expect(scrollToCalls).toEqual([])
    })
  })

  describe('controlled v-model:stuck', () => {
    it('scrolls on a consumer true and leaves the position on false', async () => {
      const { wrapper, root } = mountArea({ stuck: true })
      await wrapper.setProps({ stuck: false })
      expect(root.getAttribute('data-stuck')).toBe('false')
      expect(root.scrollTop).toBe(800)
      grow(root)
      observeResize()
      expect(root.scrollTop).toBe(800)

      await wrapper.setProps({ stuck: true })
      expect(distance(root)).toBe(0)
      expect(root.getAttribute('data-stuck')).toBe('true')
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([])
    })

    it('does not cut a smooth return short when the parent echoes true', async () => {
      const { wrapper, root } = mountArea({ stuck: false })
      ;(wrapper.vm as unknown as GhostScrollAreaExposed).scrollToBottom({
        behavior: 'smooth',
      })
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([true])
      const calls = scrollToCalls.length
      await wrapper.setProps({ stuck: true })
      expect(scrollToCalls.length).toBe(calls)
      expect(root.scrollTop).toBe(0)
    })

    it('honors a later true after the consumer ignored an emitted true and the reader released', async () => {
      const { wrapper, root } = mountArea({ stuck: false })
      scroll(root, 500)
      scroll(root, 799)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([true])
      // Parent ignores it; the prop stays false. The reader scrolls up again.
      scroll(root, 300)
      await wrapper.setProps({ stuck: true })
      expect(distance(root)).toBe(0)
    })

    it('keeps following when the parent ignores a release', async () => {
      const { wrapper, root } = mountArea({ stuck: true })
      scroll(root, 300)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])
      await nextTick()
      grow(root)
      observeResize()
      expect(distance(root)).toBe(0)
    })
  })

  describe('ST9 pointer and touch suspension', () => {
    it('pauses on pointerdown and catches up on a window pointerup outside the root', () => {
      const { root } = mountArea()
      root.querySelector('button')?.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          isPrimary: true,
          button: 0,
          pointerId: 1,
        }),
      )
      grow(root)
      observeResize()
      expect(distance(root)).toBe(100)
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2 }))
      expect(distance(root)).toBe(100)
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }))
      expect(distance(root)).toBe(0)
    })

    it('releases on an upward scroll while suspended and re-engages at the bottom on lift', () => {
      const { wrapper, root } = mountArea()
      root.dispatchEvent(new TouchEvent('touchstart', { touches: [] }))
      scroll(root, 500)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])
      // ST7 waits during a suspension.
      scroll(root, 800)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])
      window.dispatchEvent(new TouchEvent('touchend', { touches: [] }))
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([
        false,
        true,
      ])
    })

    it('stays released when the touch ends away from the bottom', () => {
      const { wrapper, root } = mountArea()
      root.dispatchEvent(new TouchEvent('touchstart', { touches: [] }))
      scroll(root, 500)
      window.dispatchEvent(new TouchEvent('touchend', { touches: [] }))
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])
      expect(root.scrollTop).toBe(500)
    })

    it('ends a touch suspension whose target was removed', () => {
      const { root } = mountArea()
      const item = root.querySelector('li')
      item?.dispatchEvent(
        new TouchEvent('touchstart', { bubbles: true, touches: [] }),
      )
      item?.remove()
      grow(root)
      observeResize()
      expect(distance(root)).toBe(100)
      window.dispatchEvent(new TouchEvent('touchcancel', { touches: [] }))
      expect(distance(root)).toBe(0)
    })

    it('ignores non-primary buttons', () => {
      const { root } = mountArea()
      root.dispatchEvent(
        new PointerEvent('pointerdown', { isPrimary: true, button: 2 }),
      )
      grow(root)
      observeResize()
      expect(distance(root)).toBe(0)
    })

    it('removes window listeners when unmounted mid-press', () => {
      const remove = vi.spyOn(window, 'removeEventListener')
      const { wrapper, root } = mountArea()
      root.dispatchEvent(
        new PointerEvent('pointerdown', { isPrimary: true, button: 0 }),
      )
      root.dispatchEvent(new TouchEvent('touchstart', { touches: [] }))
      wrapper.unmount()
      const types = remove.mock.calls.map(([type]) => type)
      expect(types).toEqual(
        expect.arrayContaining([
          'pointerup',
          'pointercancel',
          'touchend',
          'touchcancel',
        ]),
      )
    })
  })

  describe('ST10 shrinking content', () => {
    it('does not release when a shrink clamp and growth land in one frame', () => {
      const { wrapper, root } = mountArea()
      const layout = layouts.get(root)
      if (!layout) throw new Error('no layout')
      layout.scrollHeight = 700
      clamp(root)
      observeResize()
      grow(root, 300)
      observeResize()
      root.dispatchEvent(new Event('scroll'))
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([])
      expect(distance(root)).toBe(0)
    })

    it('stays stuck when a shrink clamp and regrowth reach only the backstop', async () => {
      const { wrapper, root } = mountArea()
      expect(root.scrollTop).toBe(800)
      const layout = layouts.get(root)
      if (!layout) throw new Error('no layout')
      // No ResizeObserver delivery: the content shrinks (the browser clamps
      // scrollTop), then grows back below its previous height in one frame.
      layout.scrollHeight = 700
      clamp(root)
      layout.scrollHeight = 900
      root.append(document.createTextNode('regrown'))
      await Promise.resolve()
      flushFrame()
      expect(distance(root)).toBe(0)
      // The clamp's queued scroll event arrives after the backstop.
      root.dispatchEvent(new Event('scroll'))
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([])
      await nextTick()
      expect(root.getAttribute('data-stuck')).toBe('true')
    })

    it('keeps an initial controlled false when the content fits', async () => {
      const { wrapper, root } = mountArea({
        stuck: false,
        layout: { scrollHeight: 150, clientHeight: 200 },
      })
      observeResize()
      flushFrame()
      observeResize()
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([])
      await nextTick()
      expect(root.getAttribute('data-stuck')).toBe('false')
    })

    it('keeps a consumer pause at the bottom through an unrelated resize', async () => {
      const { wrapper, root } = mountArea({ stuck: true })
      await wrapper.setProps({ stuck: false })
      expect(distance(root)).toBe(0)
      // A resize that neither shrinks the content nor clamps scrollTop.
      observeResize()
      flushFrame()
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([])
      expect(root.getAttribute('data-stuck')).toBe('false')
      grow(root)
      observeResize()
      expect(distance(root)).toBe(100)
    })

    it('re-engages a consumer-paused view when content shrinks and clamps it to the bottom', async () => {
      const { wrapper, root } = mountArea({ stuck: true })
      await wrapper.setProps({ stuck: false })
      scroll(root, 600)
      const layout = layouts.get(root)
      if (!layout) throw new Error('no layout')
      layout.scrollHeight = 700
      clamp(root)
      observeResize()
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([true])
    })

    it('re-engages a released view clamped to the bottom and follows later growth', () => {
      const { wrapper, root } = mountArea()
      scroll(root, 600)
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])
      const layout = layouts.get(root)
      if (!layout) throw new Error('no layout')
      layout.scrollHeight = 700
      clamp(root)
      observeResize()
      expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([
        false,
        true,
      ])
      root.dispatchEvent(new Event('scroll'))
      grow(root)
      observeResize()
      expect(distance(root)).toBe(0)
    })
  })

  it('turning stickToBottom off removes data-stuck, and on again returns to the bottom', async () => {
    const { wrapper, root } = mountArea()
    await wrapper.setProps({ stickToBottom: false })
    expect(root.hasAttribute('data-stuck')).toBe(false)
    scroll(root, 100)
    grow(root)
    observeResize()
    expect(root.scrollTop).toBe(100)
    await wrapper.setProps({ stickToBottom: true })
    expect(distance(root)).toBe(0)
    expect(wrapper.emitted('update:stuck')).toBeUndefined()
  })

  it('removes its root listeners on unmount', () => {
    const remove = vi.spyOn(HTMLElement.prototype, 'removeEventListener')
    const { wrapper, root } = mountArea()
    wrapper.unmount()
    const types = remove.mock.calls
      .filter((_, index) => remove.mock.contexts[index] === root)
      .map(([type]) => type)
    expect(types).toEqual(expect.arrayContaining([...STICK_EVENTS]))
  })

  it('still calls consumer scroll, wheel, and keydown listeners', () => {
    const onScroll = vi.fn()
    const onWheel = vi.fn()
    const onKeydown = vi.fn()
    const { wrapper, root } = mountArea({
      attrs: { onScroll, onWheel, onKeydown },
    })
    root.dispatchEvent(new WheelEvent('wheel', { deltaY: -40 }))
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }))
    scroll(root, 300)
    expect(onScroll).toHaveBeenCalledTimes(1)
    expect(onWheel).toHaveBeenCalledTimes(1)
    expect(onKeydown).toHaveBeenCalledTimes(1)
    expect(stuckEvents(wrapper.emitted('update:stuck'))).toEqual([false])
  })
})

describe('useGhostScrollArea stick-to-bottom return values', () => {
  it('exposes stuck and scrollToBottom and reports changes through onStuckChange', () => {
    const changes: boolean[] = []
    let api: ReturnType<typeof useGhostScrollArea> | undefined
    const Host = defineComponent({
      setup() {
        const element = ref<HTMLElement | null>(null)
        api = useGhostScrollArea(
          {
            stickToBottom: true,
            onStuckChange: (next) => changes.push(next),
          },
          element,
        )
        return () =>
          h('div', { ref: element, ...api?.rootProps.value }, 'Content')
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    const root = wrapper.element as HTMLElement
    expect(api?.stuck.value).toBe(true)
    scroll(root, 100)
    expect(api?.stuck.value).toBe(false)
    expect(changes).toEqual([false])
    api?.scrollToBottom()
    expect(api?.stuck.value).toBe(true)
    expect(changes).toEqual([false, true])
    expect(distance(root)).toBe(0)
    wrapper.unmount()
  })
})

describe('focused root tab stop', () => {
  it('keeps tabindex, role, and aria-label until the focused root blurs', async () => {
    const showButton = ref(false)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostScrollArea,
            { label: 'Log' },
            {
              default: () =>
                h('div', [
                  h('p', 'Text'),
                  showButton.value
                    ? h('button', { type: 'button' }, 'Retry')
                    : null,
                ]),
            },
          ),
      }),
      { attachTo: document.body },
    )
    const root = wrapper.element as HTMLElement
    flushFrame()
    await nextTick()
    expect(root.getAttribute('tabindex')).toBe('0')

    root.focus()
    expect(document.activeElement).toBe(root)
    showButton.value = true
    await nextTick()
    await Promise.resolve()
    flushFrame()
    await nextTick()
    expect(root.getAttribute('tabindex')).toBe('0')
    expect(root.getAttribute('role')).toBe('region')
    expect(root.getAttribute('aria-label')).toBe('Log')
    expect(document.activeElement).toBe(root)

    root.blur()
    await nextTick()
    expect(root.hasAttribute('tabindex')).toBe(false)
    expect(root.hasAttribute('role')).toBe(false)
    expect(root.hasAttribute('aria-label')).toBe(false)
    wrapper.unmount()
  })
})
