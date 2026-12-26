import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, type Component, type VNode } from 'vue'
import { createMemoryHistory, createRouter, RouterLink } from 'vue-router'

import * as vue from '@ghostvue/vue'

/*
 * A disabled part that renders as a router link must not navigate. RouterLink
 * navigates in its own click listener, which runs before the listener a part
 * passes on, so the part has to cancel the click in the capture phase.
 *
 * Every part that takes a component target and can be disabled is listed;
 * `tests/integration/polymorphic-as.test.ts` fails when one is missing.
 */

type Props = Record<string, unknown>
/** Components from the outside in. The part under test comes last. */
type Nest = [Component, Props?][]

const open = { defaultOpen: true }
const panel = { portal: false, 'aria-label': 'Panel' }
const label = { 'aria-label': 'Group' }

const dropdownMenu: Nest = [
  [vue.GhostDropdownMenu, open],
  [vue.GhostDropdownMenuContent, panel],
]
const contextMenu: Nest = [
  [vue.GhostContextMenu, open],
  [vue.GhostContextMenuContent, panel],
]
const menubar: Nest = [
  [vue.GhostMenubar],
  [vue.GhostMenubarMenu, open],
  [vue.GhostMenubarContent, panel],
]
const palette: Nest = [
  [vue.GhostCommandPalette, open],
  [vue.GhostCommandPaletteContent, panel],
  [vue.GhostCommandPaletteList],
]

const parts: Record<string, Nest> = {
  GhostAccordionTrigger: [
    [vue.GhostAccordion, { type: 'single' }],
    [vue.GhostAccordionItem, { value: 'a' }],
    [vue.GhostAccordionTrigger],
  ],
  GhostCollapsibleTrigger: [
    [vue.GhostCollapsible],
    [vue.GhostCollapsibleTrigger],
  ],
  GhostColorPickerTrigger: [
    [vue.GhostColorPicker],
    [vue.GhostColorPickerTrigger],
  ],
  GhostComboboxOption: [
    [vue.GhostCombobox, open],
    [vue.GhostComboboxContent, panel],
    [vue.GhostComboboxOption, { value: 'a' }],
  ],
  GhostComboboxTrigger: [[vue.GhostCombobox], [vue.GhostComboboxTrigger]],
  GhostCommandPaletteItem: [
    ...palette,
    [vue.GhostCommandPaletteItem, { id: 'a' }],
  ],
  GhostCommandPaletteTrigger: [
    [vue.GhostCommandPalette],
    [vue.GhostCommandPaletteTrigger],
  ],
  GhostContextMenuCheckboxItem: [
    ...contextMenu,
    [vue.GhostContextMenuCheckboxItem],
  ],
  GhostContextMenuItem: [...contextMenu, [vue.GhostContextMenuItem]],
  GhostContextMenuRadioItem: [
    ...contextMenu,
    [vue.GhostContextMenuRadioGroup],
    [vue.GhostContextMenuRadioItem, { value: 'a' }],
  ],
  GhostDialogClose: [
    [vue.GhostDialog, open],
    [vue.GhostDialogContent, panel],
    [vue.GhostDialogClose],
  ],
  GhostDialogTrigger: [[vue.GhostDialog], [vue.GhostDialogTrigger]],
  GhostDrawerClose: [
    [vue.GhostDrawer, open],
    [vue.GhostDrawerContent, panel],
    [vue.GhostDrawerClose],
  ],
  GhostDrawerTrigger: [[vue.GhostDrawer], [vue.GhostDrawerTrigger]],
  GhostDropdownMenuCheckboxItem: [
    ...dropdownMenu,
    [vue.GhostDropdownMenuCheckboxItem],
  ],
  GhostDropdownMenuItem: [...dropdownMenu, [vue.GhostDropdownMenuItem]],
  GhostDropdownMenuRadioItem: [
    ...dropdownMenu,
    [vue.GhostDropdownMenuRadioGroup],
    [vue.GhostDropdownMenuRadioItem, { value: 'a' }],
  ],
  GhostDropdownMenuTrigger: [
    [vue.GhostDropdownMenu],
    [vue.GhostDropdownMenuTrigger],
  ],
  GhostLink: [[vue.GhostLink]],
  GhostMenubarCheckboxItem: [...menubar, [vue.GhostMenubarCheckboxItem]],
  GhostMenubarItem: [...menubar, [vue.GhostMenubarItem]],
  GhostMenubarRadioItem: [
    ...menubar,
    [vue.GhostMenubarRadioGroup],
    [vue.GhostMenubarRadioItem, { value: 'a' }],
  ],
  GhostMenubarTrigger: [
    [vue.GhostMenubar],
    [vue.GhostMenubarMenu],
    [vue.GhostMenubarTrigger],
  ],
  GhostNavigationShellTrigger: [
    [vue.GhostNavigationShell],
    [vue.GhostNavigationShellTrigger],
  ],
  GhostPopoverClose: [
    [vue.GhostPopover, open],
    [vue.GhostPopoverContent, panel],
    [vue.GhostPopoverClose],
  ],
  GhostPopoverTrigger: [[vue.GhostPopover], [vue.GhostPopoverTrigger]],
  GhostScrollSpyLink: [
    [vue.GhostScrollSpy, label],
    [vue.GhostScrollSpyLink, { target: 'a' }],
  ],
  GhostSegmentedControlItem: [
    [vue.GhostSegmentedControl, label],
    [vue.GhostSegmentedControlItem, { value: 'a' }],
  ],
  GhostSelectOption: [
    [vue.GhostSelect, open],
    [vue.GhostSelectContent, panel],
    [vue.GhostSelectOption, { value: 'a' }],
  ],
  GhostSelectTrigger: [[vue.GhostSelect], [vue.GhostSelectTrigger]],
  GhostTabsTrigger: [
    [vue.GhostTabs],
    [vue.GhostTabsList, label],
    [vue.GhostTabsTrigger, { value: 'a' }],
  ],
  GhostToggleGroupItem: [
    [vue.GhostToggleGroup, label],
    [vue.GhostToggleGroupItem, { value: 'a' }],
  ],
  GhostTreeSelectTrigger: [
    [vue.GhostTreeSelect, { items: [] }],
    [vue.GhostTreeSelectTrigger],
  ],
  GhostTreeTrigger: [
    [vue.GhostTree, label],
    [vue.GhostTreeItem, { value: 'a' }],
    [vue.GhostTreeTrigger],
  ],
}

