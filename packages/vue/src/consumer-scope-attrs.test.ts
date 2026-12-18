import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import {
  createCommentVNode,
  createVNode,
  defineComponent,
  Fragment,
  h,
  nextTick,
  Suspense,
  type VNode,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import GhostAccordion from './GhostAccordion.vue'
import GhostAccordionContent from './GhostAccordionContent.vue'
import GhostAccordionItem from './GhostAccordionItem.vue'
import GhostAccordionTrigger from './GhostAccordionTrigger.vue'
import GhostCombobox from './GhostCombobox.vue'
import GhostComboboxContent from './GhostComboboxContent.vue'
import GhostComboboxInput from './GhostComboboxInput.vue'
import GhostCommandPalette from './GhostCommandPalette.vue'
import GhostCommandPaletteContent from './GhostCommandPaletteContent.vue'
import GhostCommandPaletteInput from './GhostCommandPaletteInput.vue'
import GhostCommandPaletteOverlay from './GhostCommandPaletteOverlay.vue'
import GhostContextMenu from './GhostContextMenu.vue'
import GhostContextMenuContent from './GhostContextMenuContent.vue'
import GhostContextMenuItem from './GhostContextMenuItem.vue'
import GhostContextMenuTrigger from './GhostContextMenuTrigger.vue'
import GhostDatePicker from './GhostDatePicker.vue'
import GhostDatePickerContent from './GhostDatePickerContent.vue'
import GhostDatePickerInput from './GhostDatePickerInput.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostDialogOverlay from './GhostDialogOverlay.vue'
import GhostDialogTitle from './GhostDialogTitle.vue'
import GhostDrawer from './GhostDrawer.vue'
import GhostDrawerContent from './GhostDrawerContent.vue'
import GhostDrawerOverlay from './GhostDrawerOverlay.vue'
import GhostDrawerTitle from './GhostDrawerTitle.vue'
import GhostDropdownMenu from './GhostDropdownMenu.vue'
import GhostDropdownMenuContent from './GhostDropdownMenuContent.vue'
import GhostDropdownMenuItem from './GhostDropdownMenuItem.vue'
import GhostDropdownMenuTrigger from './GhostDropdownMenuTrigger.vue'
import GhostHoverCard from './GhostHoverCard.vue'
import GhostHoverCardContent from './GhostHoverCardContent.vue'
import GhostHoverCardTrigger from './GhostHoverCardTrigger.vue'
import GhostMenubar from './GhostMenubar.vue'
import GhostMenubarContent from './GhostMenubarContent.vue'
import GhostMenubarItem from './GhostMenubarItem.vue'
import GhostMenubarMenu from './GhostMenubarMenu.vue'
import GhostMenubarTrigger from './GhostMenubarTrigger.vue'
import GhostPopover from './GhostPopover.vue'
import GhostPopoverContent from './GhostPopoverContent.vue'
import GhostPopoverTrigger from './GhostPopoverTrigger.vue'
import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSubmenu from './GhostSubmenu.vue'
import GhostSubmenuContent from './GhostSubmenuContent.vue'
import GhostSubmenuTrigger from './GhostSubmenuTrigger.vue'
import GhostToastProvider from './GhostToastProvider.vue'
import GhostToastViewport from './GhostToastViewport.vue'
import GhostTooltip from './GhostTooltip.vue'
import GhostTooltipContent from './GhostTooltipContent.vue'
import GhostTooltipTrigger from './GhostTooltipTrigger.vue'

const consumerScope = 'data-v-consumer'

/**
 * Renders an open overlay tree whose part under test receives `target`
 * (`class` and `portal`). Everything else is the minimum its root needs to
 * open.
 */
type PartTree = (target: Record<string, unknown>) => VNode

const parts: [string, PartTree][] = [
  [
    'GhostComboboxContent',
    (target) =>
      h(GhostCombobox, { defaultOpen: true }, () => [
        h(GhostComboboxInput, { 'aria-label': 'Fruit' }),
        h(GhostComboboxContent, target),
      ]),
  ],
  [
    'GhostCommandPaletteContent',
    (target) =>
      h(GhostCommandPalette, { defaultOpen: true }, () =>
        h(
          GhostCommandPaletteContent,
          { ...target, 'aria-label': 'Commands' },
          () => h(GhostCommandPaletteInput),
        ),
      ),
  ],
  [
    'GhostCommandPaletteOverlay',
    (target) =>
      h(GhostCommandPalette, { defaultOpen: true }, () => [
        h(GhostCommandPaletteOverlay, target),
        h(GhostCommandPaletteContent, { 'aria-label': 'Commands' }, () =>
          h(GhostCommandPaletteInput),
        ),
      ]),
  ],
  [
    'GhostContextMenuContent',
    (target) =>
      h(GhostContextMenu, { defaultOpen: true }, () => [
        h(GhostContextMenuTrigger, null, () => 'Canvas'),
        h(GhostContextMenuContent, target, () =>
          h(GhostContextMenuItem, null, () => 'Copy'),
        ),
      ]),
  ],
  [
    'GhostDatePickerContent',
    (target) =>
      h(GhostDatePicker, { defaultOpen: true }, () => [
        h(GhostDatePickerInput, { 'aria-label': 'Check-in' }),
        h(GhostDatePickerContent, target),
      ]),
  ],
  [
    'GhostDialogContent',
    (target) =>
      h(GhostDialog, { defaultOpen: true }, () => [
        h(GhostDialogOverlay),
        h(GhostDialogContent, target, () =>
          h(GhostDialogTitle, null, () => 'Change dates'),
        ),
      ]),
  ],
  [
    'GhostDialogOverlay',
    (target) =>
      h(GhostDialog, { defaultOpen: true }, () => [
        h(GhostDialogOverlay, target),
        h(GhostDialogContent, null, () =>
          h(GhostDialogTitle, null, () => 'Change dates'),
        ),
      ]),
  ],
  [
    'GhostDrawerContent',
    (target) =>
      h(GhostDrawer, { defaultOpen: true }, () => [
        h(GhostDrawerOverlay),
        h(GhostDrawerContent, target, () =>
          h(GhostDrawerTitle, null, () => 'Filters'),
        ),
      ]),
  ],
  [
    'GhostDrawerOverlay',
    (target) =>
      h(GhostDrawer, { defaultOpen: true }, () => [
        h(GhostDrawerOverlay, target),
        h(GhostDrawerContent, null, () =>
          h(GhostDrawerTitle, null, () => 'Filters'),
        ),
      ]),
  ],
  [
    'GhostDropdownMenuContent',
    (target) =>
      h(GhostDropdownMenu, { defaultOpen: true }, () => [
        h(GhostDropdownMenuTrigger, null, () => 'Actions'),
        h(GhostDropdownMenuContent, target, () =>
          h(GhostDropdownMenuItem, null, () => 'Copy link'),
        ),
      ]),
  ],
  [
    'GhostHoverCardContent',
    (target) =>
      h(GhostHoverCard, { defaultOpen: true }, () => [
        h(GhostHoverCardTrigger, { href: '#profile' }, () => 'Profile'),
        h(GhostHoverCardContent, target, () => 'Profile card'),
      ]),
  ],
  [
    'GhostMenubarContent',
    (target) =>
      h(GhostMenubar, null, () =>
        h(GhostMenubarMenu, { defaultOpen: true }, () => [
          h(GhostMenubarTrigger, null, () => 'File'),
          h(GhostMenubarContent, target, () =>
            h(GhostMenubarItem, null, () => 'New'),
          ),
        ]),
      ),
  ],
  [
    'GhostPopoverContent',
    (target) =>
      h(GhostPopover, { defaultOpen: true }, () => [
        h(GhostPopoverTrigger, null, () => 'Share'),
        h(GhostPopoverContent, target, () => 'Share settings'),
      ]),
  ],
  [
    'GhostSelectContent',
    (target) =>
      h(GhostSelect, { defaultOpen: true }, () => [
        h(GhostSelectTrigger, { 'aria-label': 'Plan' }),
        h(GhostSelectContent, target, () =>
          h(GhostSelectOption, { value: 'team' }, () => 'Team'),
        ),
      ]),
  ],
  [
    'GhostSubmenuContent',
    (target) =>
      h(GhostDropdownMenu, { defaultOpen: true }, () => [
        h(GhostDropdownMenuTrigger, null, () => 'Actions'),
        h(GhostDropdownMenuContent, { portal: false }, () =>
          h(GhostSubmenu, { defaultOpen: true }, () => [
            h(GhostSubmenuTrigger, null, () => 'Share'),
            h(GhostSubmenuContent, target, () =>
              h(GhostDropdownMenuItem, null, () => 'Copy link'),
            ),
          ]),
        ),
      ]),
  ],
  [
    'GhostToastViewport',
    (target) =>
      h(GhostToastProvider, null, () => h(GhostToastViewport, target)),
  ],
  [
    'GhostTooltipContent',
    (target) =>
      h(GhostTooltip, { defaultOpen: true }, () => [
        h(GhostTooltipTrigger, null, () => 'Save'),
        h(GhostTooltipContent, target, () => 'Saves a draft'),
      ]),
  ],
]

/**
 * Mounts the tree from a parent that carries a scope id the way a compiled
 * `<style scoped>` SFC does (`__scopeId`). Every vnode that parent's render
 * creates, including slot content, carries the id in `vnode.scopeId`.
 */
function mountFromScopedParent(tree: PartTree, portal: boolean) {
  const wrapper = mount(
    defineComponent({
      __scopeId: consumerScope,
      setup: () => () =>
        h('div', { class: 'host' }, [tree({ class: 'target', portal })]),
    }),
    { attachTo: document.body },
  )
  return { wrapper, host: wrapper.get('.host').element }
}

function target(): Element {
  const element = document.querySelector('.target')
  if (!element) throw new Error('Expected the part with class="target"')
  return element
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('consumer scope ids on portaled content roots', () => {
  it.each(parts)(
    '%s puts the scope id on the portaled element with class',
    async (_, tree) => {
      const { wrapper, host } = mountFromScopedParent(tree, true)
      await flushPromises()
      await nextTick()
      const element = target()
      // Teleported out of the consumer's subtree, yet still scoped.
      expect(host.contains(element)).toBe(false)
      expect(element.hasAttribute(consumerScope)).toBe(true)
      wrapper.unmount()
    },
  )

  it.each(parts)(
    '%s puts the scope id on the inline element with :portal="false"',
    async (_, tree) => {
      const { wrapper, host } = mountFromScopedParent(tree, false)
      await flushPromises()
      const element = target()
      expect(host.contains(element)).toBe(true)
      expect(element.hasAttribute(consumerScope)).toBe(true)
      wrapper.unmount()
    },
  )

  it('carries every scope id Vue passes down a chain of single roots', async () => {
    // `BookingDialog` renders the content part as its root, and `Outer`
    // renders `BookingDialog` as its root, so Vue would give an element root
    // both ids.
    const BookingDialog = defineComponent({
      __scopeId: 'data-v-booking',
      setup: () => () =>
        h(GhostDialogContent, { class: 'target', portal: false }, () =>
          h(GhostDialogTitle, null, () => 'Change dates'),
        ),
    })
    const Outer = defineComponent({
      __scopeId: 'data-v-outer',
      setup: () => () => h(BookingDialog),
    })
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostDialog, { defaultOpen: true }, () => h(Outer)),
      }),
      { attachTo: document.body },
    )
    await flushPromises()
    expect(target().hasAttribute('data-v-booking')).toBe(true)
    expect(target().hasAttribute('data-v-outer')).toBe(true)
    wrapper.unmount()
  })

  it('adds nothing from render-function parents or a non-root parent', async () => {
    // `Page` is scoped, but the content part is not its root: it sits inside
    // a `<section>`, so `Page`'s parent ids must not leak onto it. The
    // render-function slot here has no scope id of its own.
    const Page = defineComponent({
      setup: () => () =>
        h('section', [
          h(GhostPopover, { defaultOpen: true }, () => [
            h(GhostPopoverTrigger, null, () => 'Share'),
            h(GhostPopoverContent, { class: 'target' }, () => 'Content'),
          ]),
        ]),
    })
    const wrapper = mount(
      defineComponent({
        __scopeId: 'data-v-app',
        setup: () => () => h(Page),
      }),
      { attachTo: document.body },
    )
    await flushPromises()
    expect(
      target()
        .getAttributeNames()
        .filter((attribute) => attribute.startsWith('data-v-')),
    ).toEqual([])
    wrapper.unmount()
  })

  /**
   * Mounts `Wrapper` (no scope id of its own) from a scoped parent, once with
   * an element in `renderRoot`'s slot so Vue's own inheritance shows what the
   * element root receives, and once with a portaled content part there.
   */
  async function compareWithElementRoot(
    renderRoot: (child: () => VNode) => VNode,
  ): Promise<{ element: boolean; content: boolean }> {
    const results: boolean[] = []
    for (const child of [
      () => h('section', { class: 'target' }),
      () => h(GhostPopoverContent, { class: 'target' }, () => 'Share settings'),
    ]) {
      const Wrapper = defineComponent({ setup: () => () => renderRoot(child) })
      const wrapper = mount(
        defineComponent({
          __scopeId: consumerScope,
          setup: () => () =>
            h(GhostPopover, { defaultOpen: true }, () => [
              h(GhostPopoverTrigger, null, () => 'Share'),
              h(Wrapper),
            ]),
        }),
        { attachTo: document.body },
      )
      await flushPromises()
      results.push(target().hasAttribute(consumerScope))
      wrapper.unmount()
      document.body.innerHTML = ''
    }
    return { element: results[0] ?? false, content: results[1] ?? false }
  }

  it('passes through a wrapper whose template keeps a root comment (dev)', async () => {
    // A development build compiles `<!-- note --><GhostPopoverContent />` to
    // a fragment flagged DEV_ROOT_FRAGMENT. Vue still treats the one element
    // as the wrapper's root for scope inheritance, so the part must too.
    const devRootFragment = 2048
    const result = await compareWithElementRoot((child) =>
      createVNode(
        Fragment,
        null,
        [createCommentVNode(' note '), child()],
        devRootFragment,
      ),
    )
    expect(result).toEqual({ element: true, content: true })
  })

  it('passes through a wrapper whose root is Suspense', async () => {
    const result = await compareWithElementRoot((child) =>
      h(Suspense, null, { default: child }),
    )
    expect(result).toEqual({ element: true, content: true })
  })

  it('keeps the attribute after the consumer re-renders', async () => {
    const wrapper = mount(
      defineComponent({
        __scopeId: consumerScope,
        props: { label: { type: String, default: 'Draft' } },
        setup: (props) => () =>
          h(GhostPopover, { defaultOpen: true }, () => [
            h(GhostPopoverTrigger, null, () => 'Share'),
            h(GhostPopoverContent, { class: 'target' }, () => props.label),
          ]),
      }),
      { attachTo: document.body },
    )
    await flushPromises()
    await wrapper.setProps({ label: 'Published' })
    expect(target().textContent).toBe('Published')
    expect(target().hasAttribute(consumerScope)).toBe(true)
    wrapper.unmount()
  })

  it('renders the scope id in server markup so hydration matches', async () => {
    const html = await renderToString(
      h(
        defineComponent({
          __scopeId: consumerScope,
          setup: () => () =>
            h(GhostDialog, { defaultOpen: true }, () =>
              h(GhostDialogContent, { class: 'target' }, () =>
                h(GhostDialogTitle, null, () => 'Change dates'),
              ),
            ),
        }),
      ),
    )
    expect(html).toMatch(
      /class="ghost-dialog-content target"[^>]*data-v-consumer/,
    )
  })
})

