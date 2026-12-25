import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'

import {
  GhostFloatingActionBar,
  type GhostFloatingActionBarExposed,
} from '../../packages/themes/src/ghost-floating-action-bar'

describe('themed GhostFloatingActionBar', () => {
  it('forwards props, attributes, slots and the exposed members', async () => {
    const target = document.createElement('button')
    document.body.append(target)
    const wrapper = mount(GhostFloatingActionBar, {
      attachTo: document.body,
      props: {
        open: false,
        label: 'File actions',
        returnFocus: () => target,
        messages: { opened: (label: string) => `${label} ready` },
      },
      attrs: { class: 'mine' },
      slots: {
        summary: '3 selected',
        default: h('button', { id: 'archive' }, 'Archive'),
      },
    })
    const exposed = wrapper.vm as unknown as GhostFloatingActionBarExposed
    expect(exposed.element).toBeNull()
    expect(wrapper.classes()).toEqual(['ghost-themed-scope'])

    await wrapper.setProps({ open: true })
    const bar = wrapper.get('.ghost-floating-action-bar')
    expect(bar.classes()).toContain('mine')
    expect(exposed.element).toBe(bar.element)
    expect(wrapper.get('[data-part="summary"]').text()).toBe('3 selected')
    expect(wrapper.get('[role="toolbar"]').attributes('aria-label')).toBe(
      'File actions',
    )
    expect(wrapper.get('[role="status"]').text()).toBe('File actions ready')

    exposed.focus()
    expect(document.activeElement).toBe(wrapper.get('#archive').element)
    await wrapper.setProps({ open: false })
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(target)
    wrapper.unmount()
    target.remove()
  })
})
