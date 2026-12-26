import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, ref } from 'vue'

import {
  GhostPasswordInput,
  type GhostPasswordInputExposed,
} from '../../packages/themes/src/index'

describe('themed GhostPasswordInput', () => {
  it('sizes the root and sends other attributes to the input', () => {
    const wrapper = mount(GhostPasswordInput, {
      props: { size: 'sm', block: true, invalid: true },
      attrs: { class: 'mine', id: 'secret', autocomplete: 'new-password' },
    })

    expect(wrapper.classes()).toEqual(['ghost-themed-scope'])
    expect(wrapper.get('.ghost-password-input').attributes()).toEqual({
      class: 'ghost-password-input mine',
      'data-part': 'root',
      'data-size': 'sm',
      'data-block': '',
      'data-state': 'invalid',
    })
    expect(wrapper.get('input').attributes()).toMatchObject({
      id: 'secret',
      autocomplete: 'new-password',
    })
  })

  it('draws a hidden eye that loses its slash while the text is visible', async () => {
    const wrapper = mount(GhostPasswordInput)
    const button = wrapper.get('button')

    expect(button.text()).toBe('')
    expect(button.get('svg').attributes('aria-hidden')).toBe('true')
    expect(button.findAll('path')).toHaveLength(2)
    await button.trigger('click')
    expect(button.findAll('path')).toHaveLength(1)
    expect(wrapper.emitted('update:revealed')).toEqual([[true]])
  })

  it('takes a toggle slot and stays controlled', async () => {
    const wrapper = mount(GhostPasswordInput, {
      props: { modelValue: 'a', revealed: true },
      slots: {
        toggle: ({ revealed }: { revealed: boolean }) =>
          h('i', revealed ? 'shown' : 'hidden'),
      },
    })

    expect(wrapper.get('button').text()).toBe('shown')
    await wrapper.get('button').trigger('click')
    await wrapper.get('input').setValue('ab')
    expect(wrapper.get('button').text()).toBe('shown')
    expect(wrapper.emitted('update:revealed')).toEqual([[false]])
    expect(wrapper.emitted('update:modelValue')).toEqual([['ab']])
  })

  it('exposes the input', () => {
    const exposed = ref<GhostPasswordInputExposed | null>(null)
    const wrapper = mount(() => h(GhostPasswordInput, { ref: exposed }), {
      attachTo: document.body,
    })
    const input = wrapper.get('input').element

    expect(exposed.value?.element).toBe(input)
    exposed.value?.focus()
    expect(document.activeElement).toBe(input)
    exposed.value?.blur()
    expect(document.activeElement).toBe(document.body)
    wrapper.unmount()
  })
})
