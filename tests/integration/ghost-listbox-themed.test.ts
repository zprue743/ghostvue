import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'

import {
  GhostListbox,
  type GhostListboxExposed,
} from '../../packages/themes/src/ghost-listbox'
import { GhostListboxGroup } from '../../packages/themes/src/ghost-listbox-group'
import { GhostListboxLabel } from '../../packages/themes/src/ghost-listbox-label'
import { GhostListboxOption } from '../../packages/themes/src/ghost-listbox-option'

function options() {
  return [
    h(GhostListboxGroup, null, () => [
      h(GhostListboxLabel, null, () => 'Today'),
      h(GhostListboxOption, { value: 'a' }, () => 'Alpha'),
      h(GhostListboxOption, { value: 'b', disabled: true }, () => 'Bravo'),
      h(GhostListboxOption, { value: 'c' }, () => 'Charlie'),
    ]),
  ]
}

describe('themed GhostListbox', () => {
  it('marks every part data-themed and keeps the headless semantics', () => {
    const wrapper = mount(GhostListbox, {
      props: { defaultValue: 'a' },
      attrs: { 'aria-label': 'Letters', class: 'letters' },
      slots: { default: options },
    })
    const root = wrapper.get('[role="listbox"]')
    expect(root.attributes('data-themed')).toBe('')
    expect(root.classes()).toEqual(['ghost-listbox', 'letters'])
    for (const part of ['option', 'group', 'label']) {
      for (const node of wrapper.findAll(`[data-part="${part}"]`)) {
        expect(node.attributes('data-themed')).toBe('')
      }
    }
    expect(wrapper.get('[data-value="a"]').attributes('aria-selected')).toBe(
      'true',
    )
    expect(wrapper.get('[role="group"]').attributes('aria-labelledby')).toBe(
      wrapper.get('[data-part="label"]').attributes('id'),
    )
    wrapper.unmount()
  })

  it('forwards multiple, v-model, and exposes focusOption', async () => {
    const onUpdate = vi.fn()
    const wrapper = mount(GhostListbox, {
      props: {
        multiple: true,
        modelValue: ['a'],
        selectionBehavior: 'replace',
        'onUpdate:modelValue': onUpdate,
      },
      attrs: { 'aria-label': 'Letters' },
      slots: { default: options },
      attachTo: document.body,
    })
    await nextTick()
    expect(
      wrapper.get('[role="listbox"]').attributes('aria-multiselectable'),
    ).toBe('true')
    await wrapper.get('[data-value="c"]').trigger('click', { shiftKey: true })
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith(['a', 'c'])

    const exposed = wrapper.vm as unknown as GhostListboxExposed
    expect(exposed.element).toBe(wrapper.get('[role="listbox"]').element)
    expect(exposed.focusOption('c')).toBe(true)
    expect(document.activeElement).toBe(wrapper.get('[data-value="c"]').element)
    expect(exposed.focusOption('b')).toBe(false)
    wrapper.unmount()
  })
})
