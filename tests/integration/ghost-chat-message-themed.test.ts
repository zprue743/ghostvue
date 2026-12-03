import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'

import { GhostChatMessage } from '../../packages/themes/src/index'

describe('themed GhostChatMessage', () => {
  it('marks the article root as themed without an extra wrapper', () => {
    const wrapper = mount(GhostChatMessage, {
      props: { side: 'end', status: 'typing', typingLabel: 'Ada is typing' },
      slots: { header: () => h('span', 'Ada') },
      attrs: { class: 'mine' },
    })
    const root = wrapper.get('article').element
    expect(root.tagName).toBe('ARTICLE')
    expect(root.getAttribute('data-themed')).toBe('')
    expect(root.getAttribute('data-side')).toBe('end')
    expect(root.getAttribute('data-status')).toBe('typing')
    expect(root.classList.contains('mine')).toBe(true)
    expect(root.getAttribute('aria-labelledby')).toBe(
      wrapper.get('[data-part="header"]').attributes('id'),
    )
    expect(wrapper.get('[data-part="typing"]').text()).toBe('Ada is typing')
  })
})
