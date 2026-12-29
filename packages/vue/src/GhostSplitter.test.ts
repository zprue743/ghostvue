import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type Ref,
  type VNodeChild,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import type {
  GhostSplitterExposed,
  GhostSplitterProps,
  GhostSplitterResizeEndEvent,
} from './ghost-splitter'
import GhostDialog from './GhostDialog.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostSplitter from './GhostSplitter.vue'
import GhostSplitterHandle from './GhostSplitterHandle.vue'
import GhostSplitterPanel from './GhostSplitterPanel.vue'

/*
 * jsdom has no layout. The splitter reads its length from the computed style,
 * which jsdom does have, so 1000px here makes 10px one percent. What CSS draws
 * is checked in tests/e2e/ghost-splitter.spec.ts.
 */
const WIDTH = 'width: 1000px; height: 1000px'

const parts = (handle: Record<string, unknown> = {}): VNodeChild[] => [
  h(GhostSplitterPanel, { side: 'start', id: 'start' }, () =>
    h('input', { id: 'in-start' }),
  ),
  h(GhostSplitterHandle, { 'aria-label': 'Files width', ...handle }),
  h(GhostSplitterPanel, { side: 'end', id: 'end' }, () => [
    h('input', { id: 'in-end' }),
    h('input', { id: 'last' }),
  ]),
]

let mounted: { unmount: () => void }[] = []
let frames: FrameRequestCallback[] = []

beforeEach(() => {
  let captured: number | undefined
  Object.assign(HTMLElement.prototype, {
    setPointerCapture: (id: number) => (captured = id),
    releasePointerCapture: () => (captured = undefined),
    hasPointerCapture: (id: number) => captured === id,
  })
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) =>
    frames.push(callback),
  )
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frames = []
  })
})

afterEach(() => {
  for (const wrapper of mounted) wrapper.unmount()
  mounted = []
  frames = []
  vi.restoreAllMocks()
})

function runFrame(): Promise<void> {
  for (const callback of frames.splice(0)) callback(0)
  return nextTick()
}

function setup(
  props: GhostSplitterProps = {},
  attrs: Record<string, unknown> = {},
) {
  const wrapper = mount(GhostSplitter, {
    attachTo: document.body,
    props,
    attrs: { style: WIDTH, ...attrs },
    slots: { default: () => parts() },
  })
  mounted.push(wrapper)
  const handle = wrapper.get<HTMLElement>('[role=separator]')
  const emitted = (name: string): unknown[] =>
    (wrapper.emitted(name) ?? []).flat()
  return {
    wrapper,
    handle,
    press: (key: string, init: KeyboardEventInit = {}) =>
      handle.trigger('keydown', { key, ...init }),
    /** Everything emitted, in order and flat. */
    sizes: () => emitted('update:size'),
    collapses: () => emitted('update:collapsed'),
    ends: () => emitted('resizeEnd'),
    now: () => Number(handle.attributes('aria-valuenow')),
  }
}

