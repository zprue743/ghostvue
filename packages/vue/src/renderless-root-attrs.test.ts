import { mount, type VueWrapper } from '@vue/test-utils'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type VNode,
} from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostCollapsible from './GhostCollapsible.vue'
import GhostCombobox from './GhostCombobox.vue'
import GhostCommandPalette from './GhostCommandPalette.vue'
import GhostContextMenu from './GhostContextMenu.vue'
import GhostDatePicker from './GhostDatePicker.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDrawer from './GhostDrawer.vue'
import GhostDropdownMenu from './GhostDropdownMenu.vue'
import GhostHoverCard from './GhostHoverCard.vue'
import GhostPopover from './GhostPopover.vue'
import GhostSelect from './GhostSelect.vue'
import GhostToastProvider from './GhostToastProvider.vue'
import GhostTooltip from './GhostTooltip.vue'

// Every compound root in the "No element" row of
// docs/themes/default.md#scoped-styles-and-wrapper-roots except GhostTabs,
// which keeps GHOST122 and is covered in GhostTabs.test.ts.
const roots: readonly {
  readonly name: string
  readonly render: RootRender
  readonly parts: string
}[] = [
  {
    name: 'GhostCollapsible',
    render: (attrs) => h(GhostCollapsible, attrs, slotContent),
    parts: 'GhostCollapsibleTrigger or GhostCollapsibleContent',
  },
  {
    name: 'GhostCombobox',
    render: (attrs) => h(GhostCombobox, attrs, slotContent),
    parts: 'GhostComboboxInput or GhostComboboxContent',
  },
  {
    name: 'GhostCommandPalette',
    render: (attrs) => h(GhostCommandPalette, attrs, slotContent),
    parts: 'GhostCommandPaletteTrigger or GhostCommandPaletteContent',
  },
  {
    name: 'GhostContextMenu',
    render: (attrs) => h(GhostContextMenu, attrs, slotContent),
    parts: 'GhostContextMenuTrigger or GhostContextMenuContent',
  },
  {
    name: 'GhostDatePicker',
    render: (attrs) => h(GhostDatePicker, attrs, slotContent),
    parts: 'GhostDatePickerInput or GhostDatePickerContent',
  },
  {
    name: 'GhostDialog',
    render: (attrs) => h(GhostDialog, attrs, slotContent),
    parts: 'GhostDialogTrigger or GhostDialogContent',
  },
  {
    name: 'GhostDrawer',
    render: (attrs) => h(GhostDrawer, attrs, slotContent),
    parts: 'GhostDrawerTrigger or GhostDrawerContent',
  },
  {
    name: 'GhostDropdownMenu',
    render: (attrs) => h(GhostDropdownMenu, attrs, slotContent),
    parts: 'GhostDropdownMenuTrigger or GhostDropdownMenuContent',
  },
  {
    name: 'GhostHoverCard',
    render: (attrs) => h(GhostHoverCard, attrs, slotContent),
    parts: 'GhostHoverCardTrigger or GhostHoverCardContent',
  },
  {
    name: 'GhostPopover',
    render: (attrs) => h(GhostPopover, attrs, slotContent),
    parts: 'GhostPopoverTrigger or GhostPopoverContent',
  },
  {
    name: 'GhostSelect',
    render: (attrs) => h(GhostSelect, attrs, slotContent),
    parts: 'GhostSelectTrigger or GhostSelectContent',
  },
  {
    name: 'GhostToastProvider',
    render: (attrs) => h(GhostToastProvider, attrs, slotContent),
    parts: 'GhostToastViewport',
  },
  {
    name: 'GhostTooltip',
    render: (attrs) => h(GhostTooltip, attrs, slotContent),
    parts: 'GhostTooltipTrigger or GhostTooltipContent',
  },
]

// Each root is rendered through its own `h()` call: the type-aware lint cannot
// type `.vue` default imports, so they are not stored as `Component` values.
type RootRender = (attrs: Record<string, unknown>) => VNode

const slotContent = {
  default: () => h('span', { class: 'slot-child' }, 'Child'),
}

const attached: VueWrapper[] = []

