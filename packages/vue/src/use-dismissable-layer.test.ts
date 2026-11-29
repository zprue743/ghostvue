import { mount } from '@vue/test-utils'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { isFocusInUpperDismissableLayer } from './dismissable-layer-stack'
import {
  useDismissableLayer,
  useEscapeDismissableLayer,
  type DismissReason,
} from './use-dismissable-layer'

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  for (const wrapper of attached) {
    wrapper.unmount()
  }
  attached.length = 0
})

function mountLayer(setup: () => unknown, render: () => ReturnType<typeof h>) {
  const wrapper = mount(
    defineComponent({
      setup() {
        setup()
        return render
      },
    }),
    { attachTo: document.body },
  )
  attached.push(wrapper)
  return wrapper
}

function pressKey(
  key: string,
  options: {
    defaultPrevented?: boolean
    isComposing?: boolean
    keyCode?: number
  } = {},
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    isComposing: options.isComposing ?? false,
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- exercises the legacy `keyCode` IME signal; see is-ime-composing.ts.
    keyCode: options.keyCode ?? 0,
  })
  if (options.defaultPrevented) {
    event.preventDefault()
  }
  document.dispatchEvent(event)
  return event
}

function pointerDown(target: EventTarget): PointerEvent {
  const event = new PointerEvent('pointerdown', {
    bubbles: true,
    cancelable: true,
  })
  target.dispatchEvent(event)
  return event
}