describe('consumer scope ids on parts that wrap the class target', () => {
  // `GhostAccordionTrigger` renders a heading root and puts `class` on the
  // button inside it, so Vue's root inheritance alone marks only the heading.
  function accordion(trigger: Record<string, unknown>): VNode {
    return h(GhostAccordion, null, () =>
      h(GhostAccordionItem, { value: 'one' }, () => [
        h(GhostAccordionTrigger, trigger, () => 'Panel one'),
        h(GhostAccordionContent, null, () => 'Body one'),
      ]),
    )
  }

  it('GhostAccordionTrigger puts the scope id on the button with class', () => {
    const wrapper = mount(
      defineComponent({
        __scopeId: consumerScope,
        setup: () => () => accordion({ class: 'target' }),
      }),
      { attachTo: document.body },
    )
    const element = target()
    expect(element.tagName).toBe('BUTTON')
    expect(element.hasAttribute(consumerScope)).toBe(true)
    // The heading keeps the attribute Vue already gives the root.
    expect(element.parentElement?.tagName).toBe('H3')
    expect(element.parentElement?.hasAttribute(consumerScope)).toBe(true)
    wrapper.unmount()
  })

  it('GhostAccordionTrigger adds nothing when the consumer is not scoped', () => {
    const wrapper = mount(
      defineComponent({ setup: () => () => accordion({ class: 'target' }) }),
      { attachTo: document.body },
    )
    expect(
      target()
        .getAttributeNames()
        .filter((attribute) => attribute.startsWith('data-v-')),
    ).toEqual([])
    wrapper.unmount()
  })

  it('GhostAccordionTrigger renders the scope id on the button in server markup', async () => {
    const html = await renderToString(
      h(
        defineComponent({
          __scopeId: consumerScope,
          setup: () => () => accordion({ class: 'target' }),
        }),
      ),
    )
    expect(html).toMatch(
      /<button[^>]*class="ghost-collapsible-trigger target"[^>]*data-v-consumer/,
    )
  })
})
