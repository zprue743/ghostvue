import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, type VNode } from 'vue'
import { createMemoryHistory, createRouter, RouterLink } from 'vue-router'

import {
  GhostCommandPalette as GhostHeadlessCommandPalette,
  GhostCommandPaletteContent,
  GhostCommandPaletteInput,
  GhostCommandPaletteItem,
  GhostCommandPaletteList,
} from '@ghostvue/vue'

import {
  GhostButton,
  GhostContextMenu,
  GhostContextMenuContent,
  GhostContextMenuItem,
  GhostContextMenuTrigger,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostMenubar,
  GhostMenubarContent,
  GhostMenubarItem,
  GhostMenubarMenu,
  GhostMenubarTrigger,
  GhostSelect,
  GhostSelectContent,
  GhostSelectTrigger,
} from './components'

/*
 * What the typed `as` targets promise at runtime: the target receives its own
 * props, and the part's listeners and state still apply. The types are covered by the `PolymorphicAs*.vue`
 * fixtures in `type-tests-strict/`.
 */

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
})

async function mountWithRouter(render: () => VNode) {
  const page = { template: '<div />', render: () => null }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: page },
      { path: '/billing', component: page },
    ],
  })
  await router.push('/')
  wrapper = mount(defineComponent({ render }), {
    attachTo: document.body,
    global: { plugins: [router] },
  })
  await flushPromises()
  return { router, wrapper }
}

const content = { portal: false }

const menus: {
  name: string
  render: (itemProps: Record<string, unknown>) => VNode
}[] = [
  {
    name: 'GhostDropdownMenuItem',
    render: (itemProps) =>
      h(GhostDropdownMenu, { defaultOpen: true }, () => [
        h(GhostDropdownMenuTrigger, null, () => 'Menu'),
        h(GhostDropdownMenuContent, content, () =>
          h(GhostDropdownMenuItem, itemProps, () => 'Billing'),
        ),
      ]),
  },
  {
    name: 'GhostContextMenuItem',
    render: (itemProps) =>
      h(GhostContextMenu, { defaultOpen: true }, () => [
        h(GhostContextMenuTrigger, null, () => 'Area'),
        h(GhostContextMenuContent, content, () =>
          h(GhostContextMenuItem, itemProps, () => 'Billing'),
        ),
      ]),
  },
  {
    name: 'GhostMenubarItem',
    render: (itemProps) =>
      h(GhostMenubar, null, () =>
        h(GhostMenubarMenu, { defaultOpen: true }, () => [
          h(GhostMenubarTrigger, null, () => 'File'),
          h(GhostMenubarContent, content, () =>
            h(GhostMenubarItem, itemProps, () => 'Billing'),
          ),
        ]),
      ),
  },
]

describe.each(menus)('$name as a RouterLink', ({ render }) => {
  it('navigates, emits and runs the consumer listener', async () => {
    const onSelect = vi.fn()
    const onClick = vi.fn()
    const { router, wrapper } = await mountWithRouter(() =>
      render({ as: RouterLink, to: '/billing', onSelect, onClick }),
    )
    const item = wrapper.get('a[role="menuitem"]')
    expect(item.attributes('href')).toBe('/billing')

    await item.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/billing')
    expect(onClick).toHaveBeenCalledOnce()
    expect(onSelect).toHaveBeenCalledOnce()
  })

  it('is marked disabled and does not emit while disabled', async () => {
    const onSelect = vi.fn()
    const onClick = vi.fn()
    const { wrapper } = await mountWithRouter(() =>
      render({
        as: RouterLink,
        to: '/billing',
        disabled: true,
        onSelect,
        onClick,
      }),
    )
    const item = wrapper.get('a[role="menuitem"]')
    expect(item.attributes('aria-disabled')).toBe('true')

    await item.trigger('click')
    await flushPromises()

    expect(onClick).not.toHaveBeenCalled()
    expect(onSelect).not.toHaveBeenCalled()
  })
})

describe('GhostCommandPaletteItem as a RouterLink', () => {
  const render = (itemProps: Record<string, unknown>) =>
    h(GhostHeadlessCommandPalette, { defaultOpen: true }, () =>
      h(GhostCommandPaletteContent, content, () => [
        h(GhostCommandPaletteInput, { 'aria-label': 'Search' }),
        h(GhostCommandPaletteList, null, () =>
          h(GhostCommandPaletteItem, { id: 'billing', ...itemProps }, () => [
            'Billing',
          ]),
        ),
      ]),
    )

  it('links to the route', async () => {
    const { router, wrapper } = await mountWithRouter(() =>
      render({ as: RouterLink, to: '/billing' }),
    )
    const item = wrapper.get('a[role="option"]')
    expect(item.attributes('href')).toBe('/billing')
    await item.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/billing')
  })
})

describe('GhostSelectTrigger as a GhostButton', () => {
  const render = (triggerProps: Record<string, unknown>) =>
    h(GhostSelect, null, () => [
      h(
        GhostSelectTrigger,
        {
          as: GhostButton,
          variant: 'soft',
          'aria-label': 'Role',
          ...triggerProps,
        },
        () => 'Role',
      ),
      h(GhostSelectContent, content),
    ])

  it('passes the button props on and takes focus back on Escape', async () => {
    const onClick = vi.fn()
    const { wrapper } = await mountWithRouter(() => render({ onClick }))
    const button = wrapper.get<HTMLButtonElement>('button[role="combobox"]')
    expect(button.attributes('data-variant')).toBe('soft')
    expect(button.attributes('type')).toBe('button')

    await button.trigger('click')
    await flushPromises()
    expect(onClick).toHaveBeenCalledOnce()
    expect(button.attributes('aria-expanded')).toBe('true')

    await wrapper.get('[role="listbox"]').trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(button.element)
  })

  it('stays closed while disabled', async () => {
    const { wrapper } = await mountWithRouter(() => render({ disabled: true }))
    const button = wrapper.get<HTMLButtonElement>('button[role="combobox"]')
    expect(button.element.disabled).toBe(true)
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('false')
  })
})
