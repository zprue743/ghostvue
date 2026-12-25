import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, type Component } from 'vue'

import {
  GhostCollapsible,
  GhostCollapsibleTrigger,
  GhostDialog,
  GhostDialogTrigger,
  GhostDrawer,
  GhostDrawerTrigger,
  GhostPopover,
  GhostPopoverTrigger,
  GhostSelect,
  GhostSelectTrigger,
} from './index'

/*
 * A widget that manages focus itself, such as a toolbar or a grid, takes a
 * trigger out of the Tab order with `tabindex="-1"`. Every host has to keep it.
 */
const HostButton = defineComponent({
  setup(_, { slots }) {
    return () => h('button', { type: 'button' }, slots['default']?.())
  },
})

// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- type-aware lint cannot resolve .vue modules; vue-tsc checks this assignment.
const triggers: [string, Component, Component][] = [
  ['GhostSelectTrigger', GhostSelect, GhostSelectTrigger],
  ['GhostPopoverTrigger', GhostPopover, GhostPopoverTrigger],
  ['GhostDialogTrigger', GhostDialog, GhostDialogTrigger],
  ['GhostDrawerTrigger', GhostDrawer, GhostDrawerTrigger],
  ['GhostCollapsibleTrigger', GhostCollapsible, GhostCollapsibleTrigger],
]
const hosts: [string, Component | string, string | null][] = [
  ['a native button', 'button', null],
  ['a component', HostButton, null],
  ['another tag', 'div', '0'],
]

let mounted: VueWrapper | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

function tabindexOf(
  root: Component,
  trigger: Component,
  props: Record<string, unknown>,
): string | null {
  mounted?.unmount()
  mounted = mount(
    defineComponent({
      setup: () => () =>
        h('div', [
          h(root, null, {
            default: () =>
              h(trigger, { 'data-testid': 'trigger', ...props }, () => 'Open'),
          }),
        ]),
    }),
    { attachTo: document.body },
  )
  return mounted.get('[data-testid="trigger"]').element.getAttribute('tabindex')
}

describe.each(triggers)('%s tabindex', (_, root, trigger) => {
  it.each(hosts)('keeps a given value on %s', (_host, as, fallback) => {
    expect(tabindexOf(root, trigger, { as, tabindex: -1 })).toBe('-1')
    expect(tabindexOf(root, trigger, { as, tabindex: '0' })).toBe('0')
    expect(tabindexOf(root, trigger, { as })).toBe(fallback)
  })
})
