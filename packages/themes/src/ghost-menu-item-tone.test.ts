import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick, ref, type Component, type VNode } from 'vue'

import {
  GhostContextMenu,
  GhostContextMenuItem,
  GhostDropdownMenu,
  GhostDropdownMenuItem,
  GhostMenubar,
  GhostMenubarItem,
  GhostMenubarMenu,
} from './index'

const menus: { name: string; roots: Component[]; item: Component }[] = [
  {
    name: 'GhostDropdownMenuItem',
    roots: [GhostDropdownMenu],
    item: GhostDropdownMenuItem,
  },
  {
    name: 'GhostContextMenuItem',
    roots: [GhostContextMenu],
    item: GhostContextMenuItem,
  },
  {
    name: 'GhostMenubarItem',
    roots: [GhostMenubar, GhostMenubarMenu],
    item: GhostMenubarItem,
  },
]

describe.each(menus)('$name tone', ({ roots, item: Item }) => {
  it('follows the prop and writes data-tone for danger only', async () => {
    const tone = ref<'neutral' | 'danger' | undefined>()
    const wrapper = mount(() =>
      roots.reduceRight<() => VNode>(
        (render, root) => () => h(root, null, { default: render }),
        () => h(Item, { tone: tone.value }, () => 'Delete'),
      )(),
    )
    const hook = () => wrapper.get('[data-part="item"]').attributes('data-tone')
    expect(hook()).toBeUndefined()

    tone.value = 'danger'
    await nextTick()
    expect(hook()).toBe('danger')

    tone.value = 'neutral'
    await nextTick()
    expect(hook()).toBeUndefined()
  })
})
