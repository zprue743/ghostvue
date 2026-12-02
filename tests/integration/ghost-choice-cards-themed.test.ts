import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import {
  GhostCheckboxCard,
  GhostCheckboxGroup,
  GhostRadioCard,
  GhostRadioGroup,
  type GhostCheckboxCardExposed,
  type GhostRadioCardExposed,
} from '../../packages/themes/src/index'

describe('themed choice cards', () => {
  it('forwards props, slots, attributes and exposed members on GhostRadioCard', () => {
    const exposed = ref<GhostRadioCardExposed | null>(null)
    const onChange = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostRadioGroup,
            { name: 'room', defaultValue: 'ocean', size: 'lg' },
            () => [
              h(
                GhostRadioCard,
                {
                  ref: exposed,
                  value: 'ocean',
                  id: 'room-ocean',
                  class: 'room-card',
                  onChange,
                },
                {
                  default: () => 'Ocean suite',
                  description: () => 'King bed',
                },
              ),
              h(
                GhostRadioCard,
                { value: 'loft', id: 'room-loft', disabled: true },
                { default: () => 'Loft' },
              ),
            ],
          ),
      }),
      { attachTo: document.body },
    )
    const root = wrapper.get('label.ghost-radio-card')
    const input = wrapper.get('#room-ocean')

    expect(root.classes()).toContain('room-card')
    expect(root.attributes('data-state')).toBe('checked')
    expect(root.get('[data-part="description"]').text()).toBe('King bed')
    expect(input.attributes('name')).toBe('room')
    expect(root.element.closest('.ghost-themed-scope')).not.toBeNull()
    expect(
      wrapper.get('#room-loft').element.closest('label')?.dataset['disabled'],
    ).toBe('')

    expect(exposed.value?.element).toBe(root.element)
    expect(exposed.value?.inputElement).toBe(input.element)
    exposed.value?.focus()
    expect(document.activeElement).toBe(input.element)
    exposed.value?.blur()
    expect(document.activeElement).not.toBe(input.element)

    ;(root.element as HTMLElement).click()
    expect(onChange).not.toHaveBeenCalled()
    wrapper.get('#room-loft').element.closest('label')?.click()
    expect(onChange).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('forwards props, slots, attributes and exposed members on GhostCheckboxCard', () => {
    const exposed = ref<GhostCheckboxCardExposed | null>(null)
    const model = ref<string[]>([])
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostCheckboxGroup,
            {
              name: 'extras',
              modelValue: model.value,
              'onUpdate:modelValue': (next: string[]) => {
                model.value = next
              },
            },
            () => [
              h(
                GhostCheckboxCard,
                { ref: exposed, value: 'parking', id: 'extra-parking' },
                {
                  default: () => 'Parking',
                  description: () => 'Covered garage',
                },
              ),
            ],
          ),
      }),
      { attachTo: document.body },
    )
    const root = wrapper.get('label.ghost-checkbox-card')
    const input = wrapper.get('#extra-parking')

    expect(input.attributes('name')).toBe('extras')
    expect(exposed.value?.element).toBe(root.element)
    expect(exposed.value?.inputElement).toBe(input.element)
    ;(root.element as HTMLElement).click()
    expect(model.value).toEqual(['parking'])
    exposed.value?.focus()
    expect(document.activeElement).toBe(input.element)
    wrapper.unmount()
  })
})