function pointer(
  target: EventTarget,
  type: string,
  init: PointerEventInit = {},
): PointerEvent {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    pointerId: 1,
    isPrimary: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

describe('GhostSplitter', () => {
  it('names, relates and describes the parts', async () => {
    const { wrapper, handle } = setup({ size: 30, min: 20, secondaryMin: 40 })
    await nextTick()
    expect(handle.attributes()).toMatchObject({
      'aria-label': 'Files width',
      'aria-controls': 'start',
      'aria-orientation': 'vertical',
      'aria-valuenow': '30',
      'aria-valuemin': '20',
      'aria-valuemax': '60',
      'data-part': 'handle',
      'data-orientation': 'horizontal',
      tabindex: '0',
    })
    const [start, end] = wrapper.findAll('[data-part=panel]')
    expect(start?.attributes()).toMatchObject({
      id: 'start',
      'data-side': 'start',
      'data-primary': '',
      'data-state': 'expanded',
      'data-orientation': 'horizontal',
    })
    expect(end?.attributes('data-side')).toBe('end')
    expect(end?.attributes('data-primary')).toBeUndefined()
    expect(end?.attributes('data-state')).toBeUndefined()
    expect(wrapper.attributes()).toMatchObject({
      'data-part': 'root',
      'data-state': 'expanded',
      'data-orientation': 'horizontal',
    })

    await wrapper.setProps({ primary: 'end', orientation: 'vertical' })
    expect(handle.attributes('aria-controls')).toBe('end')
    expect(handle.attributes('aria-orientation')).toBe('horizontal')
  })

  it('points to a generated id when a panel has none', async () => {
    const wrapper = mount(GhostSplitter, {
      slots: {
        default: () => [
          h(GhostSplitterPanel, { side: 'start' }),
          h(GhostSplitterHandle, { 'aria-label': 'Width' }),
          h(GhostSplitterPanel, { side: 'end' }),
        ],
      },
    })
    mounted.push(wrapper)
    await nextTick()
    const id = wrapper.get('[data-primary]').attributes('id')
    expect(id).toBeTruthy()
    expect(wrapper.get('[role=separator]').attributes('aria-controls')).toBe(id)
  })

  it('exposes the elements', () => {
    const refs = {
      root: ref<GhostSplitterExposed | null>(null),
      panel: ref<GhostSplitterExposed | null>(null),
      handle: ref<GhostSplitterExposed | null>(null),
    }
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostSplitter, { ref: refs.root }, () => [
            h(GhostSplitterPanel, { ref: refs.panel, side: 'start' }),
            h(GhostSplitterHandle, { ref: refs.handle, 'aria-label': 'Width' }),
            h(GhostSplitterPanel, { side: 'end' }),
          ]),
      }),
    )
    expect(refs.root.value?.element).toBe(wrapper.element)
    expect(refs.panel.value?.element).toBe(
      wrapper.get('[data-side=start]').element,
    )
    expect(refs.handle.value?.element).toBe(
      wrapper.get('[role=separator]').element,
    )
    wrapper.unmount()
    expect(refs.root.value?.element ?? null).toBeNull()
  })

  it('throws for a part outside a splitter', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(() =>
      mount(GhostSplitterPanel, { props: { side: 'start' } }),
    ).toThrow('GhostSplitterPanel must be used inside GhostSplitter')
    expect(() => mount(GhostSplitterHandle)).toThrow(
      'GhostSplitterHandle must be used inside GhostSplitter',
    )
  })
})

