import { mount } from '@vue/test-utils'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useRovingFocus } from './use-roving-focus'

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  for (const wrapper of attached) {
    wrapper.unmount()
  }
  attached.length = 0
})

function mountRoving(
  options: Parameters<typeof useRovingFocus>[1],
  labels: string[],
  extra: { disabled?: string; dir?: 'ltr' | 'rtl' } = {},
) {
  const container = ref<HTMLElement | null>(null)
  const wrapper = mount(
    defineComponent({
      setup() {
        useRovingFocus(container, options)
        return () =>
          h(
            'div',
            {
              ref: container,
              role: 'toolbar',
              dir: extra.dir,
            },
            labels.map((label) =>
              h(
                'button',
                {
                  type: 'button',
                  disabled: extra.disabled === label,
                },
                label,
              ),
            ),
          )
      },
    }),
    { attachTo: document.body },
  )
  attached.push(wrapper)
  return wrapper
}

function key(
  target: EventTarget,
  keyName: string,
  init: KeyboardEventInit = {},
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    ...init,
    key: keyName,
    bubbles: true,
    cancelable: true,
  })
  target.dispatchEvent(event)
  return event
}

function buttonElement(
  wrapper: ReturnType<typeof mount>,
  index: number | 'last',
): HTMLElement {
  const buttons = wrapper.findAll('button')
  const node = index === 'last' ? buttons[buttons.length - 1] : buttons[index]
  if (!node) {
    throw new Error('expected a button')
  }
  return node.element
}

