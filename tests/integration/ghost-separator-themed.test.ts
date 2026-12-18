import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'

import { GhostSeparator } from '../../packages/themes/src/ghost-separator'

describe('themed GhostSeparator', () => {
  it('attaches the recipe to the root without a wrapper element', () => {
    const wrapper = mount(GhostSeparator, {
      props: { orientation: 'vertical' },
      attrs: { class: 'toolbar-rule' },
    })
    const root = wrapper.get('[role="separator"]').element

    // The separator is the component root: nothing wraps it.
    expect(wrapper.html()).toMatch(/^<div[^>]*role="separator"/)
    expect(wrapper.find('.ghost-themed-scope').exists()).toBe(false)
    expect(root.classList).toContain('ghost-separator')
    expect(root.classList).toContain('toolbar-rule')
    expect(root.hasAttribute('data-themed')).toBe(true)
    expect(root.getAttribute('role')).toBe('separator')
    expect(root.getAttribute('aria-orientation')).toBe('vertical')
    expect(root.getAttribute('data-orientation')).toBe('vertical')
  })

  it('renders as="li" as a direct child of the list', async () => {
    const List = defineComponent({
      setup: () => () =>
        h('ul', [
          h('li', 'Rename'),
          h(GhostSeparator, { as: 'li' }),
          h('li', 'Delete'),
        ]),
    })

    const html = await renderToString(h(List))
    expect(html).not.toContain('<span')

    const wrapper = mount(List)
    const items = wrapper.get('ul').element.children
    expect([...items].map((item) => item.tagName)).toEqual(['LI', 'LI', 'LI'])
    expect(items[1]?.getAttribute('role')).toBe('separator')
    expect(items[1]?.hasAttribute('data-themed')).toBe(true)
  })
})
