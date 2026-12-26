import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'

import {
  GhostEditable,
  type GhostEditableExposed,
} from '../../packages/themes/src/index'

describe('themed GhostEditable', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('adds the size and block hooks and forwards props, slots and attributes', async () => {
    const wrapper = mount(GhostEditable, {
      props: { label: 'Title', defaultValue: 'A', name: 'title' },
      attrs: { class: 'mine', maxlength: 5 },
      slots: { display: ({ value }: { value: string }) => `#${value}` },
      attachTo: document.body,
    })
    const root = wrapper.get('.ghost-editable')
    expect(root.classes()).toContain('mine')
    expect(root.attributes()).toHaveProperty('data-themed')
    expect(root.attributes()).not.toHaveProperty('data-size')
    expect(wrapper.get('button').text()).toBe('#A')
    await wrapper.setProps({ size: 'lg', block: true })
    expect(root.attributes()).toMatchObject({
      'data-size': 'lg',
      'data-block': '',
    })
    await wrapper.get('button').trigger('click')
    await nextTick()
    const field = wrapper.get<HTMLInputElement>('[type="text"]')
    expect(field.element.maxLength).toBe(5)
    await field.setValue('B')
    await field.trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('cancel')).toEqual([
      [{ reason: 'user', draft: 'B' }],
    ])
    await wrapper.get('button').trigger('click')
    await wrapper.get('[type="text"]').setValue('C')
    await wrapper.get('[type="text"]').trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['C']])
    expect(wrapper.emitted('update:editing')).toHaveLength(4)
  })

  it('forwards the exposed methods', async () => {
    const editable = ref<GhostEditableExposed | null>(null)
    const wrapper = mount(
      {
        components: { GhostEditable },
        setup: () => ({ editable }),
        template: '<GhostEditable ref="editable" label="Title" />',
      },
      { attachTo: document.body },
    )
    expect(editable.value?.element).toBe(wrapper.get('button').element)
    editable.value?.edit()
    await nextTick()
    await nextTick()
    expect(editable.value?.element).toBe(document.activeElement)
    expect(editable.value?.commit()).toBe(true)
    await nextTick()
    await nextTick()
    editable.value?.edit()
    await nextTick()
    editable.value?.cancel()
    await nextTick()
    expect(wrapper.find('button').exists()).toBe(true)
  })
})
