import { defineComponent, h, nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'

import GhostButton from '../../packages/vue/src/GhostButton.vue'
import GhostCollapsible from '../../packages/vue/src/GhostCollapsible.vue'
import GhostCollapsibleContent from '../../packages/vue/src/GhostCollapsibleContent.vue'
import GhostCollapsibleTrigger from '../../packages/vue/src/GhostCollapsibleTrigger.vue'
import GhostContextMenu from '../../packages/vue/src/GhostContextMenu.vue'
import GhostContextMenuContent from '../../packages/vue/src/GhostContextMenuContent.vue'
import GhostContextMenuItem from '../../packages/vue/src/GhostContextMenuItem.vue'
import GhostContextMenuTrigger from '../../packages/vue/src/GhostContextMenuTrigger.vue'
import GhostDrawer from '../../packages/vue/src/GhostDrawer.vue'
import GhostDrawerContent from '../../packages/vue/src/GhostDrawerContent.vue'
import GhostDrawerDescription from '../../packages/vue/src/GhostDrawerDescription.vue'
import GhostDrawerOverlay from '../../packages/vue/src/GhostDrawerOverlay.vue'
import GhostDrawerTitle from '../../packages/vue/src/GhostDrawerTitle.vue'
import GhostDrawerTrigger from '../../packages/vue/src/GhostDrawerTrigger.vue'
import GhostDropdownMenu from '../../packages/vue/src/GhostDropdownMenu.vue'
import GhostDropdownMenuContent from '../../packages/vue/src/GhostDropdownMenuContent.vue'
import GhostDropdownMenuTrigger from '../../packages/vue/src/GhostDropdownMenuTrigger.vue'
import GhostMenubar from '../../packages/vue/src/GhostMenubar.vue'
import GhostMenubarContent from '../../packages/vue/src/GhostMenubarContent.vue'
import GhostMenubarItem from '../../packages/vue/src/GhostMenubarItem.vue'
import GhostMenubarMenu from '../../packages/vue/src/GhostMenubarMenu.vue'
import GhostMenubarTrigger from '../../packages/vue/src/GhostMenubarTrigger.vue'
import GhostSubmenu from '../../packages/vue/src/GhostSubmenu.vue'
import GhostSubmenuContent from '../../packages/vue/src/GhostSubmenuContent.vue'
import GhostSubmenuTrigger from '../../packages/vue/src/GhostSubmenuTrigger.vue'
import GhostInlineAlert from '../../packages/vue/src/GhostInlineAlert.vue'
import { CalendarDate } from '../../packages/vue/src/calendar-public-date'
import GhostCalendar from '../../packages/vue/src/GhostCalendar.vue'
import GhostCalendarGrid from '../../packages/vue/src/GhostCalendarGrid.vue'
import GhostCalendarHeading from '../../packages/vue/src/GhostCalendarHeading.vue'
import GhostCombobox from '../../packages/vue/src/GhostCombobox.vue'
import GhostComboboxContent from '../../packages/vue/src/GhostComboboxContent.vue'
import GhostComboboxInput from '../../packages/vue/src/GhostComboboxInput.vue'
import GhostComboboxOption from '../../packages/vue/src/GhostComboboxOption.vue'
import GhostComboboxVirtualOptions from '../../packages/vue/src/GhostComboboxVirtualOptions.vue'
import GhostProgress from '../../packages/vue/src/GhostProgress.vue'
import GhostSelect from '../../packages/vue/src/GhostSelect.vue'
import GhostSelectContent from '../../packages/vue/src/GhostSelectContent.vue'
import GhostSelectOption from '../../packages/vue/src/GhostSelectOption.vue'
import GhostSelectTrigger from '../../packages/vue/src/GhostSelectTrigger.vue'
import GhostSelectValue from '../../packages/vue/src/GhostSelectValue.vue'
import GhostScrollSpy from '../../packages/vue/src/GhostScrollSpy.vue'
import GhostScrollSpyItem from '../../packages/vue/src/GhostScrollSpyItem.vue'
import GhostScrollSpyLink from '../../packages/vue/src/GhostScrollSpyLink.vue'
import GhostScrollSpyList from '../../packages/vue/src/GhostScrollSpyList.vue'
import GhostTree from '../../packages/vue/src/GhostTree.vue'
import GhostTreeGroup from '../../packages/vue/src/GhostTreeGroup.vue'
import GhostTreeItem from '../../packages/vue/src/GhostTreeItem.vue'
import GhostTreeTrigger from '../../packages/vue/src/GhostTreeTrigger.vue'
import GhostTreeVirtualItems from '../../packages/vue/src/GhostTreeVirtualItems.vue'
import { expectSsrHydration, ssrHydrationRoot } from '../support/ssr-hydration'

describe('SSR hydration harness', () => {
  it('hydrates GhostButton without mismatch', async () => {
    await expectSsrHydration(
      ssrHydrationRoot(
        GhostButton,
        { disabled: true, type: 'submit' },
        {
          default: () => 'Save',
        },
      ),
      {
        assertServerHtml(html) {
          expect(html).toContain('class="ghost-button"')
          expect(html).toContain('type="submit"')
          expect(html).toContain('disabled')
          expect(html).not.toContain('aria-busy')
        },
      },
    )
  })

  it('hydrates closed GhostCollapsible without mismatch', async () => {
    const Closed = defineComponent({
      name: 'ClosedCollapsibleFixture',
      setup() {
        return () =>
          h(GhostCollapsible, null, {
            default: () => [
              h(GhostCollapsibleTrigger, null, () => 'Closed disclosure'),
              h(GhostCollapsibleContent, null, () => 'Hidden SSR disclosure'),
            ],
          })
      },
    })

    await expectSsrHydration(Closed, {
      assertServerHtml(html) {
        expect(html).toContain('Closed disclosure')
        expect(html).toContain('aria-expanded="false"')
        expect(html).toContain('Hidden SSR disclosure')
        expect(html).toContain('hidden')
      },
    })
  })

  it('hydrates closed GhostDropdownMenu without mismatch', async () => {
    const ClosedMenu = defineComponent({
      name: 'ClosedDropdownMenuFixture',
      setup() {
        return () =>
          h(GhostDropdownMenu, null, {
            default: () => [
              h(GhostDropdownMenuTrigger, null, () => 'Menu trigger'),
              h(GhostDropdownMenuContent, null, () => 'Hidden menu panel'),
            ],
          })
      },
    })

    await expectSsrHydration(ClosedMenu, {
      assertServerHtml(html) {
        expect(html).toContain('Menu trigger')
        expect(html).toContain('aria-expanded="false"')
        expect(html).toContain('aria-haspopup="menu"')
        expect(html).not.toContain('Hidden menu panel')
      },
    })
  })

  it.each(['ContextMenu', 'Menubar'] as const)(
    'hydrates an open %s child with stable trigger and menu IDs',
    async (host) => {
      const child = () =>
        h(GhostSubmenu, { defaultOpen: true }, () => [
          h(GhostSubmenuTrigger, null, () => 'Export'),
          h(GhostSubmenuContent, null, () =>
            host === 'Menubar'
              ? h(GhostMenubarItem, null, () => 'PDF')
              : h(GhostContextMenuItem, null, () => 'PDF'),
          ),
        ])
      const fixture = defineComponent(
        () => () =>
          host === 'Menubar'
            ? h(GhostMenubar, null, () =>
                h(GhostMenubarMenu, { defaultOpen: true }, () => [
                  h(GhostMenubarTrigger, null, () => 'File'),
                  h(GhostMenubarContent, { portal: false }, child),
                ]),
              )
            : h(GhostContextMenu, { defaultOpen: true }, () => [
                h(GhostContextMenuTrigger, null, () => 'File'),
                h(GhostContextMenuContent, { portal: false }, child),
              ]),
      )
      await expectSsrHydration(fixture, {
        assertServerHtml(html) {
          const dom = new DOMParser().parseFromString(html, 'text/html')
          const trigger = dom.querySelector(
            '[aria-expanded="true"][data-part="sub-trigger"]',
          )
          const menu = dom.getElementById(
            trigger?.getAttribute('aria-controls') ?? '',
          )
          expect(menu?.getAttribute('aria-labelledby')).toBe(trigger?.id)
          expect(menu?.textContent).toBe('PDF')
        },
      })
    },
  )

  it('hydrates closed GhostMenubar without mismatch', async () => {
    const ClosedMenubar = defineComponent({
      name: 'ClosedMenubarFixture',
      setup() {
        return () =>
          h(GhostMenubar, null, {
            default: () =>
              h(GhostMenubarMenu, null, {
                default: () => [
                  h(GhostMenubarTrigger, null, () => 'File'),
                  h(GhostMenubarContent, null, () =>
                    h(GhostMenubarItem, null, () => 'Hidden menu item'),
                  ),
                ],
              }),
          })
      },
    })

    await expectSsrHydration(ClosedMenubar, {
      assertServerHtml(html) {
        expect(html).toContain('role="menubar"')
        expect(html).toContain('File')
        expect(html).toContain('aria-expanded="false"')
        expect(html).toContain('role="menuitem"')
        expect(html).not.toContain('Hidden menu item')
      },
    })
  })

  it('hydrates closed GhostContextMenu without mismatch', async () => {
    const ClosedContextMenu = defineComponent({
      name: 'ClosedContextMenuFixture',
      setup() {
        return () =>
          h(GhostContextMenu, null, {
            default: () => [
              h(GhostContextMenuTrigger, null, () => 'Context trigger'),
              h(
                GhostContextMenuContent,
                { portal: false },
                () => 'Hidden context menu panel',
              ),
            ],
          })
      },
    })

    await expectSsrHydration(ClosedContextMenu, {
      assertServerHtml(html) {
        expect(html).toContain('Context trigger')
        expect(html).toContain('aria-haspopup="menu"')
        expect(html).not.toContain('Hidden context menu panel')
        expect(html).toContain('data-part="trigger"')
        expect(html).not.toContain('data-part="content"')
      },
    })
  })

  it('hydrates defaultOpen GhostCollapsible without mismatch', async () => {
    const Open = defineComponent({
      name: 'OpenCollapsibleFixture',
      setup() {
        return () =>
          h(
            GhostCollapsible,
            { defaultOpen: true },
            {
              default: () => [
                h(GhostCollapsibleTrigger, null, () => 'Open disclosure'),
                h(
                  GhostCollapsibleContent,
                  null,
                  () => 'Visible SSR disclosure',
                ),
              ],
            },
          )
      },
    })

    await expectSsrHydration(Open, {
      assertServerHtml(html) {
        expect(html).toContain('Open disclosure')
        expect(html).toContain('aria-expanded="true"')
        expect(html).toContain('Visible SSR disclosure')
        expect(html).not.toContain(' hidden')
      },
    })
  })

  it('hydrates closed GhostDrawer without mismatch', async () => {
    const Closed = defineComponent({
      name: 'ClosedDrawerFixture',
      setup() {
        return () =>
          h(
            GhostDrawer,
            { side: 'start' },
            {
              default: () => [
                h(GhostDrawerTrigger, null, () => 'Open filters'),
                h(GhostDrawerOverlay),
                h(GhostDrawerContent, null, () =>
                  h(GhostDrawerTitle, null, () => 'Hidden drawer title'),
                ),
              ],
            },
          )
      },
    })

    await expectSsrHydration(Closed, {
      assertServerHtml(html) {
        expect(html).toContain('Open filters')
        expect(html).toContain('aria-expanded="false"')
        expect(html).toContain('data-side="start"')
        expect(html).not.toContain('Hidden drawer title')
      },
    })
  })

  it('hydrates defaultOpen inline GhostDrawer with explicit dir without mismatch', async () => {
    const Open = defineComponent({
      name: 'OpenDrawerFixture',
      setup() {
        return () =>
          h(
            GhostDrawer,
            { defaultOpen: true, side: 'end', dir: 'rtl' },
            {
              default: () => [
                h(GhostDrawerTrigger, null, () => 'Filters'),
                h(GhostDrawerOverlay, { portal: false }),
                h(GhostDrawerContent, { portal: false }, () => [
                  h(GhostDrawerTitle, null, () => 'Visible drawer title'),
                  h(
                    GhostDrawerDescription,
                    null,
                    () => 'Visible drawer description',
                  ),
                ]),
              ],
            },
          )
      },
    })

    await expectSsrHydration(Open, {
      assertServerHtml(html) {
        expect(html).toContain('aria-expanded="true"')
        expect(html).toContain('role="dialog"')
        expect(html).toContain('aria-modal="true"')
        expect(html).toContain('data-dir="rtl"')
        expect(html).toContain('dir="rtl"')
        expect(html).toContain('data-part="overlay"')
        expect(html).toContain('ghost-drawer-title')
        expect(html).toContain('Visible drawer description')
      },
    })
  })

  it('hydrates GhostTree with branch ARIA and a single tab stop without mismatch', async () => {
    const leaf = (value: string, label: string) =>
      h(GhostTreeItem, { key: value, value }, () =>
        h(GhostTreeTrigger, null, () => label),
      )
    const Tree = defineComponent({
      name: 'TreeFixture',
      setup() {
        return () =>
          h(
            GhostTree,
            {
              'aria-label': 'Files',
              defaultValue: 'main',
              defaultExpanded: ['src'],
            },
            () => [
              h(GhostTreeItem, { key: 'docs', value: 'docs' }, () => [
                h(GhostTreeTrigger, null, () => 'Docs'),
                h(GhostTreeGroup, null, () => [leaf('readme', 'Readme')]),
              ]),
              h(GhostTreeItem, { key: 'src', value: 'src' }, () => [
                h(GhostTreeTrigger, null, () => 'Src'),
                h(GhostTreeGroup, { id: 'src-children' }, () => [
                  leaf('main', 'Main'),
                ]),
              ]),
            ],
          )
      },
    })

    await expectSsrHydration(Tree, {
      assertServerHtml(html) {
        expect(html).toContain('role="tree"')
        // Branch state is known before the child parts run setup.
        expect(html).toContain('aria-expanded="false"')
        expect(html).toContain('aria-expanded="true"')
        expect(html).toContain('aria-controls="src-children"')
        expect(html).toMatch(/aria-labelledby="ghost-tree-trigger-/)
        expect(html.match(/tabindex="0"/g)).toHaveLength(1)
        expect(html).toMatch(
          /data-ghost-tree-value="main"[^>]*tabindex="0"|tabindex="0"[^>]*data-ghost-tree-value="main"/,
        )
        expect(html).toMatch(/role="group"[^>]*hidden|hidden[^>]*role="group"/)
        expect(html).toContain('data-state="open"')
        expect(html).toContain('data-dir="ltr"')
      },
    })
  })

  it('hydrates the first rows of a long GhostTree and a Tab stop far below them', async () => {
    const folder = (at: number) => ({
      value: `folder-${String(at)}`,
      label: `Folder ${String(at)}`,
      children: Array.from({ length: 10 }, (_, file) => ({
        value: `file-${String(at)}-${String(file + 1)}`,
        label: `File ${String(at)}.${String(file + 1)}`,
      })),
    })
    const items = Array.from({ length: 100 }, (_, at) => folder(at + 1))
    const createTree = (props: Record<string, unknown>) =>
      defineComponent({
        name: 'LongTreeFixture',
        setup() {
          return () =>
            h(GhostTree, { 'aria-label': 'Files', ...props }, () =>
              h(GhostTreeVirtualItems, { items }),
            )
        },
      })
    const readRows = (html: string) =>
      [
        ...new DOMParser()
          .parseFromString(html, 'text/html')
          .querySelectorAll<HTMLElement>('[role="treeitem"]'),
      ].map((row) => ({
        value: row.dataset['ghostTreeValue'],
        isTabStop: row.tabIndex === 0,
      }))

    await expectSsrHydration(
      createTree({ defaultExpanded: items.map(({ value }) => value) }),
      {
        assertServerHtml(html) {
          const rows = readRows(html)
          expect(rows).toHaveLength(20)
          expect(rows[0]).toEqual({ value: 'folder-1', isTabStop: true })
          expect(rows[19]?.value).toBe('file-2-8')
        },
        async assertHydrated(container) {
          await nextTick()
          await nextTick()
          // Nothing scrolls here, so every row is mounted.
          expect(container.querySelectorAll('[role="treeitem"]')).toHaveLength(
            1100,
          )
        },
      },
    )

    await expectSsrHydration(
      createTree({
        defaultExpanded: ['folder-90'],
        defaultValue: 'file-90-4',
      }),
      {
        assertServerHtml(html) {
          const rows = readRows(html)
          expect(rows).toHaveLength(21)
          expect(rows.filter(({ isTabStop }) => isTabStop)).toEqual([
            { value: 'file-90-4', isTabStop: true },
          ])
          expect(html).toContain('data-virtual-spacer')
        },
      },
    )
  })

  it('hydrates GhostCalendar month grid without mismatch', async () => {
    const CalendarFixture = defineComponent({
      name: 'CalendarFixture',
      setup() {
        return () =>
          h(
            GhostCalendar,
            {
              defaultVisibleMonth: new CalendarDate(2024, 6, 1),
              today: new CalendarDate(2024, 6, 10),
              defaultValue: new CalendarDate(2024, 6, 15),
            },
            {
              default: () => [h(GhostCalendarHeading), h(GhostCalendarGrid)],
            },
          )
      },
    })

    await expectSsrHydration(CalendarFixture, {
      assertServerHtml(html) {
        expect(html).toContain('role="grid"')
        expect(html).toContain('data-ghost-calendar-date="2024-06-15"')
      },
    })
  })

  it('hydrates closed GhostSelect with defaultValue label without mismatch', async () => {
    const onModel = vi.fn()
    const ClosedSelect = defineComponent({
      name: 'ClosedSelectFixture',
      setup() {
        return () =>
          h(
            GhostSelect<false>,
            {
              defaultValue: 'a',
              name: 'fruit',
              'onUpdate:modelValue': onModel,
            },
            {
              default: () => [
                h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                h(GhostSelectContent, { portal: false }, () => [
                  h(
                    GhostSelectOption,
                    { value: 'a', textValue: 'Apple' },
                    () => 'Apple',
                  ),
                  h(
                    GhostSelectOption,
                    { value: 'b', textValue: 'Banana' },
                    () => 'Banana',
                  ),
                ]),
              ],
            },
          )
      },
    })

    await expectSsrHydration(ClosedSelect, {
      assertServerHtml(html) {
        const doc = new DOMParser().parseFromString(html, 'text/html')
        const trigger = doc.querySelector('[role="combobox"]')
        expect(trigger?.getAttribute('aria-expanded')).toBe('false')
        expect(trigger?.textContent).toBe('a')
        expect(doc.querySelector('[role="listbox"]')).not.toBeNull()
      },
      async assertHydrated(container) {
        await nextTick()
        await nextTick()
        expect(container.querySelector('[role="combobox"]')?.textContent).toBe(
          'Apple',
        )
        expect(onModel).not.toHaveBeenCalled()
      },
    })
  })

  it('hydrates closed and open multiple GhostSelect without mismatch or emit', async () => {
    const closedEmit = vi.fn()
    const ClosedMultiSelect = defineComponent({
      name: 'ClosedMultiSelectFixture',
      setup() {
        return () =>
          h(
            GhostSelect<true>,
            {
              multiple: true,
              defaultValue: ['bug'],
              name: 'labels',
              'onUpdate:modelValue': closedEmit,
            },
            {
              default: () => [
                h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                h(GhostSelectContent, { portal: false }, () => [
                  h(GhostSelectOption, { value: 'bug' }, () => 'Bug'),
                  h(GhostSelectOption, { value: 'docs' }, () => 'Docs'),
                ]),
              ],
            },
          )
      },
    })

    await expectSsrHydration(ClosedMultiSelect, {
      assertServerHtml(html) {
        const doc = new DOMParser().parseFromString(html, 'text/html')
        const trigger = doc.querySelector('[role="combobox"]')
        const listbox = doc.querySelector('[role="listbox"]')
        expect(trigger?.textContent).toBe('bug')
        expect(listbox?.getAttribute('aria-multiselectable')).toBe('true')
        expect(listbox?.getAttribute('aria-hidden')).toBe('true')
        expect(
          doc.querySelector('input[name="labels"]')?.getAttribute('value'),
        ).toBe('bug')
      },
      async assertHydrated(container) {
        await nextTick()
        await nextTick()
        expect(container.querySelector('[role="combobox"]')?.textContent).toBe(
          'Bug',
        )
        expect(closedEmit).not.toHaveBeenCalled()
      },
    })

    const openEmit = vi.fn()
    const OpenMultiSelect = defineComponent({
      name: 'OpenMultiSelectFixture',
      setup() {
        return () =>
          h(
            GhostSelect<true>,
            {
              multiple: true,
              defaultOpen: true,
              defaultValue: ['bug'],
              name: 'labels',
              'onUpdate:modelValue': openEmit,
            },
            {
              default: () => [
                h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                h(GhostSelectContent, { portal: false }, () => [
                  h(GhostSelectOption, { value: 'bug' }, () => 'Bug'),
                  h(GhostSelectOption, { value: 'docs' }, () => 'Docs'),
                ]),
              ],
            },
          )
      },
    })

    await expectSsrHydration(OpenMultiSelect, {
      assertServerHtml(html) {
        const doc = new DOMParser().parseFromString(html, 'text/html')
        const listbox = doc.querySelector('[role="listbox"]')
        expect(listbox?.getAttribute('aria-multiselectable')).toBe('true')
        expect(
          doc
            .querySelector('[data-value="bug"]')
            ?.getAttribute('aria-selected'),
        ).toBe('true')
        expect(
          doc
            .querySelector('[data-value="docs"]')
            ?.getAttribute('aria-selected'),
        ).toBe('false')
      },
      async assertHydrated() {
        await nextTick()
        await nextTick()
        expect(openEmit).not.toHaveBeenCalled()
      },
    })
  })

  it.each([false, true])(
    'hydrates a long GhostCombobox list without mismatch (open: %s)',
    async (defaultOpen) => {
      const items = Array.from({ length: 100 }, (_, at) => ({
        value: `item-${String(at)}`,
        label: `Item ${String(at)}`,
      }))
      const LongCombobox = defineComponent({
        name: 'LongComboboxFixture',
        setup: () => () =>
          h(GhostCombobox, { defaultOpen, defaultValue: 'item-90' }, () => [
            h(GhostComboboxInput),
            h(GhostComboboxContent, { portal: false }, () => [
              h(GhostComboboxOption, { value: 'first' }, () => 'First'),
              h(GhostComboboxVirtualOptions, { items }),
            ]),
          ]),
      })
      await expectSsrHydration(LongCombobox, {
        assertServerHtml(html) {
          // The server sends the start of an open list, not all of it.
          expect(html.split('role="option"')).toHaveLength(defaultOpen ? 7 : 2)
        },
        async assertHydrated(container) {
          await nextTick()
          const input =
            container.querySelector<HTMLInputElement>('[role="combobox"]')
          expect(input?.value).toBe(defaultOpen ? '' : 'Item 90')
        },
      })
    },
  )

  it('hydrates closed GhostCombobox with defaultValue label without mismatch', async () => {
    const ClosedCombobox = defineComponent({
      name: 'ClosedComboboxFixture',
      setup() {
        return () =>
          h(
            GhostCombobox,
            { defaultValue: 'b', name: 'fruit' },
            {
              default: () => [
                h(GhostComboboxInput),
                h(GhostComboboxContent, { portal: false }, () => [
                  h(
                    GhostComboboxOption,
                    { value: 'a', textValue: 'Apple' },
                    () => 'Apple',
                  ),
                  h(
                    GhostComboboxOption,
                    { value: 'b', textValue: 'Banana' },
                    () => 'Banana',
                  ),
                ]),
              ],
            },
          )
      },
    })

    await expectSsrHydration(ClosedCombobox, {
      assertServerHtml(html) {
        expect(html).toContain('role="combobox"')
        expect(html).toContain('aria-expanded="false"')
        expect(html).toContain('Banana')
        expect(html).toContain('role="listbox"')
      },
    })
  })

  it('rejects when client render text disagrees with SSR HTML', async () => {
    const phase = { value: 'server' as 'server' | 'client' }
    const MismatchContent = defineComponent({
      name: 'MismatchContentFixture',
      setup() {
        return () =>
          h(
            'div',
            null,
            phase.value === 'server' ? 'server markup' : 'client markup',
          )
      },
    })

    await expect(
      expectSsrHydration(MismatchContent, {
        beforeHydrate: () => {
          phase.value = 'client'
        },
      }),
    ).rejects.toThrow()
  })

  it('hydrates GhostScrollSpy with the first enabled link current', async () => {
    await expectSsrHydration(
      ssrHydrationRoot(
        GhostScrollSpy,
        {},
        {
          default: () =>
            h(GhostScrollSpyList, null, {
              default: () => [
                h(GhostScrollSpyItem, null, {
                  default: () =>
                    h(
                      GhostScrollSpyLink,
                      { target: 'alpha', disabled: true },
                      () => 'Alpha',
                    ),
                }),
                h(GhostScrollSpyItem, null, {
                  default: () =>
                    h(GhostScrollSpyLink, { target: 'beta' }, () => 'Beta'),
                }),
              ],
            }),
        },
      ),
      {
        assertServerHtml(html) {
          expect(html).toContain('ghost-scroll-spy')
          expect(html).toContain('aria-label="Page sections"')
          const server = new DOMParser().parseFromString(html, 'text/html')
          const current = server.querySelectorAll('a[aria-current="location"]')
          expect(Array.from(current, (link) => link.textContent)).toEqual([
            'Beta',
          ])
        },
      },
    )
  })

  it('hydrates GhostScrollSpy with no current link when beforeFirst is none', async () => {
    await expectSsrHydration(
      ssrHydrationRoot(
        GhostScrollSpy,
        { beforeFirst: 'none' },
        {
          default: () =>
            h(GhostScrollSpyList, null, {
              default: () => [
                h(
                  GhostScrollSpyItem,
                  { target: 'alpha' },
                  {
                    default: () =>
                      h(GhostScrollSpyLink, { target: 'alpha' }, () => 'Alpha'),
                  },
                ),
                h(
                  GhostScrollSpyItem,
                  { target: 'beta' },
                  {
                    default: () =>
                      h(GhostScrollSpyLink, { target: 'beta' }, () => 'Beta'),
                  },
                ),
              ],
            }),
        },
      ),
      {
        assertServerHtml(html) {
          expect(html).toContain('ghost-scroll-spy')
          expect(html).not.toContain('aria-current')
          expect(html).not.toContain('data-state="active"')
        },
        assertHydrated(container) {
          expect(container.querySelector('[aria-current]')).toBeNull()
          expect(container.querySelector('[data-state="active"]')).toBeNull()
        },
      },
    )
  })

  it('hydrates GhostInlineAlert title id without mismatch', async () => {
    await expectSsrHydration(
      ssrHydrationRoot(
        GhostInlineAlert,
        { as: 'section', headingLevel: 2 },
        {
          icon: () => h('svg'),
          title: () => 'Load failed',
          message: () => 'Rows are unavailable.',
        },
      ),
      {
        assertServerHtml(html) {
          expect(html).toContain('data-ghost-inline-alert')
          expect(html).toContain('aria-labelledby=')
          expect(html).toContain('<h2')
          expect(html).toContain('Load failed')
        },
      },
    )
  })

  it('hydrates GhostProgress with its share and slot without mismatch', async () => {
    await expectSsrHydration(
      ssrHydrationRoot(
        GhostProgress,
        { value: 12, max: 48, label: 'Uploading photos' },
        {
          default: ({ percent }: { percent: number | null }) =>
            `${String(percent)}%`,
        },
      ),
      {
        assertServerHtml(html) {
          expect(html).toContain('--ghost-progress-value:0.25')
          expect(html).toContain('data-part="value"')
          expect(html).toContain('25%')
        },
      },
    )
  })

  it('rejects when hydrated ids disagree with SSR HTML', async () => {
    const phase = { value: 'server' as 'server' | 'client' }
    const MismatchId = defineComponent({
      name: 'MismatchIdFixture',
      setup() {
        return () =>
          phase.value === 'server'
            ? h('div', { id: 'ssr-only-id' }, 'stable copy')
            : h('div', { id: 'client-only-id' }, 'stable copy')
      },
    })

    await expect(
      expectSsrHydration(MismatchId, {
        beforeHydrate: () => {
          phase.value = 'client'
        },
      }),
    ).rejects.toThrow()
  })
})
