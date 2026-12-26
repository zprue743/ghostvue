import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'

import {
  GhostNavigationMenu,
  GhostNavigationMenuContent,
  GhostNavigationMenuItem,
  GhostNavigationMenuList,
  GhostNavigationMenuTrigger,
  type GhostNavigationMenuExposed,
} from '../../packages/themes/src/index'

describe('themed GhostNavigationMenu', () => {
  it('forwards props, attributes, slots, events and elements', async () => {
    const onUpdate = vi.fn()
    const refs = {
      menu: ref<GhostNavigationMenuExposed | null>(null),
      list: ref<GhostNavigationMenuExposed | null>(null),
      item: ref<GhostNavigationMenuExposed | null>(null),
      trigger: ref<GhostNavigationMenuExposed | null>(null),
      content: ref<GhostNavigationMenuExposed | null>(null),
    }
    const wrapper = mount(
      () =>
        h(
          GhostNavigationMenu,
          {
            ref: refs.menu,
            'aria-label': 'Main',
            class: 'mine',
            'onUpdate:modelValue': onUpdate,
          },
          () =>
            h(GhostNavigationMenuList, { ref: refs.list }, () =>
              h(GhostNavigationMenuItem, { ref: refs.item, value: 'a' }, () => [
                h(
                  GhostNavigationMenuTrigger,
                  { ref: refs.trigger, title: 'More' },
                  {
                    default: ({ open }: { open: boolean }) =>
                      open ? 'Less' : 'More',
                  },
                ),
                h(
                  GhostNavigationMenuContent,
                  {
                    ref: refs.content,
                    id: 'panel',
                    'data-width': 'full',
                    style: { color: 'red' },
                  },
                  () => 'Panel',
                ),
              ]),
            ),
        ),
      { attachTo: document.body },
    )
    const root = wrapper.get('.ghost-themed-scope > nav.mine')
    expect(refs.menu.value?.element).toBe(root.element)
    expect(refs.list.value?.element).toBe(wrapper.get('ul').element)
    expect(refs.item.value?.element).toBe(wrapper.get('li').element)
    expect(refs.content.value?.element).toBeNull()
    const trigger = wrapper.get('button')
    expect(refs.trigger.value?.element).toBe(trigger.element)
    expect(trigger.attributes('title')).toBe('More')
    expect(trigger.text()).toBe('More')

    await trigger.trigger('click')
    expect(onUpdate.mock.calls).toEqual([['a']])
    expect(trigger.text()).toBe('Less')
    const panel = wrapper.get<HTMLElement>('#panel')
    expect(refs.content.value?.element).toBe(panel.element)
    expect(trigger.attributes('aria-controls')).toBe('panel')
    expect(panel.element.style.color).toBe('red')
    await vi.waitFor(() => {
      expect(
        panel.element.style.getPropertyValue('--_ghost-navigation-menu-x'),
      ).toMatch(/px$/)
    })

    wrapper.unmount()
    await nextTick()
    expect(refs.menu.value?.element ?? null).toBeNull()
  })
})