afterEach(() => {
  for (const wrapper of attached.splice(0)) wrapper.unmount()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

function mountWithRootAttrs(
  render: RootRender,
  rootAttrs: () => Record<string, unknown>,
) {
  const vueWarnings: string[] = []
  const wrapper = mount(
    defineComponent({
      setup: () => () => render(rootAttrs()),
    }),
    {
      attachTo: document.body,
      global: {
        config: {
          warnHandler: (message) => {
            vueWarnings.push(message)
          },
        },
      },
    },
  )
  attached.push(wrapper)
  return { wrapper, vueWarnings }
}

function ghost124Warnings(warn: {
  readonly mock: { readonly calls: readonly (readonly unknown[])[] }
}): string[] {
  return warn.mock.calls
    .map(([message]) => String(message))
    .filter((message) => message.includes('[ghostvue GHOST124]'))
}

describe('renderless root attributes (GHOST124)', () => {
  describe.each(roots)('$name', ({ name, render, parts }) => {
    it('logs GHOST124 once, naming the parts, instead of the Vue fragment warning', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const tone = ref('one')
      const { wrapper, vueWarnings } = mountWithRootAttrs(render, () => ({
        class: ['crew__root', tone.value],
        'data-x': '1',
      }))
      // A re-render with a changed class must not repeat the warning.
      tone.value = 'two'
      await nextTick()

      expect(ghost124Warnings(warn)).toEqual([
        `[ghostvue GHOST124] ${name} renders no element, so the attributes passed to it (class, data-x) are dropped. Put class, style, and other attributes on ${parts}, or on a wrapper element around ${name}. See https://github.com/zprue743/ghostvue/blob/master/docs/warnings.md#ghost124`,
      ])
      expect(vueWarnings).toEqual([])
      // The attributes still land nowhere, including on internal nodes such
      // as hidden form inputs or live regions.
      expect(document.querySelector('.crew__root')).toBeNull()
      expect(document.querySelector('[data-x]')).toBeNull()
      expect(wrapper.find('.slot-child').exists()).toBe(true)
    })

    it('logs nothing when no attributes are passed', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { vueWarnings } = mountWithRootAttrs(render, () => ({}))
      expect(ghost124Warnings(warn)).toEqual([])
      expect(vueWarnings).toEqual([])
    })
  })

  it('ignores the scope id that server rendering passes to a root', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const render = (attrs: Record<string, unknown>) =>
      renderToString(
        createSSRApp({ render: () => h(GhostDialog, attrs, slotContent) }),
      )
    await render({ 'data-v-1a2b3c4d': '' })
    expect(ghost124Warnings(warn)).toEqual([])
    await render({ 'data-v-1a2b3c4d': '', id: 'mine' })
    expect(ghost124Warnings(warn)).toEqual([
      expect.stringContaining('passed to it (id) are dropped'),
    ])
  })

  it('reports attributes added after mount once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const extra = ref<Record<string, unknown>>({})
    const { vueWarnings } = mountWithRootAttrs(
      (attrs) => h(GhostDialog, attrs, slotContent),
      () => extra.value,
    )
    expect(ghost124Warnings(warn)).toEqual([])

    extra.value = { style: { gridArea: 'dialog' }, id: 'later' }
    await nextTick()
    extra.value = { 'data-y': '1' }
    await nextTick()

    expect(ghost124Warnings(warn)).toEqual([
      expect.stringContaining(
        'GhostDialog renders no element, so the attributes passed to it (style, id) are dropped.',
      ),
    ])
    expect(vueWarnings).toEqual([])
  })

  it('does not count props or declared events as attributes', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { vueWarnings } = mountWithRootAttrs(
      (attrs) => h(GhostPopover, attrs, slotContent),
      () => ({
        defaultOpen: false,
        'onUpdate:open': () => undefined,
      }),
    )
    expect(ghost124Warnings(warn)).toEqual([])
    expect(vueWarnings).toEqual([])
  })

  it('warns during server rendering', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const app = createSSRApp({
      render: () =>
        h(GhostDrawer, { class: 'crew__drawer' }, () => h('span', 'Child')),
    })
    const html = await renderToString(app)
    expect(html).not.toContain('crew__drawer')
    expect(ghost124Warnings(warn)).toEqual([
      expect.stringContaining(
        'GhostDrawer renders no element, so the attributes passed to it (class) are dropped.',
      ),
    ])
  })

  it('does not report the scope ids Vue adds while server rendering', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const app = createSSRApp({
      render: () => h(GhostDrawer, { 'data-v-7a7a37b1': '' }, slotContent),
    })
    await renderToString(app)
    expect(ghost124Warnings(warn)).toEqual([])
  })

  it('logs nothing in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountWithRootAttrs(
      (attrs) => h(GhostSelect, attrs, slotContent),
      () => ({ class: 'crew__select' }),
    )
    expect(ghost124Warnings(warn)).toEqual([])
  })
})
