import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import {
  GhostBadge,
  type GhostBadgeExposed,
} from '../../packages/themes/src/ghost-badge'

describe('themed GhostBadge', () => {
  it('omits default visual hooks so CSS can treat missing as soft/neutral/sm', () => {
    const wrapper = mount(GhostBadge, { slots: { default: 'Active' } })
    const root = wrapper.get('.ghost-badge')

    expect(wrapper.get('.ghost-themed-scope').classes()).toContain(
      'ghost-themed-scope',
    )
    expect(root.attributes('data-variant')).toBeUndefined()
    expect(root.attributes('data-tone')).toBeUndefined()
    expect(root.attributes('data-size')).toBeUndefined()
    expect(root.text()).toBe('Active')
    wrapper.unmount()
  })

  it('sets data-* hooks only for non-default visual props', () => {
    const wrapper = mount(GhostBadge, {
      props: { variant: 'solid', tone: 'danger', size: 'md' },
      slots: { default: 'Overdue' },
    })
    const root = wrapper.get('.ghost-badge')

    expect(root.attributes('data-variant')).toBe('solid')
    expect(root.attributes('data-tone')).toBe('danger')
    expect(root.attributes('data-size')).toBe('md')
    wrapper.unmount()
  })

  it('sets data-tone for the success and warning status tones', () => {
    for (const tone of ['success', 'warning'] as const) {
      const wrapper = mount(GhostBadge, {
        props: { tone },
        slots: { default: tone === 'success' ? 'Paid' : 'Due soon' },
      })
      const root = wrapper.get('.ghost-badge')

      expect(root.attributes('data-tone')).toBe(tone)
      expect(root.attributes('data-variant')).toBeUndefined()
      wrapper.unmount()
    }
  })

  it('renders a dot whose text is hidden visually but stays in the page', () => {
    const wrapper = mount(GhostBadge, {
      props: { dot: true, tone: 'success' },
      slots: { default: 'Online' },
    })
    const root = wrapper.get('.ghost-badge')

    expect(root.attributes('data-dot')).toBe('')
    expect(root.text()).toBe('Online')
    const text = root.get('.ghost-visually-hidden')
    expect(text.text()).toBe('Online')
    expect(text.attributes('aria-hidden')).toBeUndefined()
    wrapper.unmount()
  })

  it('renders a dot without text as an empty element', () => {
    const wrapper = mount(GhostBadge, { props: { dot: true } })

    expect(wrapper.get('.ghost-badge').element.childElementCount).toBe(0)
    expect(wrapper.text()).toBe('')
    wrapper.unmount()
  })

  it('keeps its markup without the dot prop', () => {
    const wrapper = mount(GhostBadge, { slots: { default: 'Active' } })

    expect(wrapper.html()).toBe(
      '<span class="ghost-themed-scope"><span class="ghost-badge" data-part="root">Active</span></span>',
    )
    wrapper.unmount()
  })

  it('forwards attrs onto the unstyled span and exposes that element', () => {
    const wrapper = mount(GhostBadge, {
      attrs: { class: 'meta', id: 'row-status', 'aria-label': '12 unread' },
      slots: { default: '12' },
    })
    const exposed = wrapper.vm as unknown as GhostBadgeExposed
    const root = wrapper.get('.ghost-badge')

    expect(root.classes()).toContain('meta')
    expect(root.attributes('id')).toBe('row-status')
    expect(root.attributes('aria-label')).toBe('12 unread')
    expect(exposed.element).toBe(root.element)

    wrapper.unmount()
    expect(exposed.element).toBeNull()
  })
})