describe('useDismissableLayer', () => {
  it('does not attach document listeners during SSR renderToString', async () => {
    const add = vi.spyOn(document, 'addEventListener')
    const onDismiss = vi.fn()

    const Comp = defineComponent({
      setup() {
        const layer = ref<HTMLElement | null>(null)
        useDismissableLayer(layer, { onDismiss })
        return () => h('div', { ref: layer }, 'Overlay')
      },
    })

    const html = await renderToString(createSSRApp(Comp))
    expect(html).toContain('Overlay')
    expect(add).not.toHaveBeenCalledWith(
      'keydown',
      expect.any(Function),
      expect.anything(),
    )
    expect(add).not.toHaveBeenCalledWith(
      'pointerdown',
      expect.any(Function),
      expect.anything(),
    )
    expect(onDismiss).not.toHaveBeenCalled()
    add.mockRestore()
  })

  it('dismisses on Escape and ignores non-Escape, prevented, or composing events', () => {
    const layer = ref<HTMLElement | null>(null)
    const reasons: DismissReason[] = []
    const onDismiss = vi.fn((reason: DismissReason) => {
      reasons.push(reason)
    })

    mountLayer(
      () => {
        useDismissableLayer(layer, { onDismiss })
      },
      () => h('div', { ref: layer }, [h('button', { type: 'button' }, 'In')]),
    )

    pressKey('Enter')
    pressKey('Escape', { defaultPrevented: true })
    pressKey('Escape', { isComposing: true })
    // WebKit: the keydown after compositionend reports keyCode 229 only.
    pressKey('Escape', { keyCode: 229 })
    expect(onDismiss).not.toHaveBeenCalled()

    pressKey('Escape')
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(reasons).toEqual(['escape'])
  })

  it('dismisses on pointerdown outside the layer but not inside it', () => {
    const layer = ref<HTMLElement | null>(null)
    const onDismiss = vi.fn()

    const wrapper = mountLayer(
      () => {
        useDismissableLayer(layer, { onDismiss })
      },
      () =>
        h('div', { ref: layer, 'data-testid': 'layer' }, [
          h('button', { type: 'button', 'data-testid': 'inside' }, 'Inside'),
        ]),
    )

    pointerDown(wrapper.get('[data-testid="inside"]').element)
    pointerDown(wrapper.get('[data-testid="layer"]').element)
    expect(onDismiss).not.toHaveBeenCalled()

    const outside = document.createElement('button')
    document.body.append(outside)
    pointerDown(outside)
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(onDismiss).toHaveBeenCalledWith(
      'outside-pointer',
      expect.any(PointerEvent),
    )
    outside.remove()
  })

  it('does not treat pointerdown inside a [data-ghost-live] region as outside', () => {
    const layer = ref<HTMLElement | null>(null)
    const onDismiss = vi.fn()
    mountLayer(
      () => {
        useDismissableLayer(layer, { onDismiss })
      },
      () => h('div', { ref: layer }, 'Layer'),
    )

    const live = document.createElement('div')
    live.setAttribute('data-ghost-live', '')
    const toastButton = document.createElement('button')
    live.append(toastButton)
    document.body.append(live)

    pointerDown(toastButton)
    pointerDown(live)
    expect(onDismiss).not.toHaveBeenCalled()
    live.remove()
  })

  it('never counts elements in ignore (including trigger descendants) as outside', async () => {
    const layer = ref<HTMLElement | null>(null)
    const trigger = ref<HTMLElement | null>(null)
    const extraIgnored = ref<HTMLElement | null>(null)
    const includeExtra = ref(false)
    const onDismiss = vi.fn()

    const wrapper = mountLayer(
      () => {
        useDismissableLayer(layer, {
          onDismiss,
          ignore: () =>
            includeExtra.value ? [trigger, extraIgnored] : trigger,
        })
      },
      () =>
        h('div', [
          h('button', { ref: trigger, type: 'button' }, [
            h('span', { 'data-testid': 'trigger-icon' }, 'Toggle'),
          ]),
          h(
            'button',
            { ref: extraIgnored, type: 'button', 'data-testid': 'extra' },
            'Extra',
          ),
          h('div', { ref: layer, 'data-testid': 'layer' }, 'Panel'),
        ]),
    )

    pointerDown(wrapper.get('[data-testid="trigger-icon"]').element)
    expect(onDismiss).not.toHaveBeenCalled()

    pointerDown(wrapper.get('[data-testid="extra"]').element)
    expect(onDismiss).toHaveBeenCalledTimes(1)

    onDismiss.mockClear()
    includeExtra.value = true
    await nextTick()
    pointerDown(wrapper.get('[data-testid="extra"]').element)
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('respects reactive disableEscape and disableOutsidePointer options', async () => {
    const layer = ref<HTMLElement | null>(null)
    const disableEscape = ref(true)
    const disableOutsidePointer = ref(true)
    const onDismiss = vi.fn()

    mountLayer(
      () => {
        useDismissableLayer(layer, {
          onDismiss,
          disableEscape,
          disableOutsidePointer,
        })
      },
      () => h('div', { ref: layer }, 'Layer'),
    )

    pressKey('Escape')
    pointerDown(document.body)
    expect(onDismiss).not.toHaveBeenCalled()

    disableEscape.value = false
    disableOutsidePointer.value = false
    await nextTick()

    pressKey('Escape')
    pointerDown(document.body)
    expect(onDismiss).toHaveBeenCalledTimes(2)
  })

  it('dismisses only the topmost layer in a stack and blocks fallthrough when disabled', async () => {
    const outer = ref<HTMLElement | null>(null)
    const inner = ref<HTMLElement | null>(null)
    const innerOpen = ref(true)
    const innerDisableEscape = ref(false)
    const onOuterDismiss = vi.fn()
    const onInnerDismiss = vi.fn()

    const wrapper = mount(
      defineComponent({
        setup() {
          useDismissableLayer(outer, { onDismiss: onOuterDismiss })
          useDismissableLayer(inner, {
            onDismiss: onInnerDismiss,
            disableEscape: innerDisableEscape,
          })
          return () =>
            h('div', { ref: outer, 'data-testid': 'outer' }, [
              h(
                'button',
                { type: 'button', 'data-testid': 'outer-btn' },
                'Out',
              ),
              innerOpen.value
                ? h('div', { ref: inner, 'data-testid': 'inner' }, 'Inner')
                : null,
            ])
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)

    // Escape closes only the topmost layer.
    pressKey('Escape')
    expect(onInnerDismiss).toHaveBeenCalledTimes(1)
    expect(onOuterDismiss).not.toHaveBeenCalled()

    // Even when top layer disables Escape, Escape must not leak to lower layers.
    innerDisableEscape.value = true
    await nextTick()
    pressKey('Escape')
    expect(onInnerDismiss).toHaveBeenCalledTimes(1)
    expect(onOuterDismiss).not.toHaveBeenCalled()

    // Clicking on outer (outside inner) dismisses only inner.
    pointerDown(wrapper.get('[data-testid="outer-btn"]').element)
    expect(onInnerDismiss).toHaveBeenCalledTimes(2)
    expect(onOuterDismiss).not.toHaveBeenCalled()

    // Once inner closes, outer becomes topmost and dismisses next.
    innerOpen.value = false
    await nextTick()

    pressKey('Escape')
    expect(onOuterDismiss).toHaveBeenCalledTimes(1)
  })

  it('orders an escape-only layer for Escape without blocking outside-pointer dismissal beneath it', async () => {
    const outer = ref<HTMLElement | null>(null)
    const tip = ref<HTMLElement | null>(null)
    const tipOpen = ref(true)
    const onOuterDismiss = vi.fn<(reason: DismissReason) => void>()
    const onTipEscape = vi.fn(() => {
      tipOpen.value = false
    })

    const wrapper = mountLayer(
      () => {
        useDismissableLayer(outer, { onDismiss: onOuterDismiss })
        useEscapeDismissableLayer(tip, onTipEscape)
      },
      () =>
        h('div', [
          h('div', { ref: outer, 'data-testid': 'outer' }, 'Outer'),
          // Sibling of the outer layer, like a tooltip portaled to <body>.
          tipOpen.value
            ? h('div', { ref: tip, 'data-testid': 'tip' }, 'Tip')
            : null,
          h('button', { type: 'button', 'data-testid': 'page' }, 'Page'),
        ]),
    )

    // Pressing the escape-only layer is not "outside" for the layer beneath.
    pointerDown(wrapper.get('[data-testid="tip"]').element)
    expect(onOuterDismiss).not.toHaveBeenCalled()
    expect(onTipEscape).not.toHaveBeenCalled()

    // Prevented and composing Escape reach neither layer.
    pressKey('Escape', { defaultPrevented: true })
    pressKey('Escape', { isComposing: true })
    expect(onTipEscape).not.toHaveBeenCalled()
    expect(onOuterDismiss).not.toHaveBeenCalled()

    // One Escape closes only the escape-only layer on top.
    const first = pressKey('Escape')
    expect(onTipEscape).toHaveBeenCalledTimes(1)
    expect(onTipEscape).toHaveBeenCalledWith(first)
    expect(onOuterDismiss).not.toHaveBeenCalled()
    await nextTick()

    // The next Escape reaches the underlying layer.
    pressKey('Escape')
    expect(onOuterDismiss).toHaveBeenCalledTimes(1)
    expect(onOuterDismiss).toHaveBeenLastCalledWith('escape', expect.anything())

    // Re-open the escape-only layer: an outside press passes through it to the
    // layer beneath, and never dismisses the escape-only layer itself.
    tipOpen.value = true
    await nextTick()
    pointerDown(wrapper.get('[data-testid="page"]').element)
    expect(onOuterDismiss).toHaveBeenCalledTimes(2)
    expect(onOuterDismiss).toHaveBeenLastCalledWith(
      'outside-pointer',
      expect.anything(),
    )
    expect(onTipEscape).toHaveBeenCalledTimes(1)
  })

  it('keeps escape-only layers from claiming focus above a lower layer', () => {
    const outer = ref<HTMLElement | null>(null)
    const tip = ref<HTMLElement | null>(null)
    const popover = ref<HTMLElement | null>(null)

    const wrapper = mountLayer(
      () => {
        useDismissableLayer(outer, { onDismiss: vi.fn() })
        useEscapeDismissableLayer(tip, vi.fn())
        useDismissableLayer(popover, { onDismiss: vi.fn() })
      },
      () =>
        h('div', [
          h('div', { ref: outer, 'data-testid': 'outer' }, 'Outer'),
          h('div', { ref: tip }, [
            h('span', { tabindex: -1, 'data-testid': 'in-tip' }, 'Tip'),
          ]),
          h('div', { ref: popover }, [
            h('button', { type: 'button', 'data-testid': 'in-pop' }, 'Pop'),
          ]),
        ]),
    )

    const outerEl = wrapper.get('[data-testid="outer"]').element
    if (!(outerEl instanceof HTMLElement)) {
      throw new Error('expected outer layer element')
    }
    expect(
      isFocusInUpperDismissableLayer(
        outerEl,
        wrapper.get('[data-testid="in-tip"]').element,
      ),
    ).toBe(false)
    expect(
      isFocusInUpperDismissableLayer(
        outerEl,
        wrapper.get('[data-testid="in-pop"]').element,
      ),
    ).toBe(true)
  })

  it('keeps nested child layers above parent layers even when child mounts first', () => {
    const onOuterDismiss = vi.fn()
    const onInnerDismiss = vi.fn()

    const Inner = defineComponent({
      setup() {
        const inner = ref<HTMLElement | null>(null)
        useDismissableLayer(inner, { onDismiss: onInnerDismiss })
        return () => h('div', { ref: inner }, 'Inner')
      },
    })

    const Outer = defineComponent({
      setup() {
        const outer = ref<HTMLElement | null>(null)
        useDismissableLayer(outer, { onDismiss: onOuterDismiss })
        return () => h('div', { ref: outer }, [h(Inner)])
      },
    })

    const wrapper = mount(Outer, { attachTo: document.body })
    attached.push(wrapper)

    pressKey('Escape')
    expect(onInnerDismiss).toHaveBeenCalledTimes(1)
    expect(onOuterDismiss).not.toHaveBeenCalled()
  })

  it('detaches document listeners when the last layer unmounts or clears', async () => {
    const remove = vi.spyOn(document, 'removeEventListener')
    const show = ref(true)
    const layer = ref<HTMLElement | null>(null)
    const onDismiss = vi.fn()

    const wrapper = mountLayer(
      () => {
        useDismissableLayer(() => (show.value ? layer.value : null), {
          onDismiss,
        })
      },
      () => h('div', { ref: layer }, 'Layer'),
    )

    show.value = false
    await nextTick()
    expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function), false)
    expect(remove).toHaveBeenCalledWith(
      'pointerdown',
      expect.any(Function),
      true,
    )

    pressKey('Escape')
    pointerDown(document.body)
    expect(onDismiss).not.toHaveBeenCalled()

    show.value = true
    await nextTick()
    wrapper.unmount()

    pressKey('Escape')
    pointerDown(document.body)
    expect(onDismiss).not.toHaveBeenCalled()
    remove.mockRestore()
  })

  it('honors preventDefault on Escape from a descendant input inside the layer', () => {
    const layer = ref<HTMLElement | null>(null)
    const shouldPrevent = ref(true)
    const onDismiss = vi.fn()

    const wrapper = mountLayer(
      () => {
        useDismissableLayer(layer, { onDismiss })
      },
      () =>
        h('div', { ref: layer }, [
          h('input', {
            type: 'text',
            'data-testid': 'inner-input',
            onKeydown: (event: KeyboardEvent) => {
              if (event.key === 'Escape' && shouldPrevent.value) {
                event.preventDefault()
              }
            },
          }),
        ]),
    )

    const input = wrapper.get('[data-testid="inner-input"]').element
    input.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    )
    expect(onDismiss).not.toHaveBeenCalled()

    shouldPrevent.value = false
    input.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    )
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(onDismiss).toHaveBeenCalledWith('escape', expect.any(KeyboardEvent))
  })

  it('keeps the topmost layer dismissable when a non-top layer unmounts', async () => {
    const showBottom = ref(true)
    const onBottomDismiss = vi.fn()
    const onTopDismiss = vi.fn()

    const Bottom = defineComponent({
      setup() {
        const el = ref<HTMLElement | null>(null)
        useDismissableLayer(el, { onDismiss: onBottomDismiss })
        return () => h('div', { ref: el }, 'Bottom')
      },
    })

    const Top = defineComponent({
      setup() {
        const el = ref<HTMLElement | null>(null)
        useDismissableLayer(el, { onDismiss: onTopDismiss })
        return () => h('div', { ref: el }, 'Top')
      },
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          return () => h('div', [showBottom.value ? h(Bottom) : null, h(Top)])
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)

    showBottom.value = false
    await nextTick()

    pressKey('Escape')
    expect(onBottomDismiss).not.toHaveBeenCalled()
    expect(onTopDismiss).toHaveBeenCalledTimes(1)

    pointerDown(document.body)
    expect(onTopDismiss).toHaveBeenCalledTimes(2)
  })

  it('cleans up both registrations when the same element is registered twice', async () => {
    const layer = ref<HTMLElement | null>(null)
    const firstActive = ref(true)
    const onFirstDismiss = vi.fn()
    const onSecondDismiss = vi.fn()

    const wrapper = mountLayer(
      () => {
        useDismissableLayer(() => (firstActive.value ? layer.value : null), {
          onDismiss: onFirstDismiss,
        })
        useDismissableLayer(layer, { onDismiss: onSecondDismiss })
      },
      () => h('div', { ref: layer }, 'Shared layer'),
    )

    // Topmost (second) registration receives Escape first.
    pressKey('Escape')
    expect(onSecondDismiss).toHaveBeenCalledTimes(1)
    expect(onFirstDismiss).not.toHaveBeenCalled()

    // Deactivating the first leaves the second registration active.
    firstActive.value = false
    await nextTick()
    pressKey('Escape')
    expect(onSecondDismiss).toHaveBeenCalledTimes(2)

    // Unmounting cleans up both without leaving stale listeners or records.
    wrapper.unmount()
    pressKey('Escape')
    pointerDown(document.body)
    expect(onFirstDismiss).not.toHaveBeenCalled()
    expect(onSecondDismiss).toHaveBeenCalledTimes(2)
  })

  it('re-registers cleanly when the el ref swaps to another element', async () => {
    const first = ref<HTMLElement | null>(null)
    const second = ref<HTMLElement | null>(null)
    const useSecond = ref(false)
    const onDismiss = vi.fn()

    const wrapper = mountLayer(
      () => {
        useDismissableLayer(
          () => (useSecond.value ? second.value : first.value),
          { onDismiss },
        )
      },
      () =>
        h('div', [
          h('div', { ref: first, 'data-testid': 'first' }, 'First'),
          h('div', { ref: second, 'data-testid': 'second' }, 'Second'),
        ]),
    )

    pointerDown(wrapper.get('[data-testid="first"]').element)
    expect(onDismiss).not.toHaveBeenCalled()
    pointerDown(wrapper.get('[data-testid="second"]').element)
    expect(onDismiss).toHaveBeenCalledTimes(1)

    onDismiss.mockClear()
    useSecond.value = true
    await nextTick()

    pointerDown(wrapper.get('[data-testid="second"]').element)
    expect(onDismiss).not.toHaveBeenCalled()
    pointerDown(wrapper.get('[data-testid="first"]').element)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})
