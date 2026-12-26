import { renderToString } from 'vue/server-renderer'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
} from 'vue'

import type {
  GhostCopyButtonExposed,
  GhostCopyButtonProps,
} from './ghost-copy-button'
import GhostCopyButton from './GhostCopyButton.vue'

interface PendingWrite {
  text: string
  resolve: () => void
  reject: () => void
}

let writes: PendingWrite[] = []

/** Writes stay pending until the test settles them, so order is explicit. */
function write(index: number): PendingWrite {
  const pending = writes[index]
  if (!pending) throw new Error(`No clipboard write ${String(index)}`)
  return pending
}

beforeEach(() => {
  writes = []
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: (text: string) =>
        new Promise<void>((resolve, reject) => {
          writes.push({
            text,
            resolve,
            reject: () => {
              reject(new DOMException('Denied', 'NotAllowedError'))
            },
          })
        }),
    },
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'clipboard')
})

function mountButton(
  props: GhostCopyButtonProps,
  options: { attrs?: Record<string, unknown>; slots?: object } = {},
) {
  const wrapper = mount(GhostCopyButton, {
    props,
    ...(options.attrs ? { attrs: options.attrs } : {}),
    ...(options.slots ? { slots: options.slots } : {}),
    attachTo: document.body,
  })
  return {
    wrapper,
    button: wrapper.get('button'),
    status: wrapper.get('[data-part="status"]'),
    exposed: wrapper.vm as unknown as GhostCopyButtonExposed,
  }
}

