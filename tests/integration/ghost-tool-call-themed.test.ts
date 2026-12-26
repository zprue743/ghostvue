import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'

import {
  GhostToolCall,
  type GhostToolCallExposed,
} from '../../packages/themes/src/index'

describe('themed GhostToolCall', () => {
  it('forwards props, events, slots, attributes and the ref', async () => {
    const component = ref<GhostToolCallExposed | null>(null)
    const decide = vi.fn()
    const setOpen = vi.fn()
    const input = { path: 'a.txt' }
    const wrapper = mount(
      () =>
        h(
          GhostToolCall,
          {
            ref: component,
            callId: 'call-1',
            name: 'delete_file',
            status: 'awaiting-approval',
            input,
            class: 'mine',
            onDecide: decide,
            'onUpdate:open': setOpen,
          },
          { footer: ({ status }: { status: string }) => status },
        ),
      { attachTo: document.body },
    )
    const root = wrapper.get<HTMLElement>('.ghost-tool-call')
    expect(wrapper.classes()).toEqual(['ghost-themed-scope'])
    expect(root.classes()).toEqual(['ghost-tool-call', 'mine'])
    expect(root.attributes('data-themed')).toBe('')
    expect(component.value?.element).toBe(root.element)
    expect(root.get("[data-part='footer']").text()).toBe('awaiting-approval')

    await root.get("[data-part='approve']").trigger('click')
    expect(decide.mock.calls).toEqual([
      [{ callId: 'call-1', decision: 'approve', input }],
    ])

    component.value?.focus()
    expect(document.activeElement).toBe(
      root.get("[data-part='trigger']").element,
    )
    await root.get("[data-part='trigger']").trigger('click')
    await nextTick()
    expect(setOpen.mock.calls).toEqual([[false]])
    wrapper.unmount()
  })
})
