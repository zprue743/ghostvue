import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, type VNode } from 'vue'

import {
  GhostDatePicker,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostTagsInput,
  GhostTimePicker,
  GhostTimePickerTrigger,
} from './index'

type Size = 'sm' | 'md' | 'lg'

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  while (attached.length > 0) attached.pop()?.unmount()
})

function attributesOf(render: () => VNode, selector: string) {
  const wrapper = mount({ render }, { attachTo: document.body })
  attached.push(wrapper)
  return wrapper.get(selector).attributes()
}

const parts: Record<string, [(size?: Size) => VNode, string]> = {
  GhostDatePickerInput: [
    (size) =>
      h(GhostDatePicker, null, () => h(GhostDatePickerInput, size && { size })),
    '.ghost-date-picker-input',
  ],
  GhostDatePickerTrigger: [
    (size) =>
      h(GhostDatePicker, null, () =>
        h(GhostDatePickerTrigger, size && { size }),
      ),
    '.ghost-date-picker-trigger',
  ],
  GhostTimePickerTrigger: [
    (size) =>
      h(GhostTimePicker, null, () =>
        h(GhostTimePickerTrigger, size && { size }),
      ),
    '.ghost-time-picker-trigger',
  ],
  GhostTagsInput: [
    (size) => h(GhostTagsInput, size && { size }),
    '.ghost-tags-input',
  ],
}

describe.each(Object.entries(parts))('%s size', (_name, [render, selector]) => {
  it('sets data-size for sm and lg only, and no size attribute', () => {
    for (const size of ['sm', 'lg'] as const) {
      const attributes = attributesOf(() => render(size), selector)
      expect(attributes['data-size']).toBe(size)
      expect(attributes).not.toHaveProperty('size')
    }
    for (const size of ['md', undefined] as const) {
      const attributes = attributesOf(() => render(size), selector)
      expect(attributes).not.toHaveProperty('data-size')
      expect(attributes).not.toHaveProperty('size')
    }
  })
})

it('GhostTagsInput keeps its size off the text input', () => {
  const attributes = attributesOf(
    () => h(GhostTagsInput, { size: 'sm' }),
    'input',
  )
  expect(attributes).not.toHaveProperty('data-size')
  expect(attributes).not.toHaveProperty('size')
})

it('GhostDatePickerInput sets data-block only while block is true', () => {
  const block = (value?: boolean) =>
    attributesOf(
      () =>
        h(GhostDatePicker, null, () =>
          h(GhostDatePickerInput, value === undefined ? {} : { block: value }),
        ),
      '.ghost-date-picker-input',
    )
  expect(block(true)['data-block']).toBe('')
  expect(block(false)).not.toHaveProperty('data-block')
  expect(block()).not.toHaveProperty('data-block')
})
