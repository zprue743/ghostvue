import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'

import {
  GhostAvatarGroup,
  type GhostAvatarGroupExposed,
} from '../../packages/themes/src/ghost-avatar-group'

const items = [
  { id: 'ada', name: 'Ada Lovelace' },
  { id: 'grace', name: 'Grace Hopper' },
  { id: 'alan', name: 'Alan Turing' },
]

describe('themed GhostAvatarGroup', () => {
  it('renders themed avatars in the group size, with names as text', async () => {
    const wrapper = mount(GhostAvatarGroup, {
      props: { items, max: 2, size: 'sm' },
      attrs: { 'aria-label': 'Members', class: 'mine' },
    })
    const root = wrapper.get('span.ghost-themed-scope > ul.ghost-avatar-group')
    expect(root.classes()).toContain('mine')
    expect(root.attributes('data-size')).toBe('sm')
    const avatars = root.findAll('.ghost-avatar')
    expect(avatars).toHaveLength(2)
    for (const avatar of avatars) {
      expect(avatar.attributes('data-size')).toBe('sm')
      expect(avatar.attributes('aria-hidden')).toBe('true')
    }
    expect(
      root.findAll('.ghost-visually-hidden').map((text) => text.text()),
    ).toEqual(['Ada Lovelace', 'Grace Hopper', '1 more'])
    expect((wrapper.vm as unknown as GhostAvatarGroupExposed).element).toBe(
      root.element,
    )
    await wrapper.setProps({ size: 'md' })
    expect(root.attributes('data-size')).toBeUndefined()
    expect(root.get('.ghost-avatar').attributes('data-size')).toBeUndefined()
  })

  it('replaces both defaults with the slots', () => {
    const wrapper = mount(GhostAvatarGroup, {
      props: { items, max: 1 },
      attrs: { 'aria-label': 'Members' },
      slots: {
        item: ({ item }: { item: { name: string } }) => h('a', item.name),
        overflow: ({ hiddenCount }: { hiddenCount: number }) =>
          h('button', `Show ${String(hiddenCount)}`),
      },
    })
    expect(wrapper.find('.ghost-avatar').exists()).toBe(false)
    expect(wrapper.find('[aria-hidden]').exists()).toBe(false)
    expect(wrapper.get('a').text()).toBe('Ada Lovelace')
    expect(wrapper.get('button').text()).toBe('Show 2')
  })
})
