import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, type Component, type VNode } from 'vue'

import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostCommandPalette,
  GhostCommandPaletteContent,
  GhostCommandPaletteInput,
  GhostCommandPaletteOverlay,
  GhostContextMenu,
  GhostContextMenuContent,
  GhostContextMenuItem,
  GhostContextMenuTrigger,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDialog,
  GhostDialogContent,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDrawer,
  GhostDrawerContent,
  GhostDrawerOverlay,
  GhostDrawerTitle,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostHoverCard,
  GhostHoverCardContent,
  GhostHoverCardTrigger,
  GhostMenubar,
  GhostMenubarContent,
  GhostMenubarItem,
  GhostMenubarMenu,
  GhostMenubarTrigger,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSubmenu,
  GhostSubmenuContent,
  GhostSubmenuTrigger,
  GhostToastProvider,
  GhostToastViewport,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
} from './components'
import ScopedContentConsumer from './fixtures/ScopedContentConsumer.vue'

const consumerScope = 'data-v-consumer'

/**
 * Builds an open overlay tree around the themed part under test. `part`
 * renders that part with `class="target"` and the `portal` prop.
 */
type PartTree = (part: (slot?: () => unknown) => VNode) => VNode

const parts: [string, Component, PartTree][] = [
  [
    'GhostComboboxContent',
    GhostComboboxContent,
    (part) =>
      h(GhostCombobox, { defaultOpen: true }, () => [
        h(GhostComboboxInput, { 'aria-label': 'Fruit' }),
        part(),
      ]),
  ],
  [
    'GhostCommandPaletteContent',
    GhostCommandPaletteContent,
    (part) =>
      h(GhostCommandPalette, { defaultOpen: true }, () =>
        part(() => h(GhostCommandPaletteInput, { 'aria-label': 'Search' })),
      ),
  ],
  [
    'GhostCommandPaletteOverlay',
    GhostCommandPaletteOverlay,
    (part) =>
      h(GhostCommandPalette, { defaultOpen: true }, () => [
        part(),
        h(GhostCommandPaletteContent, { 'aria-label': 'Commands' }, () =>
          h(GhostCommandPaletteInput, { 'aria-label': 'Search' }),
        ),
      ]),
  ],
  [
    'GhostContextMenuContent',
    GhostContextMenuContent,
    (part) =>
      h(GhostContextMenu, { defaultOpen: true }, () => [
        h(GhostContextMenuTrigger, null, () => 'Canvas'),
        part(() => h(GhostContextMenuItem, null, () => 'Copy')),
      ]),
  ],
  [
    'GhostDatePickerContent',
    GhostDatePickerContent,
    (part) =>
      h(GhostDatePicker, { defaultOpen: true }, () => [
        h(GhostDatePickerInput, { 'aria-label': 'Check-in' }),
        part(),
      ]),
  ],
  [
    'GhostDialogContent',
    GhostDialogContent,
    (part) =>
      h(GhostDialog, { defaultOpen: true }, () => [
        h(GhostDialogOverlay),
        part(() => h(GhostDialogTitle, null, () => 'Change dates')),
      ]),
  ],
  [
    'GhostDialogOverlay',
    GhostDialogOverlay,
    (part) =>
      h(GhostDialog, { defaultOpen: true }, () => [
        part(),
        h(GhostDialogContent, null, () =>
          h(GhostDialogTitle, null, () => 'Change dates'),
        ),
      ]),
  ],
  [
    'GhostDrawerContent',
    GhostDrawerContent,
    (part) =>
      h(GhostDrawer, { defaultOpen: true }, () => [
        h(GhostDrawerOverlay),
        part(() => h(GhostDrawerTitle, null, () => 'Filters')),
      ]),
  ],
  [
    'GhostDrawerOverlay',
    GhostDrawerOverlay,
    (part) =>
      h(GhostDrawer, { defaultOpen: true }, () => [
        part(),
        h(GhostDrawerContent, null, () =>
          h(GhostDrawerTitle, null, () => 'Filters'),
        ),
      ]),
  ],
  [
    'GhostDropdownMenuContent',
    GhostDropdownMenuContent,
    (part) =>
      h(GhostDropdownMenu, { defaultOpen: true }, () => [
        h(GhostDropdownMenuTrigger, null, () => 'Actions'),
        part(() => h(GhostDropdownMenuItem, null, () => 'Copy link')),
      ]),
  ],
  [
    'GhostHoverCardContent',
    GhostHoverCardContent,
    (part) =>
      h(GhostHoverCard, { defaultOpen: true }, () => [
        h(GhostHoverCardTrigger, { href: '#profile' }, () => 'Profile'),
        part(() => 'Profile card'),
      ]),
  ],
  [
    'GhostMenubarContent',
    GhostMenubarContent,
    (part) =>
      h(GhostMenubar, null, () =>
        h(GhostMenubarMenu, { defaultOpen: true }, () => [
          h(GhostMenubarTrigger, null, () => 'File'),
          part(() => h(GhostMenubarItem, null, () => 'New')),
        ]),
      ),
  ],
  [
    'GhostPopoverContent',
    GhostPopoverContent,
    (part) =>
      h(GhostPopover, { defaultOpen: true }, () => [
        h(GhostPopoverTrigger, null, () => 'Share'),
        part(() => 'Share settings'),
      ]),
  ],
  [
    'GhostSelectContent',
    GhostSelectContent,
    (part) =>
      h(GhostSelect, { defaultOpen: true }, () => [
        h(GhostSelectTrigger, { 'aria-label': 'Plan' }),
        part(() => h(GhostSelectOption, { value: 'team' }, () => 'Team')),
      ]),
  ],
  [
    'GhostSubmenuContent',
    GhostSubmenuContent,
    (part) =>
      h(GhostDropdownMenu, { defaultOpen: true }, () => [
        h(GhostDropdownMenuTrigger, null, () => 'Actions'),
        h(GhostDropdownMenuContent, { portal: false }, () =>
          h(GhostSubmenu, { defaultOpen: true }, () => [
            h(GhostSubmenuTrigger, null, () => 'Share'),
            part(() => h(GhostDropdownMenuItem, null, () => 'Copy link')),
          ]),
        ),
      ]),
  ],
  [
    'GhostToastViewport',
    GhostToastViewport,
    (part) => h(GhostToastProvider, null, () => part()),
  ],
  [
    'GhostTooltipContent',
    GhostTooltipContent,
    (part) =>
      h(GhostTooltip, { defaultOpen: true }, () => [
        h(GhostTooltipTrigger, null, () => 'Save'),
        part(() => 'Saves a draft'),
      ]),
  ],
]