describe('GhostSplitter keyboard', () => {
  it.each([
    ['horizontal', 'start', 'ltr', 'ArrowRight', 'ArrowLeft'],
    ['horizontal', 'end', 'ltr', 'ArrowLeft', 'ArrowRight'],
    ['horizontal', 'start', 'rtl', 'ArrowLeft', 'ArrowRight'],
    ['horizontal', 'end', 'rtl', 'ArrowRight', 'ArrowLeft'],
    ['vertical', 'start', 'ltr', 'ArrowDown', 'ArrowUp'],
    ['vertical', 'end', 'rtl', 'ArrowUp', 'ArrowDown'],
  ] as const)(
    'moves the handle on screen: %s, %s, %s',
    async (orientation, primary, dir, larger, smaller) => {
      const { press, sizes, ends } = setup({ orientation, primary }, { dir })
      await press(larger)
      await press(smaller)
      await press(smaller)
      expect(sizes()).toEqual([55, 50, 45])
      expect(ends()).toHaveLength(3)
      // Across the handle's direction the key still scrolls.
      const event = new KeyboardEvent('keydown', {
        key: orientation === 'horizontal' ? 'ArrowDown' : 'ArrowRight',
        cancelable: true,
        bubbles: true,
      })
      document.querySelector('[role=separator]')?.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
      expect(sizes()).toHaveLength(3)
    },
  )

  it('goes to the limits and stops there without events', async () => {
    const { press, sizes, ends } = setup({
      min: '200px',
      secondaryMin: 30,
      step: 25,
    })
    await press('ArrowRight')
    await press('ArrowRight')
    await press('End')
    await press('Home')
    await press('Home')
    await press('ArrowLeft')
    expect(sizes()).toEqual([70, 20])
    expect(ends()).toEqual([
      { size: 70, collapsed: false },
      { size: 20, collapsed: false },
    ])
  })

  it('starts from the drawn size, not from a model beyond the limits', async () => {
    const { press, sizes, now } = setup({ defaultSize: 90, secondaryMin: 40 })
    await nextTick()
    expect(now()).toBe(60)
    await press('ArrowRight')
    expect(sizes()).toEqual([])
    await press('ArrowLeft')
    expect(sizes()).toEqual([55])
  })

  it('leaves keys with modifiers, handled keys and Escape alone', async () => {
    const { press, sizes, collapses } = setup({ collapsible: true })
    await press('ArrowRight', { ctrlKey: true })
    await press('ArrowRight', { altKey: true })
    await press('Enter', { metaKey: true })
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      cancelable: true,
      bubbles: true,
    })
    document.querySelector('[role=separator]')?.dispatchEvent(escape)
    expect(escape.defaultPrevented).toBe(false)
    expect(sizes()).toEqual([])
    expect(collapses()).toEqual([])
  })

  it('collapses and restores with Enter, without touching the size', async () => {
    const { wrapper, handle, press, sizes, collapses, ends, now } = setup({
      defaultSize: 30,
      collapsible: true,
    })
    expect(handle.attributes('aria-valuemin')).toBe('0')
    await press('Enter')
    const panel = wrapper.get<HTMLElement>('[data-side=start]')
    expect(now()).toBe(0)
    expect(panel.attributes('data-state')).toBe('collapsed')
    expect(panel.attributes('inert')).toBeDefined()
    expect(panel.element.style.visibility).toBe('hidden')
    expect(wrapper.attributes('data-state')).toBe('collapsed')
    await press('Enter')
    expect(now()).toBe(30)
    expect(panel.attributes('inert')).toBeUndefined()
    expect(sizes()).toEqual([])
    expect(collapses()).toEqual([true, false])
    expect(ends()).toEqual([
      { size: 30, collapsed: true },
      { size: 30, collapsed: false },
    ])
  })

  it('opens a collapsed panel at its smallest size with the enlarging arrow only', async () => {
    const { press, sizes, collapses, ends } = setup({
      defaultSize: 30,
      defaultCollapsed: true,
      collapsible: true,
    })
    await press('ArrowLeft')
    expect(ends()).toEqual([])
    await press('ArrowRight')
    expect(sizes()).toEqual([10])
    expect(collapses()).toEqual([false])
    expect(ends()).toEqual([{ size: 10, collapsed: false }])
  })

  it('ignores Enter and collapsed without collapsible', async () => {
    const { wrapper, press, collapses } = setup({ collapsed: true })
    expect(wrapper.attributes('data-state')).toBe('expanded')
    await press('Enter')
    expect(collapses()).toEqual([])
  })

  it('keeps the layout of a controlled parent that ignores updates', async () => {
    const { wrapper, press, sizes, ends, now } = setup({
      size: 30,
      collapsed: false,
      collapsible: true,
    })
    await press('ArrowRight')
    await press('Enter')
    expect(sizes()).toEqual([35])
    expect(now()).toBe(30)
    expect(wrapper.attributes('data-state')).toBe('expanded')
    expect(ends()).toEqual([
      { size: 35, collapsed: false },
      { size: 30, collapsed: true },
    ])
  })

  it('has no Tab stop and no keys while disabled', async () => {
    const { wrapper, handle, press, sizes } = setup({ disabled: true })
    expect(handle.attributes('tabindex')).toBeUndefined()
    expect(handle.attributes('aria-disabled')).toBe('true')
    expect(handle.attributes('data-disabled')).toBe('')
    expect(wrapper.attributes('data-disabled')).toBe('')
    await press('ArrowRight')
    expect(sizes()).toEqual([])
  })
})

