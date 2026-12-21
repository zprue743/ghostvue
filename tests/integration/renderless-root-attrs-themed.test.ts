import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, type Component } from 'vue'

import {
  GhostCollapsible,
  GhostDatePicker,
  GhostDialog,
  GhostDrawer,
  GhostPopover,
  GhostSelect,
} from '../../packages/themes/src/index'

// The themed roots render no element either (the date picker's scope span
// holds no attributes), so they forward attributes to the headless root, which
// reports them with GHOST124.
const themedRoots: readonly {
  readonly name: string
  readonly component: Component
}[] = [
  { name: 'GhostCollapsible', component: GhostCollapsible },
  { name: 'GhostDatePicker', component: GhostDatePicker },
  { name: 'GhostDialog', component: GhostDialog },
  { name: 'GhostDrawer', component: GhostDrawer },
  { name: 'GhostPopover', component: GhostPopover },
  { name: 'GhostSelect', component: GhostSelect },
]

afterEach(() => {
  vi.restoreAllMocks()
})

describe('themed renderless roots', () => {
  it.each(themedRoots)(
    'themed $name logs GHOST124 once instead of the Vue fragment warning',
    ({ name, component }) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const vueWarnings: string[] = []
      const wrapper = mount(
        defineComponent({
          setup: () => () =>
            h(component, { class: 'crew__root' }, () => h('span', 'Child')),
        }),
        {
          global: {
            config: {
              warnHandler: (message) => {
                vueWarnings.push(message)
              },
            },
          },
        },
      )

      const ghostWarnings = warn.mock.calls
        .map(([message]) => String(message))
        .filter((message) => message.includes('[ghostvue GHOST124]'))
      expect(ghostWarnings).toEqual([
        expect.stringContaining(
          `[ghostvue GHOST124] ${name} renders no element, so the attributes passed to it (class) are dropped.`,
        ),
      ])
      expect(vueWarnings).toEqual([])
      expect(wrapper.find('.crew__root').exists()).toBe(false)
      wrapper.unmount()
    },
  )
})
