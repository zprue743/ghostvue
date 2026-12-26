import { flushPromises, mount, renderToString } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, ref, type Component } from 'vue'

import CreateOption from '../../examples/combobox/create-option.vue'
import CappedList from '../../examples/combobox/capped-list.vue'
import NestedPages from '../../examples/command-palette/nested-pages.vue'
import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '../../packages/vue/src/index'

/*
 * What the pattern examples promise and a browser test can't drive: IME
 * composition, a held key and the live region. The rest of each example is
 * covered by tests/e2e/choice-examples.spec.ts.
 */
const attached: { unmount: () => void }[] = []

afterEach(() => {
  for (const wrapper of attached) wrapper.unmount()
  attached.length = 0
  document.body.innerHTML = ''
  vi.useRealTimers()
})

async function mountAttached(component: Component) {
  const wrapper = mount(component, { attachTo: document.body })
  attached.push(wrapper)
  await flushPromises()
  return wrapper
}

function field(): HTMLInputElement {
  const input = document.querySelector('input[role="combobox"]')
  if (!(input instanceof HTMLInputElement)) throw new Error('No input')
  return input
}

async function press(key: string, init: KeyboardEventInit = {}) {
  field().dispatchEvent(
    new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...init,
    }),
  )
  await flushPromises()
}

async function type(text: string) {
  field().focus()
  field().value = text
  field().dispatchEvent(new Event('input', { bubbles: true }))
  await flushPromises()
}

const optionTexts = () =>
  [...document.querySelectorAll('[role="option"]')].map((option) =>
    option.textContent.trim(),
  )

const announcement = () =>
  document.querySelector('[data-part="announcer"]')?.textContent.trim()

describe('combobox/create-option example', () => {
  it('creates nothing on the Enter that ends an IME composition', async () => {
    await mountAttached(CreateOption)
    await type('ほ')
    await press('ArrowUp')
    await press('Enter', { isComposing: true })
    expect(optionTexts()).toEqual(['Create “ほ”'])
    expect(document.querySelector('[role="status"]')?.textContent).toBe('')

    await press('Enter')
    expect(field().value).toBe('ほ')
    expect(document.body.textContent).toContain('Created ほ.')
  })
})

describe('combobox/capped-list example', () => {
  it('announces the full count while the list is capped, and a plain count below it', async () => {
    await mountAttached(CappedList)
    await type('INV')
    await vi.waitFor(() => {
      expect(announcement()).toBe('2,000 results, showing 50')
    })
    await type('INV-100')
    await vi.waitFor(() => {
      expect(announcement()).toBe('9 results')
    })
  })
})

describe('command-palette/nested-pages example', () => {
  it('announces the name of each page, though both have three commands', async () => {
    const wrapper = await mountAttached(NestedPages)
    await wrapper.get('button').trigger('click')
    await flushPromises()
    await vi.waitFor(() => {
      expect(announcement()).toBe('3 results')
    })
    await press('ArrowDown')
    await press('Enter')
    await vi.waitFor(() => {
      expect(announcement()).toBe('Open project, 3 results')
    })
    await press('Backspace')
    await vi.waitFor(() => {
      expect(announcement()).toBe('3 results')
    })
  })

  it('a held Backspace stops at the empty text', async () => {
    const wrapper = await mountAttached(NestedPages)
    await wrapper.get('button').trigger('click')
    await flushPromises()
    await press('ArrowDown')
    await press('Enter')
    expect(optionTexts()[0]).toBe('checkout-api')

    await press('Backspace', { repeat: true })
    expect(optionTexts()[0]).toBe('checkout-api')
    await press('Backspace')
    expect(optionTexts()[0]).toBe('Open project…')
  })
})

describe('a select label before the options exist', () => {
  it('is in the server output when GhostSelectValue has a slot for it', async () => {
    const select = (slot?: () => string) =>
      renderToString(() =>
        h(GhostSelect, { modelValue: 'bo' }, () =>
          h(GhostSelectTrigger, { 'aria-label': 'Person' }, () =>
            h(GhostSelectValue, null, slot),
          ),
        ),
      )
    expect(await select(() => 'Bo Diaz')).toContain('>Bo Diaz<')
    // Without it the raw value is all the server knows.
    expect(await select()).toContain('>bo<')
  })
})

describe('objects behind the options', () => {
  const load = () => [
    { id: 'ada', name: 'Ada' },
    { id: 'bo', name: 'Bo' },
  ]

  it('a combobox keeps its value and text when every object is replaced', async () => {
    const people = ref(load())
    const onModel = vi.fn()
    await mountAttached(() =>
      h(
        GhostCombobox,
        { defaultValue: 'bo', 'onUpdate:modelValue': onModel },
        () => [
          h(GhostComboboxInput, { 'aria-label': 'Person' }),
          h(GhostComboboxContent, { portal: false }, () =>
            people.value.map(({ id, name }) =>
              h(GhostComboboxOption, { key: id, value: id }, () => name),
            ),
          ),
        ],
      ),
    )
    expect(field().value).toBe('Bo')
    people.value = load().reverse()
    await flushPromises()
    expect(field().value).toBe('Bo')
    expect(onModel).not.toHaveBeenCalled()
  })

  it('a select keeps its value and label when every object is replaced', async () => {
    const people = ref(load())
    const onModel = vi.fn()
    const wrapper = await mountAttached(() =>
      h(
        GhostSelect,
        { defaultValue: 'bo', 'onUpdate:modelValue': onModel },
        () => [
          h(GhostSelectTrigger, { 'aria-label': 'Person' }, () =>
            h(GhostSelectValue),
          ),
          h(GhostSelectContent, { portal: false }, () =>
            people.value.map(({ id, name }) =>
              h(GhostSelectOption, { key: id, value: id }, () => name),
            ),
          ),
        ],
      ),
    )
    expect(wrapper.get('[data-part="value"]').text()).toBe('Bo')
    people.value = load().reverse()
    await flushPromises()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Bo')
    expect(onModel).not.toHaveBeenCalled()
  })
})