describe('GhostSplitter drag', () => {
  it('applies one size per frame and reports the end once', async () => {
    const { wrapper, handle, sizes, ends } = setup()
    pointer(handle.element, 'pointerdown', { clientX: 500 })
    await nextTick()
    expect(wrapper.attributes('data-dragging')).toBe('')
    expect(handle.attributes('data-dragging')).toBe('')
    pointer(handle.element, 'pointermove', { clientX: 510 })
    pointer(handle.element, 'pointermove', { clientX: 540 })
    expect(sizes()).toEqual([])
    await runFrame()
    expect(sizes()).toEqual([54])
    // The last move has had no frame yet when the button goes up.
    pointer(handle.element, 'pointermove', { clientX: 590 })
    pointer(handle.element, 'pointerup', { clientX: 600 })
    await nextTick()
    expect(sizes()).toEqual([54, 60])
    expect(ends()).toEqual([{ size: 60, collapsed: false }])
    expect(wrapper.attributes('data-dragging')).toBeUndefined()
    pointer(handle.element, 'pointermove', { clientX: 700 })
    await runFrame()
    expect(sizes()).toHaveLength(2)
  })

  it('does nothing for a press without a move, or with another button', () => {
    const { handle, sizes, ends } = setup({ defaultSize: 95 })
    pointer(handle.element, 'pointerdown', { clientX: 500 })
    pointer(handle.element, 'pointerup', { clientX: 500 })
    pointer(handle.element, 'pointerdown', { clientX: 500, button: 2 })
    pointer(handle.element, 'pointermove', { clientX: 400 })
    expect(frames).toEqual([])
    expect(sizes()).toEqual([])
    expect(ends()).toEqual([])
  })

  it('collapses past half of the smallest size and comes back in the same drag', async () => {
    const { handle, sizes, collapses, ends } = setup({
      defaultSize: 30,
      min: 20,
      collapsible: true,
    })
    pointer(handle.element, 'pointerdown', { clientX: 300 })
    pointer(handle.element, 'pointermove', { clientX: 150 })
    await runFrame()
    expect(sizes()).toEqual([20])
    expect(collapses()).toEqual([])
    pointer(handle.element, 'pointermove', { clientX: 90 })
    await runFrame()
    expect(collapses()).toEqual([true])
    pointer(handle.element, 'pointermove', { clientX: 250 })
    await runFrame()
    expect(sizes()).toEqual([20, 25])
    expect(collapses()).toEqual([true, false])
    pointer(handle.element, 'pointermove', { clientX: 5 })
    pointer(handle.element, 'pointerup', { clientX: 5 })
    // The panel comes back to the size from before the drag.
    expect(sizes()).toEqual([20, 25, 30])
    expect(collapses()).toEqual([true, false, true])
    expect(ends()).toEqual([{ size: 30, collapsed: true }])
  })

  it.each(['uncontrolled', 'controlled'])(
    'leaves no trace of a canceled drag: %s',
    async (mode) => {
      const size = ref(30)
      const collapsed = ref(false)
      const end = vi.fn()
      const wrapper = mountModels(mode === 'controlled', size, collapsed, end)
      const handle = wrapper.get<HTMLElement>('[role=separator]')
      const now = () => handle.attributes('aria-valuenow')
      const start = async (clientX: number): Promise<void> => {
        pointer(handle.element, 'pointerdown', { clientX: 300 })
        pointer(handle.element, 'pointermove', { clientX })
        await runFrame()
      }

      // Escape, which nothing else gets to see.
      const outside = vi.fn()
      document.addEventListener('keydown', outside)
      await start(600)
      expect(now()).toBe('60')
      await handle.trigger('keydown', { key: 'Escape' })
      expect(now()).toBe('30')
      expect(outside).not.toHaveBeenCalled()
      document.removeEventListener('keydown', outside)

      await start(2)
      expect(now()).toBe('0')
      pointer(handle.element, 'lostpointercapture')
      await nextTick()
      expect(now()).toBe('30')

      await start(600)
      pointer(handle.element, 'pointercancel')
      await nextTick()
      expect(now()).toBe('30')

      await start(600)
      pointer(document.body, 'pointerdown', { pointerId: 2, isPrimary: false })
      await nextTick()
      expect(now()).toBe('30')

      expect(end).not.toHaveBeenCalled()
      expect(wrapper.find('[data-dragging]').exists()).toBe(false)
    },
  )

  it('cancels when it is disabled or turned, and when it unmounts', async () => {
    const { wrapper, handle, sizes, ends } = setup({ defaultSize: 30 })
    const start = async (): Promise<void> => {
      pointer(handle.element, 'pointerdown', { clientX: 300, clientY: 300 })
      pointer(handle.element, 'pointermove', { clientX: 600, clientY: 600 })
      await runFrame()
    }
    await start()
    await wrapper.setProps({ disabled: true })
    expect(sizes()).toEqual([60, 30])
    await wrapper.setProps({ disabled: false })
    await start()
    await wrapper.setProps({ orientation: 'vertical' })
    expect(sizes()).toEqual([60, 30, 60, 30])
    await start()
    wrapper.unmount()
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      cancelable: true,
    })
    window.dispatchEvent(escape)
    expect(escape.defaultPrevented).toBe(false)
    expect(ends()).toEqual([])
  })

  it('does not render the content of the panels', async () => {
    const render = vi.fn(() => 'Files')
    const Files = defineComponent({ setup: () => render })
    const wrapper = mount(GhostSplitter, {
      attachTo: document.body,
      attrs: { style: WIDTH },
      slots: {
        default: () => [
          h(GhostSplitterPanel, { side: 'start' }, () => h(Files)),
          h(GhostSplitterHandle, { 'aria-label': 'Width' }),
          h(GhostSplitterPanel, { side: 'end' }),
        ],
      },
    })
    mounted.push(wrapper)
    const handle = wrapper.get<HTMLElement>('[role=separator]')
    pointer(handle.element, 'pointerdown', { clientX: 500 })
    for (const clientX of [510, 520, 530]) {
      pointer(handle.element, 'pointermove', { clientX })
      await runFrame()
    }
    expect(handle.attributes('aria-valuenow')).toBe('53')
    expect(render).toHaveBeenCalledOnce()
  })
})

