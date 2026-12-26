import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, ref } from 'vue'

import {
  GhostInput,
  GhostInputGroup,
  GhostInputGroupText,
  type GhostInputGroupControlProps,
  type GhostInputGroupExposed,
  type GhostInputGroupTextExposed,
} from '../../packages/themes/src/index'

describe('themed GhostInputGroup', () => {
  it('scopes both parts and forwards props, attributes and slot props', () => {
    const wrapper = mount(GhostInputGroup, {
      props: { id: 'price', invalid: true, required: true, size: 'lg' },
      attrs: { class: 'mine', 'aria-describedby': 'hint' },
      slots: {
        default: (control: GhostInputGroupControlProps) => [
          h(GhostInput, control),
          h(
            GhostInputGroupText,
            { decorative: true, class: 'icon' },
            () => 'x',
          ),
        ],
      },
    })

    expect(wrapper.classes()).toEqual(['ghost-themed-scope'])
    expect(wrapper.get('.ghost-input-group').attributes()).toEqual({
      class: 'ghost-input-group mine',
      'data-part': 'root',
      'data-size': 'lg',
      'data-state': 'invalid',
    })
    expect(wrapper.get('input').attributes()).toMatchObject({
      id: 'price',
      'aria-describedby': 'hint',
      required: '',
    })
    expect(
      wrapper.get('.ghost-themed-scope > .ghost-input-group-text').attributes(),
    ).toMatchObject({
      class: 'ghost-input-group-text icon',
      'aria-hidden': 'true',
    })
  })

  it('omits the visual attributes for the default size', async () => {
    const wrapper = mount(GhostInputGroup, {
      props: { id: 'price' },
      slots: { default: '<input id="price" />' },
    })
    const group = wrapper.get('.ghost-input-group')
    expect(group.attributes('data-size')).toBeUndefined()
    expect(group.attributes('data-block')).toBeUndefined()

    await wrapper.setProps({ block: true })
    expect(group.attributes('data-block')).toBe('')
  })

  it('exposes the elements and focuses the control', () => {
    const group = ref<GhostInputGroupExposed | null>(null)
    const text = ref<GhostInputGroupTextExposed | null>(null)
    const wrapper = mount(
      () =>
        h(
          GhostInputGroup,
          { ref: group },
          {
            default: (control: GhostInputGroupControlProps) => [
              h(GhostInputGroupText, { ref: text }, () => 'kg'),
              h(GhostInput, control),
            ],
          },
        ),
      { attachTo: document.body },
    )

    expect(group.value?.element).toBe(wrapper.get('.ghost-input-group').element)
    expect(text.value?.element).toBe(
      wrapper.get('.ghost-input-group-text').element,
    )
    group.value?.focus()
    expect(document.activeElement).toBe(wrapper.get('input').element)
    wrapper.unmount()
  })
})