function target(): Element {
  const element = document.querySelector('.target')
  if (!element) throw new Error('Expected the part with class="target"')
  return element
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('consumer scope ids on themed content parts', () => {
  it('puts a compiled SFC scope id on content roots, portaled or inline', async () => {
    const wrapper = mount(ScopedContentConsumer, { attachTo: document.body })
    await flushPromises()
    const layout = wrapper.get('.layout').element
    // Read the id the SFC compiler generated instead of predicting its hash.
    const scopeId = layout
      .getAttributeNames()
      .find((name) => name.startsWith('data-v-'))
    // Guards the Vue fields the forwarding relies on (`vnode.scopeId`,
    // `subTree`) for the Vue 3.5 line this package supports: if a release
    // stops populating them, this fails.
    if (!scopeId) throw new Error('Expected the compiled SFC scope id')

    // `.booking` is themed and inline, `.share` themed and portaled, and
    // `.hint` a headless part from `@ghostvue/vue`, portaled.
    for (const selector of ['.booking', '.share', '.hint']) {
      const element = document.querySelector(selector)
      expect(element, selector).not.toBeNull()
      expect(element?.hasAttribute(scopeId), selector).toBe(true)
    }
    expect(layout.contains(document.querySelector('.booking'))).toBe(true)
    expect(layout.contains(document.querySelector('.share'))).toBe(false)
    wrapper.unmount()
  })

  describe.each([true, false])('with portal: %s', (portal) => {
    it.each(parts)(
      '%s forwards the scope id with class',
      async (_, component, tree) => {
        const wrapper = mount(
          defineComponent({
            __scopeId: consumerScope,
            setup: () => () =>
              h('div', { class: 'host' }, [
                tree((slot) => h(component, { class: 'target', portal }, slot)),
              ]),
          }),
          { attachTo: document.body },
        )
        await flushPromises()
        const element = target()
        const host = wrapper.get('.host').element
        expect(host.contains(element)).toBe(!portal)
        expect(element.hasAttribute(consumerScope)).toBe(true)
        wrapper.unmount()
      },
    )
  })
})