let wrapper: VueWrapper | undefined

beforeEach(() => {
  // A narrow viewport, so the navigation shell shows its menu button.
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }))
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.unstubAllGlobals()
})

function nest(parents: Nest, partProps: Props): VNode {
  const [outer, ...inner] = parents
  if (outer === undefined) throw new Error('Nothing to render')
  const [component, own] = outer
  return inner.length === 0
    ? h(component, { ...own, ...partProps }, () => 'Billing')
    : h(component, own ?? {}, () => nest(inner, partProps))
}

async function mountPart(parents: Nest, partProps: Props) {
  const page = defineComponent({ render: () => null })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: page },
      { path: '/billing', component: page },
    ],
  })
  await router.push('/')
  wrapper = mount(
    defineComponent({
      render: () => nest(parents, { 'data-link': '', ...partProps }),
    }),
    { attachTo: document.body, global: { plugins: [router] } },
  )
  await flushPromises()
  // Vue drops an event from the same millisecond in which its listener was
  // added, so a fast machine would lose the click.
  const mountedAt = Date.now()
  await vi.waitUntil(() => Date.now() > mountedAt, { interval: 1 })
  const link = document.querySelector('a[data-link]')
  if (link === null) throw new Error('The part did not render its link')
  return { link, path: () => router.currentRoute.value.path }
}

async function press(link: Element, type: 'click' | 'auxclick') {
  const event = new MouseEvent(type, {
    bubbles: true,
    button: type === 'click' ? 0 : 1,
    cancelable: true,
  })
  link.dispatchEvent(event)
  await flushPromises()
  return event
}

describe.each(Object.entries(parts))('%s as a RouterLink', (_name, parents) => {
  it('does not navigate while disabled', async () => {
    const { link, path } = await mountPart(parents, {
      as: RouterLink,
      to: '/billing',
      disabled: true,
    })

    await press(link, 'click')
    expect(path()).toBe('/')

    // A middle click opens the address in a new tab unless it is cancelled.
    expect((await press(link, 'auxclick')).defaultPrevented).toBe(true)
  })

  it('navigates while enabled', async () => {
    const { link, path } = await mountPart(parents, {
      as: RouterLink,
      to: '/billing',
    })

    expect((await press(link, 'auxclick')).defaultPrevented).toBe(false)
    await press(link, 'click')
    expect(path()).toBe('/billing')
  })
})

// The calendar disables its buttons; they have no `disabled` prop.
describe.each([
  ['GhostCalendarPrevButton', vue.GhostCalendarPrevButton],
  ['GhostCalendarNextButton', vue.GhostCalendarNextButton],
])('%s as a RouterLink', (_name, button) => {
  it.each([
    [true, '/'],
    [false, '/billing'],
  ])('with a disabled calendar: %s, a click leads to %s', async (off, to) => {
    const { link, path } = await mountPart(
      [[vue.GhostCalendar, { disabled: off }], [button]],
      { as: RouterLink, to: '/billing' },
    )
    await press(link, 'click')
    expect(path()).toBe(to)
  })
})
