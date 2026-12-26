import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'

import {
  GhostPinInput,
  type GhostPinInputCell,
  type GhostPinInputExposed,
} from '../../packages/themes/src/index'

describe('themed GhostPinInput', () => {
  it('sizes the root and sends other attributes to the input', () => {
    const wrapper = mount(GhostPinInput, {
      props: { size: 'sm', length: 4, invalid: true, mask: true },
      attrs: { class: 'mine', id: 'pin', name: 'pin' },
    })

    expect(wrapper.classes()).toEqual(['ghost-themed-scope'])
    expect(wrapper.get('.ghost-pin-input').attributes()).toMatchObject({
      class: 'ghost-pin-input mine',
      'data-part': 'root',
      'data-size': 'sm',
      'data-state': 'invalid',
    })
    expect(wrapper.get('input').attributes()).toMatchObject({
      id: 'pin',
      name: 'pin',
      type: 'password',
    })
    expect(wrapper.findAll('[data-part="cell"]')).toHaveLength(4)
  })

  it('passes the events and the cell slot on, and stays controlled', async () => {
    const wrapper = mount(GhostPinInput, {
      props: { modelValue: '12', length: 3 },
      slots: {
        cell: ({ index, character }: GhostPinInputCell) =>
          h('i', `${String(index)}:${character}`),
      },
    })

    expect(wrapper.text()).toBe('0:11:22:')
    await wrapper.get('input').setValue('123')
    expect(wrapper.emitted('update:modelValue')).toEqual([['123']])
    expect(wrapper.emitted('complete')).toEqual([['123']])
    await nextTick()
    expect(wrapper.text()).toBe('0:11:22:')
  })

  it('exposes the input and its methods', async () => {
    const exposed = ref<GhostPinInputExposed | null>(null)
    const wrapper = mount(
      () => h(GhostPinInput, { ref: exposed, defaultValue: '12' }),
      { attachTo: document.body },
    )
    const input = wrapper.get('input').element

    expect(exposed.value?.element).toBe(input)
    exposed.value?.focus()
    expect(document.activeElement).toBe(input)
    exposed.value?.blur()
    expect(document.activeElement).toBe(document.body)
    exposed.value?.clear()
    await nextTick()
    expect(input.value).toBe('')
    expect(document.activeElement).toBe(input)
    wrapper.unmount()
  })
})
