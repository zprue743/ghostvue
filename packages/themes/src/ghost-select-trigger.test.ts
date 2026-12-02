import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import {
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  type GhostSelectTriggerExposed,
} from './index'

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  while (attached.length > 0) attached.pop()?.unmount()
  document.body.innerHTML = ''
})

describe('ghost-select-trigger theme wrapper', () => {
  it('merges consumer classes with the themed class and forwards attrs and slots', () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostSelect, null, {
            default: () => [
              h(
                GhostSelectTrigger,
                {
                  id: 'fruit-trigger',
                  class: ['custom-trigger', { 'is-active': true }],
                  'aria-label': 'Fruit',
                },
                () => 'Pick a fruit',
              ),
              h(GhostSelectContent, { portal: false }, () => [
                h(GhostSelectOption, { value: 'apple' }, () => 'Apple'),
              ]),
            ],
          }),
      }),
    )
    attached.push(wrapper)

    const trigger = wrapper.get('#fruit-trigger')
    expect(trigger.element.tagName).toBe('BUTTON')
    expect(trigger.attributes('type')).toBe('button')
    expect(trigger.attributes('role')).toBe('combobox')
    expect(trigger.attributes('data-part')).toBe('trigger')
    expect(trigger.attributes('data-themed')).toBe('')
    expect(trigger.attributes('aria-label')).toBe('Fruit')
    expect(trigger.text()).toBe('Pick a fruit')
    expect(trigger.classes()).toEqual(
      expect.arrayContaining([
        'ghost-select-trigger',
        'custom-trigger',
        'is-active',
      ]),
    )
  })

  it('sets data-block only while block is true', async () => {
    const block = ref(true)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostSelect, null, {
            default: () => [
              h(
                GhostSelectTrigger,
                { block: block.value, 'aria-label': 'Fruit' },
                () => h(GhostSelectValue),
              ),
            ],
          }),
      }),
    )
    attached.push(wrapper)

    const trigger = wrapper.get('[data-part="trigger"]')
    expect(trigger.attributes('data-block')).toBe('')

    block.value = false
    await nextTick()
    expect(trigger.attributes()).not.toHaveProperty('data-block')
  })

  it('forwards as and disabled to the inner trigger', async () => {
    const open = ref(false)
    const disabled = ref(true)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostSelect,
            {
              open: open.value,
              'onUpdate:open': (next: boolean) => {
                open.value = next
              },
            },
            {
              default: () => [
                h(
                  GhostSelectTrigger,
                  {
                    as: 'span',
                    disabled: disabled.value,
                    'aria-label': 'Fruit',
                  },
                  () => h(GhostSelectValue),
                ),
                h(GhostSelectContent, { portal: false }, () => [
                  h(GhostSelectOption, { value: 'apple' }, () => 'Apple'),
                ]),
              ],
            },
          ),
      }),
    )
    attached.push(wrapper)

    const trigger = wrapper.get('[data-part="trigger"]')
    expect(trigger.element.tagName).toBe('SPAN')
    expect(trigger.attributes('aria-disabled')).toBe('true')
    expect(trigger.attributes('tabindex')).toBeUndefined()

    await trigger.trigger('click')
    expect(open.value).toBe(false)
    expect(trigger.attributes('aria-expanded')).toBe('false')

    disabled.value = false
    await nextTick()
    expect(trigger.attributes('aria-disabled')).toBeUndefined()
    expect(trigger.attributes('tabindex')).toBe('0')

    await trigger.trigger('click')
    expect(open.value).toBe(true)
    expect(trigger.attributes('aria-expanded')).toBe('true')
  })

  it('disables a native button trigger', () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostSelect, null, {
            default: () => [
              h(GhostSelectTrigger, { disabled: true, 'aria-label': 'Fruit' }),
            ],
          }),
      }),
    )
    attached.push(wrapper)

    const trigger = wrapper.get('[data-part="trigger"]')
    expect((trigger.element as HTMLButtonElement).disabled).toBe(true)
  })

  it('exposes element, focus, and blur on the inner trigger and returns null after unmount', async () => {
    const triggerRef = ref<GhostSelectTriggerExposed | null>(null)
    const show = ref(true)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          show.value
            ? h(GhostSelect, null, {
                default: () => [
                  h(
                    GhostSelectTrigger,
                    { ref: triggerRef, 'aria-label': 'Fruit' },
                    () => h(GhostSelectValue),
                  ),
                ],
              })
            : null,
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)

    const button = wrapper.get('[data-part="trigger"]').element
    expect(triggerRef.value?.element).toBe(button)

    triggerRef.value?.focus({ preventScroll: true })
    expect(document.activeElement).toBe(button)

    triggerRef.value?.blur()
    expect(document.activeElement).not.toBe(button)

    show.value = false
    await nextTick()
    expect(triggerRef.value).toBeNull()
  })
})