function mountModels(
  isControlled: boolean,
  size: Ref<number>,
  collapsed: Ref<boolean>,
  onResizeEnd: (event: GhostSplitterResizeEndEvent) => void,
): VueWrapper {
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          GhostSplitter,
          {
            style: WIDTH,
            collapsible: true,
            onResizeEnd,
            ...(isControlled
              ? {
                  size: size.value,
                  collapsed: collapsed.value,
                  'onUpdate:size': (next: number) => (size.value = next),
                  'onUpdate:collapsed': (next: boolean) =>
                    (collapsed.value = next),
                }
              : { defaultSize: size.value }),
          },
          () => parts(),
        ),
    }),
    { attachTo: document.body },
  )
  mounted.push(wrapper)
  return wrapper
}

describe('GhostSplitter focus', () => {
  const focus = (id: string): void => document.getElementById(id)?.focus()

  it('moves focus from a panel that the app collapses to the handle', async () => {
    const { wrapper, handle } = setup({ collapsible: true, collapsed: false })
    focus('in-start')
    await wrapper.setProps({ collapsed: true })
    await nextTick()
    expect(document.activeElement).toBe(handle.element)
  })

  it('moves focus from a panel that becomes the collapsed one', async () => {
    const { wrapper, handle } = setup({ collapsible: true, collapsed: true })
    focus('in-end')
    await wrapper.setProps({ primary: 'end' })
    await nextTick()
    expect(document.activeElement).toBe(handle.element)
  })

  it('leaves focus in the other panel, and where the app has put it', async () => {
    const { wrapper } = setup({ collapsible: true, collapsed: false })
    focus('in-end')
    await wrapper.setProps({ collapsed: true })
    await nextTick()
    expect(document.activeElement?.id).toBe('in-end')

    await wrapper.setProps({ collapsed: false })
    focus('in-start')
    const done = wrapper.setProps({ collapsed: true })
    focus('last')
    await done
    await nextTick()
    expect(document.activeElement?.id).toBe('last')
  })

  it.each([
    ['start', 'in-start', 'in-end'],
    ['end', 'in-end', 'in-start'],
  ] as const)(
    'goes to the nearest element of the other panel while disabled: %s',
    async (primary, from, to) => {
      const { wrapper } = setup({
        primary,
        collapsible: true,
        collapsed: false,
        disabled: true,
      })
      focus(from)
      await wrapper.setProps({ collapsed: true })
      await nextTick()
      expect(document.activeElement?.id).toBe(to)
    },
  )
})

