import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { waitForFormResetDeferral } from './form-reset'
import type { GhostPinInputExposed } from './ghost-pin-input'
import GhostPinInput from './GhostPinInput.vue'

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.restoreAllMocks()
})

function mountPin(props: Record<string, unknown> = {}, slots = {}) {
  const wrapper = mount(GhostPinInput, {
    props,
    slots,
    attachTo: document.body,
  })
  const input = wrapper.get('input').element
  const cells = () => wrapper.findAll('[data-part="cell"]')
  return {
    wrapper,
    input,
    text: () => cells().map((cell) => cell.text()),
    active: () =>
      cells().findIndex((cell) => cell.attributes('data-active') !== undefined),
    exposed: wrapper.vm as unknown as GhostPinInputExposed,
  }
}

/** Edits the selected text as a browser does. */
async function edit(input: HTMLInputElement, type: string, text = '') {
  input.dispatchEvent(
    new InputEvent('beforeinput', { inputType: type, data: text }),
  )
  let start = input.selectionStart ?? 0
  const end = input.selectionEnd ?? 0
  if (type === 'deleteContentBackward' && start === end) {
    start = Math.max(start - 1, 0)
  }
  input.value = input.value.slice(0, start) + text + input.value.slice(end)
  input.setSelectionRange(start + text.length, start + text.length)
  input.dispatchEvent(new InputEvent('input', { inputType: type }))
  await flushPromises()
}

async function type(input: HTMLInputElement, text: string) {
  for (const character of text) await edit(input, 'insertText', character)
}

async function press(input: HTMLInputElement, key: string, shiftKey = false) {
  input.dispatchEvent(
    new KeyboardEvent('keydown', { key, shiftKey, cancelable: true }),
  )
  await flushPromises()
}

/** Writes the whole value, as autofill does. */
async function autofill(input: HTMLInputElement, text: string) {
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await flushPromises()
}

