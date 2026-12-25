import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'

import { GhostIcon } from '../../packages/themes/src/ghost-icon'

describe('themed GhostIcon', () => {
  it('scopes the recipe and forwards props and attributes to the icon', () => {
    const wrapper = mount(GhostIcon, {
      props: { path: 'M8 1v14', viewBox: '0 0 16 16', filled: true },
      attrs: { 'aria-label': 'Passed', class: 'status' },
    })

    expect(wrapper.classes()).toEqual(['ghost-themed-scope'])
    const icon = wrapper.get('svg')
    expect(icon.classes()).toEqual(['ghost-icon', 'status'])
    expect(icon.attributes()).toMatchObject({
      'aria-label': 'Passed',
      fill: 'currentColor',
      role: 'img',
      viewBox: '0 0 16 16',
    })
    expect(icon.get('path').attributes('d')).toBe('M8 1v14')
  })

  it('forwards slot content', () => {
    const wrapper = mount(GhostIcon, {
      slots: { default: () => h('svg', { class: 'library-icon' }) },
    })

    expect(wrapper.find('span.ghost-icon > svg.library-icon').exists()).toBe(
      true,
    )
  })
})