describe('GhostSplitter unsplit', () => {
  const focus = (id: string): void => document.getElementById(id)?.focus()
  const root = ({ wrapper }: ReturnType<typeof setup>) =>
    wrapper.get<HTMLElement>('[data-part=root]').element
  const panel = (id: string) => document.getElementById(id)

  it('leaves two ordinary blocks and brings the splitter back', async () => {
    const view = setup({ size: 30 }, { style: undefined })
    const { wrapper } = view
    const field = document.getElementById('in-end')
    await wrapper.setProps({ unsplit: true })
    expect(view.handle.element.style.display).toBe('none')
    for (const element of [root(view), panel('start'), panel('end')]) {
      expect(element?.style).toHaveLength(0)
      expect(element?.dataset).toMatchObject({ unsplit: '' })
      expect(element?.dataset).not.toHaveProperty('orientation')
    }
    // Kept, not mounted again.
    expect(document.getElementById('in-end')).toBe(field)

    await wrapper.setProps({ unsplit: false })
    expect(view.handle.element.style.display).toBe('')
    expect(view.now()).toBe(30)
    expect(root(view).style.display).toBe('flex')
    expect(root(view).dataset).not.toHaveProperty('unsplit')
    expect(root(view).dataset['orientation']).toBe('horizontal')
    expect(wrapper.emitted()).toEqual({})
  })

  it('hides a handle that has a display of its own', async () => {
    const wrapper = mount(GhostSplitter, {
      slots: {
        default: () =>
          parts({ style: 'display: grid; width: 8px', class: 'mine' }),
      },
    })
    mounted.push(wrapper)
    const { element } = wrapper.get<HTMLElement>('.mine[role=separator]')
    expect(element.style).toMatchObject({ display: 'grid', width: '8px' })
    await wrapper.setProps({ unsplit: true })
    expect(element.style).toMatchObject({ display: 'none', width: '8px' })
    await wrapper.setProps({ unsplit: false })
    expect(element.style).toMatchObject({ display: 'grid', width: '8px' })
  })

  it('ignores keys on the hidden handle, which Safari leaves focused', async () => {
    const { wrapper, press, sizes, collapses } = setup({ collapsible: true })
    await wrapper.setProps({ unsplit: true })
    await press('ArrowRight')
    await press('Enter')
    expect(sizes()).toEqual([])
    expect(collapses()).toEqual([])
    await wrapper.setProps({ unsplit: false })
    await press('ArrowRight')
    expect(sizes()).toEqual([55])
  })

  it('measures again when it is split', async () => {
    const { wrapper, handle } = setup({ min: '200px', unsplit: true })
    await wrapper.setProps({ unsplit: false, style: 'width: 500px' })
    expect(handle.attributes('aria-valuemin')).toBe('40')
  })

  it('shows a collapsed panel, and takes changes of both models for later', async () => {
    const view = setup({ size: 30, collapsible: true, collapsed: true })
    const { wrapper } = view
    expect(panel('start')?.hasAttribute('inert')).toBe(true)
    await wrapper.setProps({ unsplit: true })
    expect(panel('start')?.hasAttribute('inert')).toBe(false)
    expect(panel('start')?.dataset['state']).toBe('expanded')
    expect(root(view).dataset['state']).toBe('expanded')

    await wrapper.setProps({ unsplit: false })
    expect(panel('start')?.dataset['state']).toBe('collapsed')

    await wrapper.setProps({ unsplit: true })
    await wrapper.setProps({ size: 60, collapsed: false })
    await wrapper.setProps({ unsplit: false })
    expect(panel('start')?.dataset['state']).toBe('expanded')
    expect(wrapper.get('[role=separator]').attributes('aria-valuenow')).toBe(
      '60',
    )
    expect(wrapper.emitted()).toEqual({})
  })

  it('moves focus to the handle when the panel hides again', async () => {
    const { wrapper } = setup({
      collapsible: true,
      collapsed: true,
      unsplit: false,
    })
    await wrapper.setProps({ unsplit: true })
    focus('in-start')
    await wrapper.setProps({ unsplit: false })
    await nextTick()
    expect(document.activeElement).toBe(wrapper.get('[role=separator]').element)
  })

  it('scrolls to the focused element of a panel, and to nothing else', async () => {
    const scrolled: [string, unknown][] = []
    Object.assign(HTMLElement.prototype, {
      scrollIntoView(this: HTMLElement, options: unknown) {
        scrolled.push([this.id, options])
      },
    })
    try {
      const { wrapper } = setup()
      focus('in-end')
      await wrapper.setProps({ unsplit: true })
      const nearest = { block: 'nearest', inline: 'nearest' }
      expect(scrolled).toEqual([['in-end', nearest]])
      await wrapper.setProps({ unsplit: false })
      expect(scrolled).toHaveLength(2)

      const other = document.createElement('input')
      document.body.append(other)
      other.focus()
      await wrapper.setProps({ unsplit: true })
      other.remove()
      expect(scrolled).toHaveLength(2)
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
    }
  })

  it('cancels a drag without a trace', async () => {
    const { wrapper, handle, sizes, collapses, ends } = setup({
      defaultSize: 30,
      collapsible: true,
    })
    pointer(handle.element, 'pointerdown', { clientX: 300 })
    pointer(handle.element, 'pointermove', { clientX: 600 })
    await runFrame()
    pointer(handle.element, 'pointermove', { clientX: 10 })
    await runFrame()
    expect(collapses()).toEqual([true])
    await wrapper.setProps({ unsplit: true })
    expect(sizes().at(-1)).toBe(30)
    expect(collapses()).toEqual([true, false])
    expect(wrapper.attributes('data-dragging')).toBeUndefined()
    await wrapper.setProps({ unsplit: false })
    expect(wrapper.get('[role=separator]').attributes('aria-valuenow')).toBe(
      '30',
    )
    expect(ends()).toEqual([])
  })

  it('keeps Tab inside a modal dialog after the handle has gone', async () => {
    const unsplit = ref(false)
    mounted.push(
      mount(
        () =>
          h(GhostDialog, { defaultOpen: true }, () =>
            h(GhostDialogContent, { 'aria-label': 'Files' }, () =>
              h(GhostSplitter, { unsplit: unsplit.value }, () => parts()),
            ),
          ),
        { attachTo: document.body },
      ),
    )
    await nextTick()
    await nextTick()
    const tabFromHandle = async (shiftKey: boolean) => {
      unsplit.value = false
      await nextTick()
      const handle = document.querySelector<HTMLElement>('[role=separator]')
      handle?.focus()
      unsplit.value = true
      await nextTick()
      // jsdom keeps focus on a hidden element, unlike most browsers.
      handle?.blur()
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey,
        bubbles: true,
        cancelable: true,
      })
      ;(document.activeElement ?? document.body).dispatchEvent(event)
      await nextTick()
      return document.activeElement?.id
    }
    expect(await tabFromHandle(false)).toBe('in-start')
    expect(await tabFromHandle(true)).toBe('last')
  })

  it('needs a handle only when it is split', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const wrapper = mount(GhostSplitter, {
      props: { unsplit: true },
      slots: {
        default: () => [
          h(GhostSplitterPanel, { side: 'start' }),
          h(GhostSplitterPanel, { side: 'end' }),
        ],
      },
    })
    mounted.push(wrapper)
    await nextTick()
    await nextTick()
    expect(warn).not.toHaveBeenCalled()
    await wrapper.setProps({ unsplit: false })
    await nextTick()
    expect(String(warn.mock.calls)).toContain('Missing: <GhostSplitterHandle>')
  })

  it('renders blocks on the server, hydrates them and splits them', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const unsplit = ref(true)
    const App = {
      render: () =>
        h(GhostSplitter, { size: 30, unsplit: unsplit.value }, () => parts()),
    }
    const html = await renderToString(createSSRApp(App))
    expect(html.match(/style="[^"]+"/g)).toEqual([
      expect.stringMatching(/;display:none;"$/),
    ])
    expect(html).toContain('data-unsplit')
    const host = document.createElement('div')
    document.body.append(host)
    host.innerHTML = html
    const app = createSSRApp(App)
    app.mount(host)
    await nextTick()
    unsplit.value = false
    await nextTick()
    await nextTick()
    expect(host.querySelector('[role=separator]')).toMatchObject({
      ariaValueNow: '30',
    })
    expect(host.querySelector('#start')?.getAttribute('style')).toContain(
      'flex',
    )
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
    host.remove()
  })
})

