# GhostMenubar

`GhostMenubar` implements the WAI-ARIA APG **Menubar** pattern: a horizontal
`role="menubar"` with one tab stop, roving focus among top-level `menuitem`
triggers, and action menus that can contain nested commands. It is for commands. For
links to pages, use [`GhostNavigationMenu`](./navigation-menu.md#navigation-menu-or-menubar).

Import the parts from `@ghostvue/themes` for default elevation and item
styling. To style the bar and menus yourself, see
[Advanced: headless composition](#advanced-headless-composition).

## Run editor commands {#editor-commands}

<GhostExample id="menubar/themed" />

Every part in this example comes from `@ghostvue/themes`. The editor toolbar
composes `GhostMenubarTrigger` with `:as="GhostButton"` and keeps a single
`Tab` stop across **File**, **Edit**, and **View**. Press `Tab` to reach
**File**, then `ArrowDown`, `Enter`, or `Space` to open it with focus on
**New draft**. Press `Enter` to run it: the document name changes to
**Untitled draft.md**, the `role="status"` footer records the command, and
focus returns to **File**. **Duplicate** names a copy of the open document in
the same way. Checkbox items under **View** toggle without leaving
the menu, and choosing a radio item closes it. Themed content sets `data-themed` on portaled panels so
`.ghost-menubar-content` picks up elevation-3 tokens and item hover and focus
styles in light and dark mode.

Checked items and submenu triggers have [default marks](./dropdown-menu.md#marks),
and `tone="danger"` colors an item that [deletes something](./dropdown-menu.md#danger-items).

<!-- @generated docs-api:themes/ghost-menubar-item begin -->

<!-- Source: packages/themes/manifests/ghost-menubar-item.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostMenubarItem` API, which it forwards:

| Prop   | Type                                           | Default     | Description                                                                                                         |
| ------ | ---------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------- |
| `tone` | `GhostMenubarItemTone` `'danger' \| 'neutral'` | `"neutral"` | Color of the text. `danger` marks an item that deletes or cannot be undone. The label still has to name the action. |

<!-- @generated docs-api:themes/ghost-menubar-item end -->

::: tip Checkbox item model
`GhostMenubarCheckboxItem` binds its state with `v-model:checked` or plain `v-model`. Both
names stay in sync; if you bind both, `checked` decides what the item shows.
:::

### Nested commands

Open **File → Export → Text formats → Markdown** to export the document.
The forward arrow on **Export** opens its child. The same arrow on **PDF**
switches to **Edit** and focuses its first command. Back closes the current
child, or switches to the previous top-level menu from root content. Forward
is Right in LTR and Left in RTL. Escape returns one level at a time, and Tab
or Shift+Tab leaves the entire menubar from any depth.

### Position {#position}

The themed menu opens 6px from its trigger, lined up with its start edge (the right
edge in RTL). Set `placement` or `offset` on `GhostMenubarContent` to move it.

## Advanced: headless composition

Teams that bring their own design system can import the same parts from
`@ghostvue/vue`. They keep the menubar behavior and paint nothing, so the
example brings its own consumer CSS for the bar, panels, and item states.

### Basic use

<GhostExample id="menubar/basic" />

`GhostMenubar` registers each `GhostMenubarMenu`, enforces at most one open menu,
and delegates horizontal trigger navigation to `useRovingFocus`. Each menu reuses
`useGhostMenubarMenu` (overlay stack + `useGhostMenuCollection` for item
keyboard behavior).

### Your own markup with `useGhostMenubar` {#use-ghost-menubar}

`useGhostMenubar` from `@ghostvue/vue` connects the menus of a bar: arrow keys
move between the triggers, and opening one menu closes the others. It takes the
element of the bar. Each trigger needs `data-part="trigger"`, and each menu
registers itself. Share the result with your menus:

```vue
<!-- AppMenubar.vue -->
<script setup lang="ts">
import { provide, useTemplateRef } from 'vue'
import { useGhostMenubar } from '@ghostvue/vue'

import AppMenu from './AppMenu.vue'
import { menubarKey } from './menubar-key'

const host = useTemplateRef<HTMLElement>('host')
provide(menubarKey, useGhostMenubar(host))
</script>

<template>
  <div ref="host" role="menubar" aria-label="Editor">
    <AppMenu label="File" :items="['New', 'Open']" />
    <AppMenu label="Edit" :items="['Undo', 'Redo']" />
  </div>
</template>
```

```ts
// menubar-key.ts
import type { InjectionKey } from 'vue'
import type { useGhostMenubar } from '@ghostvue/vue'

export const menubarKey: InjectionKey<ReturnType<typeof useGhostMenubar>> =
  Symbol('menubar')
```

```vue
<!-- AppMenu.vue -->
<script setup lang="ts">
import { inject, nextTick, onUnmounted, useTemplateRef, watch } from 'vue'
import {
  focusFirstMenuItem,
  focusLastMenuItem,
  useDismissableLayer,
  useFloating,
  useGhostMenubarMenu,
  useGhostMenuCollection,
} from '@ghostvue/vue'

import { menubarKey } from './menubar-key'

defineProps<{ label: string; items: string[] }>()

const bar = inject(menubarKey)
const trigger = useTemplateRef<HTMLElement>('trigger')
const menu = useTemplateRef<HTMLElement>('menu')
const { isOpen, open, close, toggle, triggerId, contentId } =
  useGhostMenubarMenu()
const { x, y, strategy } = useFloating(trigger, menu, {
  placement: 'bottom-start',
})

let focusLast = false
function openAt(last: boolean) {
  focusLast = last
  open()
}

const id = Symbol('menu')
bar?.registerMenu(id, {
  triggerElement: trigger,
  isOpen,
  open,
  close,
  setFocusLastOnOpen: (last) => {
    focusLast = last
  },
})
onUnmounted(() => bar?.unregisterMenu(id))

watch(isOpen, async (opened) => {
  if (!opened) return
  await nextTick()
  if (!menu.value) return
  if (focusLast) focusLastMenuItem(menu.value)
  else focusFirstMenuItem(menu.value)
  focusLast = false
})

function closeAndReturn() {
  close()
  trigger.value?.focus()
}

useGhostMenuCollection(menu, { onClose: close })
useDismissableLayer(menu, { onDismiss: closeAndReturn, ignore: trigger })

function moveToNextMenu(event: KeyboardEvent) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  if (trigger.value) bar?.openAdjacentMenu(trigger.value, event.key)
}
</script>

<template>
  <button
    :id="triggerId"
    ref="trigger"
    type="button"
    role="menuitem"
    data-part="trigger"
    aria-haspopup="menu"
    :aria-expanded="isOpen"
    :tabindex="bar?.triggerTabStop.value === trigger ? 0 : -1"
    @click="toggle"
    @keydown.down.prevent="openAt(false)"
    @keydown.up.prevent="openAt(true)"
  >
    {{ label }}
  </button>
  <Teleport to="body">
    <div
      v-if="isOpen"
      :id="contentId"
      ref="menu"
      role="menu"
      tabindex="-1"
      :aria-labelledby="triggerId"
      :style="{ position: strategy, left: `${x}px`, top: `${y}px` }"
      @keydown="moveToNextMenu"
    >
      <div
        v-for="item in items"
        :key="item"
        role="menuitem"
        tabindex="-1"
        @click="closeAndReturn"
      >
        {{ item }}
      </div>
    </div>
  </Teleport>
</template>
```

A menu that `openAdjacentMenu` opens gets `setFocusLastOnOpen(false)` first, so
that it starts at its first item.

### Styling hooks

<!-- @generated docs-api:styling/ghost-menubar begin -->

<!-- Source: styling in packages/vue/manifests/ghost-menubar.manifest.json, packages/vue/manifests/ghost-menubar-checkbox-item.manifest.json, packages/vue/manifests/ghost-menubar-content.manifest.json, packages/vue/manifests/ghost-menubar-group.manifest.json, packages/vue/manifests/ghost-menubar-item.manifest.json, packages/vue/manifests/ghost-menubar-label.manifest.json, packages/vue/manifests/ghost-menubar-menu.manifest.json, packages/vue/manifests/ghost-menubar-radio-group.manifest.json, packages/vue/manifests/ghost-menubar-radio-item.manifest.json, packages/vue/manifests/ghost-menubar-separator.manifest.json, packages/vue/manifests/ghost-menubar-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                  | Hook                                | Description                                                                                                                                              |
| -------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostMenubar`             | `data-part="root"`                  | Horizontal container for top-level menu triggers.                                                                                                        |
| `GhostMenubarCheckboxItem` | `data-part="checkbox-item"`         | The menubar menu item element with role=menuitemcheckbox.                                                                                                |
| `GhostMenubarCheckboxItem` | `data-state="checked"`              | The item is checked.                                                                                                                                     |
| `GhostMenubarCheckboxItem` | `data-state="unchecked"`            | The item is not checked.                                                                                                                                 |
| `GhostMenubarCheckboxItem` | `data-disabled` (presence)          | Present while the item is disabled, independent of the checked data-state.                                                                               |
| `GhostMenubarContent`      | `data-part="content"`               | The role=menu surface. It renders while its menu is open and during its exit motion.                                                                     |
| `GhostMenubarContent`      | `data-state="open"`                 | Set while the menu is open.                                                                                                                              |
| `GhostMenubarContent`      | `data-state="closed"`               | Set while the menu plays its own CSS exit motion after closing. The menu is then inert and ignores the pointer. Without exit motion it unmounts at once. |
| `GhostMenubarContent`      | `data-overflow`: `none`, `vertical` | Set while open and positioned: vertical when the items need more room than --ghost-menu-available-height. Scroll the menu only then.                     |
| `GhostMenubarContent`      | `--ghost-menu-available-height`     | Set by the component while open: room in pixels for the menu on the side it opened on. Cap a long menu's max-block-size with it.                         |
| `GhostMenubarGroup`        | `data-part="group"`                 | The role=group element around related items.                                                                                                             |
| `GhostMenubarItem`         | `data-part="item"`                  | The menubar menu item element with role=menuitem.                                                                                                        |
| `GhostMenubarItem`         | `data-disabled` (presence)          | Present while the item is disabled; absent otherwise.                                                                                                    |
| `GhostMenubarLabel`        | `data-part="label"`                 | Non-focusable heading for a section of the menu.                                                                                                         |
| `GhostMenubarRadioGroup`   | `data-part="radio-group"`           | The role=group element around radio items that share one value.                                                                                          |
| `GhostMenubarRadioItem`    | `data-part="radio-item"`            | The menubar menu item element with role=menuitemradio.                                                                                                   |
| `GhostMenubarRadioItem`    | `data-state="checked"`              | The item is the selected value of its radio group. data-state is absent otherwise.                                                                       |
| `GhostMenubarRadioItem`    | `data-disabled` (presence)          | Present while the item or its radio group is disabled, independent of the checked data-state.                                                            |
| `GhostMenubarSeparator`    | `data-part="separator"`             | Line between sections of the menu; role=separator, or role=none when decorative.                                                                         |
| `GhostMenubarTrigger`      | `data-part="trigger"`               | Top-level menubar button that opens its menu; aria-expanded mirrors the open state.                                                                      |
| `GhostMenubarTrigger`      | `data-state="open"`                 | The menu is open.                                                                                                                                        |
| `GhostMenubarTrigger`      | `data-state="closed"`               | The menu is closed.                                                                                                                                      |

The components on this page also set `[aria-expanded]`, `[aria-checked]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-menubar end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, and executable examples.

<!-- @generated docs-api:vue/ghost-menubar begin -->

<!-- Source: packages/vue/manifests/ghost-menubar.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop  | Type                  | Default | Description                                                            |
| ----- | --------------------- | ------- | ---------------------------------------------------------------------- |
| `as`  | `Component \| string` | `"div"` | Element or component to render.                                        |
| `dir` | `'ltr' \| 'rtl'`      | —       | Direction for horizontal arrow keys. Omit to inherit it from the page. |

| Slot      | Slot props | Description               |
| --------- | ---------- | ------------------------- |
| `default` | —          | Triggers and their menus. |

<!-- @generated docs-api:vue/ghost-menubar end -->

<!-- @generated docs-api:themes/ghost-menubar begin -->

<!-- Source: packages/themes/manifests/ghost-menubar.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostMenubar` API, which it forwards.

<!-- @generated docs-api:themes/ghost-menubar end -->

### Composition

- `GhostMenubar` — `role="menubar"` container; optional `dir` for RTL arrow flip.
- `GhostMenubarMenu` — renderless open state (`v-model:open`).
- `GhostMenubarTrigger` — `role="menuitem"` with `aria-haspopup="menu"`.
- `GhostMenubarContent` — floating `role="menu"` (default `placement="bottom-start"`).
- Item, group, label, separator, checkbox, and radio parts match
  `GhostDropdownMenu` semantics inside each menu.

Place `GhostSubmenu` in the menu content and use the usual `GhostMenubarItem`,
checkbox, and radio parts for its commands.
[Shared submenu API](/components/dropdown-menu#nested-actions)

See [GhostMenubar specification](/specs/menubar) for the full accessibility
contract and keyboard table.