describe('GhostCopyButton', () => {
  it('renders a button and a sibling status element that starts empty', () => {
    const { wrapper, button, status } = mountButton(
      { text: 'a' },
      { attrs: { id: 'copy', class: 'mine', 'aria-label': 'Copy id' } },
    )
    expect(button.attributes()).toMatchObject({
      type: 'button',
      id: 'copy',
      'aria-label': 'Copy id',
      'data-part': 'button',
      'data-state': 'idle',
    })
    expect(button.classes().sort()).toEqual(['ghost-copy-button', 'mine'])
    expect(button.text()).toBe('Copy')
    expect(button.element.nextElementSibling).toBe(status.element)
    expect(status.attributes()).toMatchObject({
      role: 'status',
      'aria-live': 'polite',
      'aria-atomic': 'true',
    })
    expect(status.text()).toBe('')
    wrapper.unmount()
  })

  it('writes the exact text, then shows, announces and emits the result', async () => {
    const text = '  line one\n\tline two \u{1F47B}\n'
    const { wrapper, button, status } = mountButton({ text })
    await button.trigger('click')
    expect(writes.map((entry) => entry.text)).toEqual([text])
    expect(button.attributes('data-state')).toBe('idle')
    write(0).resolve()
    await flushPromises()
    expect(button.attributes('data-state')).toBe('copied')
    expect(status.text()).toBe('Copied')
    expect(button.text()).toBe('Copy')
    expect(wrapper.emitted('copySettled')).toEqual([[{ text, ok: true }]])
    wrapper.unmount()
  })

  it('stays failed until the next press, which can succeed', async () => {
    const { wrapper, button, status } = mountButton({ text: 'a' })
    await button.trigger('click')
    write(0).reject()
    await flushPromises()
    expect(button.attributes('data-state')).toBe('failed')
    expect(button.attributes('disabled')).toBeUndefined()
    expect(status.text()).toBe('Copy failed.')
    await button.trigger('click')
    write(1).resolve()
    await flushPromises()
    expect(button.attributes('data-state')).toBe('copied')
    expect(wrapper.emitted('copySettled')).toEqual([
      [{ text: 'a', ok: false }],
      [{ text: 'a', ok: true }],
    ])
    wrapper.unmount()
  })

  it('renders a new status child for every announcement', async () => {
    const { wrapper, button, status } = mountButton({ text: 'a' })
    await button.trigger('click')
    write(0).resolve()
    await flushPromises()
    const first = status.get('span').element
    await button.trigger('click')
    write(1).resolve()
    await flushPromises()
    expect(status.text()).toBe('Copied')
    expect(status.get('span').element).not.toBe(first)
    wrapper.unmount()
  })

  it('ignores an older write and an older timer', async () => {
    vi.useFakeTimers()
    const { wrapper, button } = mountButton({ text: 'a', copiedDuration: 1000 })
    await button.trigger('click')
    await button.trigger('click')
    write(1).resolve()
    await flushPromises()
    write(0).reject()
    await flushPromises()
    expect(button.attributes('data-state')).toBe('copied')
    expect(wrapper.emitted('copySettled')).toHaveLength(1)

    vi.advanceTimersByTime(900)
    await button.trigger('click')
    write(2).resolve()
    await flushPromises()
    vi.advanceTimersByTime(900)
    await nextTick()
    expect(button.attributes('data-state')).toBe('copied')
    vi.advanceTimersByTime(100)
    await nextTick()
    expect(button.attributes('data-state')).toBe('idle')
    wrapper.unmount()
  })

  it('goes back to idle when a string text changes, also before a write settles', async () => {
    const { wrapper, button, status, exposed } = mountButton({ text: 'a' })
    await button.trigger('click')
    write(0).resolve()
    await flushPromises()
    await wrapper.setProps({ text: 'b' })
    expect(button.attributes('data-state')).toBe('idle')
    expect(status.text()).toBe('')

    const result = exposed.copy()
    await wrapper.setProps({ text: 'c' })
    write(1).resolve()
    await expect(result).resolves.toBe(true)
    await nextTick()
    expect(button.attributes('data-state')).toBe('idle')
    expect(status.text()).toBe('')
    expect(wrapper.emitted('copySettled')).toHaveLength(1)
    wrapper.unmount()
  })

  it('calls a text function once per press and keeps the state when only its identity changes', async () => {
    const text = vi.fn(() => 'built')
    const { wrapper, button } = mountButton({ text })
    expect(text).not.toHaveBeenCalled()
    await button.trigger('click')
    expect(text).toHaveBeenCalledTimes(1)
    write(0).resolve()
    await flushPromises()
    await wrapper.setProps({ text: () => 'built' })
    expect(button.attributes('data-state')).toBe('copied')
    wrapper.unmount()
  })

  it('reports an error from a text function and writes nothing', async () => {
    const broken = new Error('No rows')
    const throws = shallowRef(false)
    const errorHandler = vi.fn()
    const button = ref<GhostCopyButtonExposed | null>(null)
    const onCopySettled = vi.fn()
    const wrapper = mount(
      () =>
        h(GhostCopyButton, {
          ref: button,
          text: () => {
            if (throws.value) throw broken
            return 'a'
          },
          onCopySettled,
        }),
      { global: { config: { errorHandler } } },
    )
    await wrapper.get('button').trigger('click')
    write(0).resolve()
    await flushPromises()
    expect(wrapper.get('button').attributes('data-state')).toBe('copied')

    throws.value = true
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(errorHandler.mock.calls.map(([error]) => error as unknown)).toEqual([
      broken,
    ])
    expect(wrapper.get('button').attributes('data-state')).toBe('idle')
    await expect(button.value?.copy()).rejects.toBe(broken)
    expect(writes).toHaveLength(1)
    expect(onCopySettled).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('lets a click listener cancel, and copies nothing while disabled', async () => {
    const { wrapper, button, exposed } = mountButton(
      { text: 'a' },
      {
        attrs: {
          onClick: (event: MouseEvent) => {
            event.preventDefault()
          },
        },
      },
    )
    await button.trigger('click')
    expect(writes).toEqual([])
    await wrapper.setProps({ disabled: true })
    expect(button.attributes('disabled')).toBe('')
    await expect(exposed.copy()).resolves.toBe(false)
    expect(writes).toEqual([])
    wrapper.unmount()
  })

  it('exposes the button, and emits nothing after unmount', async () => {
    const { wrapper, button, exposed } = mountButton({ text: 'a' })
    expect(exposed.element).toBe(button.element)
    exposed.focus()
    expect(document.activeElement).toBe(button.element)
    exposed.blur()
    expect(document.activeElement).toBe(document.body)
    const result = exposed.copy()
    wrapper.unmount()
    write(0).resolve()
    await expect(result).resolves.toBe(true)
    expect(wrapper.emitted('copySettled')).toBeUndefined()
  })

  it('takes texts from messages and passes the state to the slot', async () => {
    const custom = mountButton({
      text: 'a',
      messages: { copy: 'Copy key', copied: 'Key copied' },
    })
    expect(custom.button.text()).toBe('Copy key')
    await custom.button.trigger('click')
    write(0).resolve()
    await flushPromises()
    expect(custom.status.text()).toBe('Key copied')
    custom.wrapper.unmount()

    const slotted = mountButton(
      { text: 'a' },
      { slots: { default: ({ state }: { state: string }) => `Now ${state}` } },
    )
    expect(slotted.button.text()).toBe('Now idle')
    await slotted.button.trigger('click')
    write(1).reject()
    await flushPromises()
    expect(slotted.button.text()).toBe('Now failed')
    slotted.wrapper.unmount()
  })

  it('warns when nothing names the button', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper } = mountButton({ text: 'a', messages: { copy: '' } })
    await flushPromises()
    expect(warn.mock.calls.flat().join(' ')).toContain('GHOST161')
    wrapper.unmount()
  })

  it('renders the idle state on the server and hydrates it without a mismatch', async () => {
    const app = defineComponent({
      setup: () => () => h('div', [h(GhostCopyButton, { text: 'secret' })]),
    })
    const html = await renderToString(createSSRApp(app))
    expect(html).toContain('data-state="idle"')
    expect(html).toContain('role="status"')
    expect(html).not.toContain('secret')

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const container = document.createElement('div')
    container.innerHTML = html
    const client = createSSRApp(app)
    client.mount(container)
    await nextTick()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    client.unmount()
  })
})
