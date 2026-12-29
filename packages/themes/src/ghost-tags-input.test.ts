import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, ref } from 'vue'

import { GhostTagsInput, type GhostTagsInputExposed } from './ghost-tags-input'

afterEach(() => {
  document.body.innerHTML = ''
})

function editor() {
  const field = ref<GhostTagsInputExposed | null>(null)
  const updates: string[][] = []
  const wrapper = mount(
    () =>
      h(GhostTagsInput, {
        ref: field,
        defaultValue: ['vue'],
        'onUpdate:modelValue': (next: string[]) => {
          updates.push(next)
        },
      }),
    { attachTo: document.body },
  )
  return { wrapper, field, updates }
}

describe('themed GhostTagsInput', () => {
  it('takes focus from the entry with blur() and keeps the draft', async () => {
    const { wrapper, field, updates } = editor()
    const entry = wrapper.get('input')
    await entry.setValue('unfinished')
    field.value?.focus()
    expect(document.activeElement).toBe(entry.element)

    field.value?.blur()
    expect(document.activeElement).toBe(document.body)
    expect(entry.element.value).toBe('unfinished')
    expect(updates).toEqual([])
    wrapper.unmount()
  })

  it('leaves a focused remove button alone on blur()', () => {
    const { wrapper, field } = editor()
    const remove = wrapper.get<HTMLButtonElement>('[data-part=remove]').element
    remove.focus()
    field.value?.blur()
    expect(document.activeElement).toBe(remove)
    wrapper.unmount()
  })
})