describe('useRovingFocus', () => {
  it('does not attach listeners during SSR setup', async () => {
    const add = vi.spyOn(document, 'addEventListener')
    const Comp = defineComponent({
      setup() {
        const container = ref<HTMLElement | null>(null)
        useRovingFocus(container, { orientation: 'horizontal' })
        return () =>
          h('div', { ref: container }, [h('button', { type: 'button' }, 'A')])
      },
    })

    await renderToString(createSSRApp(Comp))
    expect(add).not.toHaveBeenCalledWith(
      'keydown',
      expect.any(Function),
      expect.anything(),
    )
    add.mockRestore()
  })

  it('makes a single item the tab stop', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, [
      'One',
      'Two',
      'Three',
    ])
    await nextTick()

    const indexes = wrapper
      .findAll('button')
      .map((node) => node.element.tabIndex)
    expect(indexes.filter((value) => value === 0)).toHaveLength(1)
    expect(indexes.filter((value) => value === -1)).toHaveLength(2)
  })

  it('skips aria-disabled items while keeping them in the focusable set', async () => {
    const container = ref<HTMLElement | null>(null)
    const wrapper = mount(
      defineComponent({
        setup() {
          useRovingFocus(container, { orientation: 'horizontal', loop: true })
          return () =>
            h('div', { ref: container, role: 'toolbar' }, [
              h('button', { type: 'button' }, 'One'),
              h('button', { type: 'button', 'aria-disabled': 'true' }, 'Busy'),
              h('button', { type: 'button' }, 'Three'),
            ])
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await nextTick()

    const first = buttonElement(wrapper, 0)
    first.focus()
    key(first, 'ArrowRight')
    expect(document.activeElement?.textContent).toBe('Three')
  })

  it('does not treat items in display:none subtrees as roving tab stops', async () => {
    const container = ref<HTMLElement | null>(null)
    const wrapper = mount(
      defineComponent({
        setup() {
          useRovingFocus(container, { orientation: 'horizontal', loop: true })
          return () =>
            h('div', { ref: container, role: 'toolbar' }, [
              h(
                'div',
                { style: { display: 'none' } },
                h('button', { type: 'button' }, 'Hidden'),
              ),
              h('button', { type: 'button' }, 'Visible'),
            ])
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await nextTick()

    const visible = buttonElement(wrapper, 'last')
    expect(visible.tabIndex).toBe(0)
  })

  it('moves horizontally with arrows and skips disabled items', async () => {
    const wrapper = mountRoving(
      { orientation: 'horizontal', loop: true },
      ['One', 'Two', 'Three'],
      { disabled: 'Two' },
    )
    await nextTick()

    const first = wrapper.get('button').element
    first.focus()
    const event = key(first, 'ArrowRight')
    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement?.textContent).toBe('Three')
    expect(buttonElement(wrapper, 'last').tabIndex).toBe(0)
    expect(first.tabIndex).toBe(-1)
  })

  it('wraps with loop and stays put when loop is false', async () => {
    const looping = mountRoving({ orientation: 'horizontal', loop: true }, [
      'A',
      'B',
    ])
    await nextTick()
    const last = buttonElement(looping, 'last')
    last.focus()
    key(last, 'ArrowRight')
    expect(document.activeElement?.textContent).toBe('A')

    const bounded = mountRoving({ orientation: 'horizontal', loop: false }, [
      'A',
      'B',
    ])
    await nextTick()
    const boundedLast = buttonElement(bounded, 'last')
    boundedLast.focus()
    key(boundedLast, 'ArrowRight')
    expect(document.activeElement).toBe(boundedLast)
  })

  it('uses vertical arrows when orientation is vertical', async () => {
    const wrapper = mountRoving({ orientation: 'vertical' }, ['A', 'B'])
    await nextTick()
    const first = wrapper.get('button').element
    first.focus()
    const horizontal = key(first, 'ArrowRight')
    expect(horizontal.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(first)

    key(first, 'ArrowDown')
    expect(document.activeElement?.textContent).toBe('B')
  })

  it('accepts both axes when orientation is both', async () => {
    const wrapper = mountRoving({ orientation: 'both' }, ['A', 'B'])
    await nextTick()
    const first = wrapper.get('button').element
    first.focus()
    key(first, 'ArrowDown')
    expect(document.activeElement?.textContent).toBe('B')
    key(document.activeElement ?? first, 'ArrowLeft')
    expect(document.activeElement?.textContent).toBe('A')
  })

  it('moves to the ends with Home and End', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, ['A', 'B', 'C'])
    await nextTick()
    const first = wrapper.get('button').element
    first.focus()
    key(first, 'End')
    expect(document.activeElement?.textContent).toBe('C')
    key(document.activeElement ?? first, 'Home')
    expect(document.activeElement?.textContent).toBe('A')
  })

  it.each([
    ['Alt', { altKey: true }],
    ['Control', { ctrlKey: true }],
    ['Meta', { metaKey: true }],
  ] as const)(
    'leaves %s-modified arrows, Home, and End to the browser',
    async (_label, modifiers) => {
      const wrapper = mountRoving({ orientation: 'both' }, ['A', 'B', 'C'])
      await nextTick()
      const middle = buttonElement(wrapper, 1)
      middle.focus()
      await nextTick()

      for (const keyName of [
        'ArrowRight',
        'ArrowLeft',
        'ArrowDown',
        'ArrowUp',
        'Home',
        'End',
      ]) {
        const event = key(middle, keyName, modifiers)
        expect(event.defaultPrevented).toBe(false)
        expect(document.activeElement).toBe(middle)
      }
      expect(
        wrapper.findAll('button').map((node) => node.element.tabIndex),
      ).toEqual([-1, 0, -1])
    },
  )

  it('ignores keys that belong to an active IME composition', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, ['A', 'B'])
    await nextTick()
    const first = wrapper.get('button').element
    first.focus()

    const composing = key(first, 'ArrowRight', { isComposing: true })
    expect(composing.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(first)

    // Legacy composition signal: some engines report keyCode 229 without
    // isComposing on the first IME keydown.
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- exercises the legacy `keyCode` IME signal; see is-ime-composing.ts.
    const legacy = key(first, 'End', { keyCode: 229 })
    expect(legacy.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(first)
    expect(first.tabIndex).toBe(0)
  })

  it('still moves for Shift-modified navigation keys', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, ['A', 'B', 'C'])
    await nextTick()
    const first = wrapper.get('button').element
    first.focus()

    const arrow = key(first, 'ArrowRight', { shiftKey: true })
    expect(arrow.defaultPrevented).toBe(true)
    expect(document.activeElement?.textContent).toBe('B')

    const end = key(document.activeElement ?? first, 'End', { shiftKey: true })
    expect(end.defaultPrevented).toBe(true)
    expect(document.activeElement?.textContent).toBe('C')
    expect(buttonElement(wrapper, 'last').tabIndex).toBe(0)
  })

  it('lands on the tab stop when the container itself has focus', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, ['A', 'B', 'C'])
    await nextTick()
    const root = wrapper.get<HTMLElement>('[role="toolbar"]').element
    root.tabIndex = -1

    const enter = (keyName: string): string | null | undefined => {
      root.focus()
      expect(key(root, keyName).defaultPrevented).toBe(true)
      return document.activeElement?.textContent
    }
    expect(enter('ArrowRight')).toBe('A')
    expect(enter('ArrowLeft')).toBe('A')
    expect(enter('End')).toBe('C')
    expect(enter('ArrowRight')).toBe('C')
    expect(enter('Home')).toBe('A')

    // A key for the other axis still does nothing.
    root.focus()
    expect(key(root, 'ArrowDown').defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(root)
  })

  it('reverses horizontal arrows in RTL', async () => {
    const wrapper = mountRoving(
      { orientation: 'horizontal', dir: 'rtl' },
      ['A', 'B'],
      { dir: 'rtl' },
    )
    await nextTick()
    const first = wrapper.get('button').element
    first.focus()
    key(first, 'ArrowLeft')
    expect(document.activeElement?.textContent).toBe('B')
    key(document.activeElement ?? first, 'ArrowRight')
    expect(document.activeElement?.textContent).toBe('A')
  })

  it('updates the tab stop when a different item is focused', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, ['A', 'B'])
    await nextTick()
    const second = buttonElement(wrapper, 'last')
    second.focus()
    await nextTick()
    expect(second.tabIndex).toBe(0)
    expect(wrapper.get('button').element.tabIndex).toBe(-1)
  })

  it('does not steal Tab from the page', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, ['A', 'B'])
    await nextTick()
    const first = wrapper.get('button').element
    first.focus()
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
    })
    first.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('retains a single tab stop when native buttons are inserted after mount', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, ['One', 'Two'])
    await nextTick()

    const root = wrapper.element as HTMLElement
    const first = buttonElement(wrapper, 0)
    expect(first.tabIndex).toBe(0)

    const prepended = document.createElement('button')
    prepended.type = 'button'
    prepended.textContent = 'Zero'
    root.prepend(prepended)

    const appended = document.createElement('button')
    appended.type = 'button'
    appended.textContent = 'Three'
    root.append(appended)

    await nextTick()

    const buttons = Array.from(root.querySelectorAll('button'))
    expect(buttons.map((button) => button.tabIndex)).toEqual([-1, 0, -1, -1])
  })

  it('keeps a stop the owner reset after focus left when the DOM changes', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, [
      'One',
      'Two',
      'Three',
    ])
    const outside = document.createElement('button')
    document.body.append(outside)
    try {
      await nextTick()
      const first = buttonElement(wrapper, 0)
      const last = buttonElement(wrapper, 'last')
      first.focus()
      key(first, 'End')
      expect(document.activeElement).toBe(last)

      // A selection composite moves the stop back once focus leaves.
      outside.focus()
      last.tabIndex = -1
      first.tabIndex = 0

      buttonElement(wrapper, 1).setAttribute('style', 'color: red')
      await nextTick()
      expect(first.tabIndex).toBe(0)
      expect(last.tabIndex).toBe(-1)
    } finally {
      outside.remove()
    }
  })

  it('keeps the remembered stop while focus is inside when the DOM changes', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, [
      'One',
      'Two',
      'Three',
    ])
    await nextTick()
    const first = buttonElement(wrapper, 0)
    const last = buttonElement(wrapper, 'last')
    first.focus()
    key(first, 'End')
    expect(document.activeElement).toBe(last)

    buttonElement(wrapper, 1).setAttribute('style', 'color: red')
    await nextTick()
    expect(last.tabIndex).toBe(0)
    expect(first.tabIndex).toBe(-1)
  })

  it('treats checkbox and button inputs as items but leaves arrows to text, range and radio inputs', async () => {
    const container = ref<HTMLElement | null>(null)
    const wrapper = mount(
      defineComponent({
        setup() {
          useRovingFocus(container, { orientation: 'horizontal' })
          return () =>
            h('div', { ref: container, role: 'toolbar' }, [
              h('input', { type: 'checkbox', 'aria-label': 'Check' }),
              h('input', { type: 'button', value: 'Run' }),
              h('input', { type: 'text', 'aria-label': 'Text' }),
              h('input', { type: 'range', 'aria-label': 'Range' }),
              h('input', { type: 'radio', 'aria-label': 'Radio' }),
            ])
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await nextTick()
    const [checkbox, button, text, range, radio] = wrapper
      .findAll('input')
      .map((node) => node.element)
    if (!checkbox || !button || !text || !range || !radio) {
      throw new Error('expected five inputs')
    }

    checkbox.focus()
    expect(key(checkbox, 'ArrowRight').defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(button)
    expect(key(button, 'End').defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(radio)

    for (const field of [text, range, radio]) {
      field.focus()
      expect(key(field, 'ArrowLeft').defaultPrevented).toBe(false)
      expect(key(field, 'Home').defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(field)
    }
  })

  it('promotes a remaining enabled item when the current stop is removed', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, [
      'One',
      'Two',
      'Three',
    ])
    await nextTick()

    const first = buttonElement(wrapper, 0)
    expect(first.tabIndex).toBe(0)
    first.remove()
    await nextTick()

    const remaining = wrapper
      .findAll('button')
      .map((node) => node.element.tabIndex)
    expect(remaining).toEqual([0, -1])
  })

  it('retains a single tab stop when descendants are reordered', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, [
      'One',
      'Two',
      'Three',
    ])
    await nextTick()

    const root = wrapper.element as HTMLElement
    const second = buttonElement(wrapper, 1)
    second.focus()
    await nextTick()
    expect(second.tabIndex).toBe(0)

    const first = buttonElement(wrapper, 0)
    root.append(first)
    await nextTick()

    const buttons = Array.from(root.querySelectorAll('button'))
    expect(buttons.map((button) => button.textContent)).toEqual([
      'Two',
      'Three',
      'One',
    ])
    expect(buttons.map((button) => button.tabIndex)).toEqual([0, -1, -1])

    key(second, 'ArrowRight')
    expect(document.activeElement?.textContent).toBe('Three')
  })

  it('moves the tab stop when the current stop becomes disabled or aria-disabled', async () => {
    const wrapper = mountRoving({ orientation: 'horizontal' }, [
      'One',
      'Two',
      'Three',
    ])
    await nextTick()

    const first = buttonElement(wrapper, 0) as HTMLButtonElement
    const second = buttonElement(wrapper, 1) as HTMLButtonElement
    const third = buttonElement(wrapper, 2) as HTMLButtonElement

    first.disabled = true
    await nextTick()
    expect(second.tabIndex).toBe(0)
    expect(third.tabIndex).toBe(-1)

    second.setAttribute('aria-disabled', 'true')
    await nextTick()
    expect(second.tabIndex).toBe(-1)
    expect(third.tabIndex).toBe(0)

    third.disabled = true
    await nextTick()
    expect(
      [first, second, third].filter(
        (button) => !button.disabled && button.tabIndex === 0,
      ),
    ).toHaveLength(0)

    first.disabled = false
    await nextTick()
    expect(first.tabIndex).toBe(0)
  })

  it('disconnects the MutationObserver on unmount and container change', async () => {
    const disconnectSpy = vi.spyOn(MutationObserver.prototype, 'disconnect')
    const container = ref<HTMLElement | null>(null)
    const showFirst = ref(true)

    const wrapper = mount(
      defineComponent({
        setup() {
          useRovingFocus(container, { orientation: 'horizontal' })
          return () =>
            showFirst.value
              ? h('div', { key: 'first', ref: container, role: 'toolbar' }, [
                  h('button', { type: 'button' }, 'A'),
                ])
              : h('div', { key: 'second', ref: container, role: 'toolbar' }, [
                  h('button', { type: 'button' }, 'B'),
                ])
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await nextTick()

    expect(disconnectSpy).not.toHaveBeenCalled()

    showFirst.value = false
    await nextTick()
    expect(disconnectSpy).toHaveBeenCalledTimes(1)

    wrapper.unmount()
    expect(disconnectSpy).toHaveBeenCalledTimes(2)
    disconnectSpy.mockRestore()
  })
})