describe('GhostSplitter diagnostics and data', () => {
  it.each([
    [Number.NaN, 40, 'NaN'],
    ['30' as unknown as number, 40, '30'],
    [140, 100, '140'],
    [-5, 0, '-5'],
  ])('reports the size %s and draws %s', (size, drawn, text) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper, now, sizes } = setup({
      size,
      defaultSize: 40,
      min: 0,
      secondaryMin: 0,
    })
    expect(now()).toBe(drawn)
    expect(sizes()).toEqual([])
    expect(
      warn.mock.calls.filter(([message]) =>
        String(message).includes(`GHOST216`),
      ),
    ).toHaveLength(1)
    expect(
      warn.mock.calls.some(([message]) => String(message).includes(text)),
    ).toBe(true)
    wrapper.unmount()
  })

  it('reports missing parts and a handle without a name', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mounted.push(
      mount(GhostSplitter, {
        slots: {
          default: () => [
            h(GhostSplitterPanel, { side: 'start' }),
            h(GhostSplitterHandle),
          ],
        },
      }),
    )
    await nextTick()
    await nextTick()
    const messages = warn.mock.calls.map(([message]) => String(message))
    expect(messages).toHaveLength(2)
    expect(messages.join()).toContain('GHOST218')
    expect(messages.join()).toContain('GHOST217')
    expect(messages.join()).toContain(
      'Missing: <GhostSplitterPanel side="end">',
    )
    warn.mockClear()
    setup()
    await nextTick()
    await nextTick()
    expect(warn).not.toHaveBeenCalled()
  })

  it('renders the layout on the server and hydrates it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const App = {
      render: () =>
        h(GhostSplitter, { size: 30, min: '200px', collapsible: true }, () =>
          parts(),
        ),
    }
    const html = await renderToString(createSSRApp(App))
    expect(html).toContain('30%')
    expect(html).toContain('200px')
    expect(html).toContain('aria-valuenow="30"')
    const host = document.createElement('div')
    host.innerHTML = html
    const app = createSSRApp(App)
    app.mount(host)
    await nextTick()
    await nextTick()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    expect(host.querySelector('[role=separator]')).toMatchObject({
      ariaValueNow: '30',
    })
    app.unmount()
  })
})
