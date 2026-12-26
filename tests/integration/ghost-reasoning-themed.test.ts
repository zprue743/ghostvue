import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, ref } from 'vue'

import {
  GhostReasoning,
  type GhostReasoningExposed,
} from '../../packages/themes/src/index'

describe('themed GhostReasoning', () => {
  it('adds the theme mark and nothing else to the headless markup', async () => {
    const component = ref<GhostReasoningExposed | null>(null)
    const onUpdateOpen = vi.fn()
    const wrapper = mount(
      () =>
        h(
          GhostReasoning,
          {
            ref: component,
            class: 'mine',
            status: 'streaming',
            messages: { streaming: 'Working on it' },
            'onUpdate:open': onUpdateOpen,
          },
          { default: () => 'Searched the docs' },
        ),
      { attachTo: document.body },
    )
    const root = wrapper.get('.ghost-reasoning')
    expect(root.element).toBe(wrapper.element)
    expect(root.classes()).toContain('mine')
    expect(root.attributes('data-themed')).toBe('')
    // The panel animates only with its own mark and inner row.
    const content = wrapper.get('[data-part="content"]')
    expect(content.attributes('data-themed')).toBe('')
    expect(content.find('[data-part="content-inner"]').exists()).toBe(true)

    const button = wrapper.get('button')
    expect(button.text()).toBe('Working on it')
    expect(component.value?.element).toBe(root.element)
    component.value?.focus()
    expect(document.activeElement).toBe(button.element)
    await button.trigger('click')
    expect(onUpdateOpen.mock.calls).toEqual([[false]])
    expect(button.attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })

  it('does not turn an omitted boolean into a controlled false', () => {
    const wrapper = mount(GhostReasoning, {
      props: { status: 'streaming' },
      slots: { default: () => 'Searched the docs' },
    })
    expect(wrapper.get('button').attributes('aria-expanded')).toBe('true')
  })
})