describe('GhostPinInput', () => {
  it('is one native input beside hidden cells', () => {
    const { wrapper, input, text } = mountPin({
      defaultValue: '12',
      length: 4,
      class: 'mine',
      name: 'code',
      'aria-label': 'Code',
      type: 'number',
      pattern: 'x',
      minlength: 1,
      maxLength: 2,
    })

    expect(wrapper.findAll('input')).toHaveLength(1)
    expect(wrapper.classes()).toEqual(['ghost-pin-input', 'mine'])
    expect(wrapper.attributes('dir')).toBe('ltr')
    expect(wrapper.attributes('name')).toBeUndefined()
    expect(text()).toEqual(['1', '2', '', ''])
    expect(
      wrapper
        .findAll('[data-part="cell"]')
        .map((cell) => [
          cell.attributes('aria-hidden'),
          cell.attributes('data-filled'),
        ]),
    ).toEqual([
      ['true', ''],
      ['true', ''],
      ['true', undefined],
      ['true', undefined],
    ])
    expect(wrapper.get('input').attributes()).toMatchObject({
      name: 'code',
      'aria-label': 'Code',
      type: 'text',
      pattern: '[0-9]{4}',
      inputmode: 'numeric',
      autocomplete: 'one-time-code',
      autocapitalize: 'none',
      spellcheck: 'false',
    })
    expect(input.hasAttribute('minlength')).toBe(false)
    expect(input.hasAttribute('maxlength')).toBe(false)
  })

  it('lets native attributes replace the defaults it does not own', () => {
    const { wrapper } = mountPin({
      characters: 'alphanumeric',
      mask: true,
      autocomplete: 'current-password',
      inputmode: 'tel',
    })
    expect(wrapper.get('input').attributes()).toMatchObject({
      type: 'password',
      pattern: '[A-Za-z0-9]{6}',
      autocomplete: 'current-password',
      inputmode: 'tel',
    })
  })

  it('emits each edit and one complete, with the code already in the model and the input', async () => {
    const model = ref('')
    const seen: string[] = []
    const wrapper = mount(
      () =>
        h(GhostPinInput, {
          modelValue: model.value,
          'onUpdate:modelValue': (next: string) => {
            model.value = next
          },
          onComplete: (value: string) => {
            const native = wrapper.find('input').element.value
            seen.push([value, model.value, native].join(' '))
          },
        }),
      { attachTo: document.body },
    )
    const input = wrapper.get('input').element
    input.focus()

    await type(input, '012345')
    expect(model.value).toBe('012345')
    expect(seen).toEqual(['012345 012345 012345'])

    await type(input, '9')
    expect(seen).toHaveLength(1)
    await press(input, 'Home')
    await type(input, '9')
    expect(seen[1]).toBe('912345 912345 912345')
  })

  it('completes once for a paste and for autofill, without a separator', async () => {
    const { wrapper, input } = mountPin()
    input.focus()
    await edit(input, 'insertFromPaste', '123-456')
    expect(wrapper.emitted()).toMatchObject({
      'update:modelValue': [['123456']],
      complete: [['123456']],
    })

    await autofill(input, '654 321')
    expect(input.value).toBe('654321')
    expect(wrapper.emitted('update:modelValue')?.slice(1)).toEqual([['654321']])
    expect(wrapper.emitted('complete')?.slice(1)).toEqual([['654321']])
  })

  it('shows a value from the app filtered and emits nothing for it', async () => {
    const { wrapper, input, text } = mountPin({ modelValue: '12-34 567' })
    expect(input.value).toBe('123456')
    await wrapper.setProps({ modelValue: '9' })
    expect(text()).toEqual(['9', '', '', '', '', ''])
    await wrapper.setProps({ modelValue: '654321' })
    expect(wrapper.emitted()).not.toHaveProperty('complete')
    expect(wrapper.emitted()).not.toHaveProperty('update:modelValue')
  })

  it('goes back to the value of a parent that ignores the edit', async () => {
    const { wrapper, input, text } = mountPin({ modelValue: '12' })
    input.focus()
    await type(input, '3')
    expect(wrapper.emitted('update:modelValue')).toEqual([['123']])
    expect(input.value).toBe('12')
    expect(text().join('')).toBe('12')
  })

  it('emits nothing for characters it does not allow', async () => {
    const { wrapper, input, active } = mountPin({ defaultValue: '12' })
    input.focus()
    await press(input, 'Home')
    await type(input, 'x')
    expect(input.value).toBe('12')
    expect(active()).toBe(0)
    expect(wrapper.emitted()).not.toHaveProperty('update:modelValue')
  })

  it('drops the selection that Safari makes after the focus event', async () => {
    vi.useFakeTimers()
    try {
      const { input } = mountPin({ defaultValue: '12' })
      const selection = () => [input.selectionStart, input.selectionEnd]
      input.focus()
      input.setSelectionRange(0, 2)
      vi.runAllTimers()
      expect(selection()).toEqual([2, 2])

      // The next key can come first.
      input.blur()
      input.focus()
      input.setSelectionRange(0, 2)
      await type(input, '3')
      expect(input.value).toBe('123')

      // A selection that the person makes later stays.
      vi.runAllTimers()
      input.setSelectionRange(0, 3)
      vi.runAllTimers()
      expect(selection()).toEqual([0, 3])
    } finally {
      vi.useRealTimers()
    }
  })

  it('moves the active cell with the keyboard and stops at the first empty one', async () => {
    const { input, active } = mountPin({ defaultValue: '123' })
    expect(active()).toBe(-1)
    input.focus()
    await flushPromises()
    expect(active()).toBe(3)

    for (const [key, cell] of [
      ['ArrowRight', 3],
      ['ArrowLeft', 2],
      ['ArrowLeft', 1],
      ['Home', 0],
      ['ArrowLeft', 0],
      ['ArrowRight', 1],
      ['End', 3],
    ] as const) {
      await press(input, key)
      expect([key, active()]).toEqual([key, cell])
    }

    input.blur()
    await flushPromises()
    expect(active()).toBe(-1)
  })

  it('extends the selection in both directions from the active cell', async () => {
    const { input, active } = mountPin({ defaultValue: '123456' })
    const range = () => [input.selectionStart, input.selectionEnd]
    input.focus()
    await press(input, 'Home')
    await press(input, 'ArrowRight')
    await press(input, 'ArrowRight')
    await press(input, 'ArrowLeft', true)
    expect(range()).toEqual([1, 3])
    expect(active()).toBe(1)
    await press(input, 'End', true)
    expect(range()).toEqual([2, 6])
    await press(input, 'Home', true)
    expect(range()).toEqual([0, 3])
  })

  it('deletes without leaving a hole', async () => {
    const { input, text, active } = mountPin({ defaultValue: '123456' })
    input.focus()
    await flushPromises()
    expect(active()).toBe(5)
    await press(input, 'Delete')
    expect([input.selectionStart, input.selectionEnd]).toEqual([5, 6])

    await press(input, 'Home')
    await press(input, 'ArrowRight')
    await press(input, 'ArrowRight')
    await edit(input, 'deleteContentBackward')
    expect(text()).toEqual(['1', '2', '4', '5', '6', ''])
    expect(active()).toBe(2)

    await press(input, 'End')
    await edit(input, 'deleteContentBackward')
    expect(input.value).toBe('1245')
    expect(active()).toBe(4)
  })

  it('makes a pressed cell active, or the first empty one', async () => {
    const { wrapper, input, active } = mountPin({ defaultValue: '123' })
    wrapper.findAll('[data-part="cell"]').forEach((cell, index) => {
      vi.spyOn(cell.element, 'getBoundingClientRect').mockReturnValue(
        new DOMRect(index * 50, 0, 40, 40),
      )
    })
    const pressAt = async (clientX: number) => {
      input.dispatchEvent(
        new MouseEvent('mousedown', { clientX, cancelable: true }),
      )
      await flushPromises()
    }

    await pressAt(70)
    expect(document.activeElement).toBe(input)
    expect(active()).toBe(1)
    await pressAt(48)
    expect(active()).toBe(1)
    await pressAt(290)
    expect(active()).toBe(3)
  })

  it('shows composed text at once and reads it when composition ends', async () => {
    const { wrapper, input, text } = mountPin({
      characters: 'alphanumeric',
      length: 3,
    })
    input.focus()
    input.dispatchEvent(new CompositionEvent('compositionstart'))
    await autofill(input, 'a')
    await autofill(input, 'ab\u00E9')
    expect(input.value).toBe('ab\u00E9')
    expect(text()).toEqual(['a', 'b', ''])
    expect(wrapper.emitted()).not.toHaveProperty('update:modelValue')

    input.dispatchEvent(new CompositionEvent('compositionend'))
    // Firefox sends this one after the composition.
    await autofill(input, input.value)
    expect(input.value).toBe('ab')
    expect(wrapper.emitted('update:modelValue')).toEqual([['ab']])
  })

  it('fills the cell slot, and hides characters with mask', async () => {
    const { wrapper, input } = mountPin(
      { defaultValue: '12', length: 3, mask: true },
      {
        cell: `<template #cell="{ index, character, filled, active }">{{ index }}{{ character }}{{ filled }}{{ active }}</template>`,
      },
    )
    input.focus()
    await flushPromises()
    expect(wrapper.text()).toBe('0•truefalse1•truefalse2falsetrue')
    // The attribute holds only the reset value, not what was typed.
    await type(input, '3')
    expect(input.getAttribute('value')).toBe('12')
  })

  it('clears, emits and takes focus, also while read-only', async () => {
    const { wrapper, input, exposed, active } = mountPin({
      defaultValue: '123456',
      readonly: true,
    })
    exposed.clear()
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toEqual([['']])
    expect(document.activeElement).toBe(input)
    expect(active()).toBe(0)
    expect(exposed.element).toBe(input)
    exposed.blur()
    expect(document.activeElement).not.toBe(input)
  })

  it('goes back to the default on reset, without complete', async () => {
    const wrapper = mount(
      () => h('form', [h(GhostPinInput, { name: 'c', defaultValue: '1-2' })]),
      { attachTo: document.body },
    )
    const form = wrapper.element as HTMLFormElement
    const input = wrapper.get('input').element
    input.focus()
    await type(input, '3456')
    const pin = wrapper.getComponent(GhostPinInput)
    expect(new FormData(form).get('c')).toBe('123456')

    form.reset()
    await waitForFormResetDeferral()
    await flushPromises()
    expect(input.value).toBe('12')
    expect(pin.emitted('update:modelValue')?.at(-1)).toEqual(['12'])
    expect(pin.emitted('complete')).toHaveLength(1)
  })

  it('reports states on the root and the input', async () => {
    const { wrapper, input } = mountPin({ disabled: true, required: true })
    expect(wrapper.attributes('data-state')).toBe('disabled')
    expect(input.disabled).toBe(true)
    expect(input.required).toBe(true)
    await wrapper.setProps({ invalid: true, readonly: true, disabled: false })
    expect(wrapper.attributes('data-state')).toBe('invalid')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    await wrapper.setProps({ invalid: false })
    expect(wrapper.attributes('data-state')).toBe('readonly')
  })

  it.each([
    [0, 1],
    [20, 12],
    [4.5, 4],
    [Number.NaN, 6],
  ])('warns about length %s and uses %s', (length, used) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { text } = mountPin({ length })
    expect(text()).toHaveLength(used)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST171'))
  })

  it('renders the value on the server and hydrates without a mismatch', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const App = defineComponent({
      setup: () => () => h(GhostPinInput, { defaultValue: '123', length: 4 }),
    })
    const host = document.createElement('div')
    host.innerHTML = await renderToString(createSSRApp(App))
    expect(host.textContent).toBe('123')
    const app = createSSRApp(App)
    app.mount(host)
    await flushPromises()
    app.unmount()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })
})
