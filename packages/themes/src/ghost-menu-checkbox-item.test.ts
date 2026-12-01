import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref, type Component } from 'vue'

import { GhostContextMenuCheckboxItem } from './ghost-context-menu-checkbox-item'
import { GhostDropdownMenuCheckboxItem } from './ghost-dropdown-menu-checkbox-item'
import { GhostMenubarCheckboxItem } from './ghost-menubar-checkbox-item'

/**
 * The themed wrappers declare both model names so plain `v-model` reaches the
 * headless item as a prop rather than an untyped fallthrough attribute. The
 * items render without a menu root here; only the model wiring is under test.
 */
const wrappers: { name: string; component: Component }[] = [
  {
    name: 'GhostDropdownMenuCheckboxItem',
    component: GhostDropdownMenuCheckboxItem,
  },
  {
    name: 'GhostContextMenuCheckboxItem',
    component: GhostContextMenuCheckboxItem,
  },
  { name: 'GhostMenubarCheckboxItem', component: GhostMenubarCheckboxItem },
]

describe.each(wrappers)('$name theme wrapper', ({ component }) => {
  it('forwards plain v-model and emits under both model names', async () => {
    const model = ref(false)
    const checkedUpdates: boolean[] = []
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            component,
            {
              modelValue: model.value,
              'onUpdate:modelValue': (next: boolean) => {
                model.value = next
              },
              'onUpdate:checked': (next: boolean) => {
                checkedUpdates.push(next)
              },
            },
            () => 'Word wrap',
          ),
      }),
    )
    const item = wrapper.get('[role="menuitemcheckbox"]')
    expect(item.attributes('aria-checked')).toBe('false')

    await item.trigger('click')
    expect(model.value).toBe(true)
    expect(checkedUpdates).toEqual([true])
    expect(item.attributes('aria-checked')).toBe('true')
  })

  it('keeps v-model:checked working', async () => {
    const checked = ref(true)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            component,
            {
              checked: checked.value,
              'onUpdate:checked': (next: boolean) => {
                checked.value = next
              },
            },
            () => 'Line numbers',
          ),
      }),
    )
    const item = wrapper.get('[role="menuitemcheckbox"]')

    await item.trigger('click')
    expect(checked.value).toBe(false)
    expect(item.attributes('aria-checked')).toBe('false')
  })
})
