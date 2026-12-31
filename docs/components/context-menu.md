# GhostContextMenu

`GhostContextMenu` implements the WAI-ARIA APG **context menu** pattern: right-click, long-press, and
`Shift+F10` / `ContextMenu` keyboard shortcuts open a portaled `role="menu"` at the
pointer via a virtual `useFloating` anchor.

Import the parts from `@ghostvue/themes` for the default elevated menu surface
(the same item tokens as `GhostDropdownMenu`). To style the menu yourself, see
[Advanced: headless composition](#advanced-headless-composition).

## Act on a file {#file-actions}

<GhostExample id="context-menu/themed" />

Every part in this example comes from `@ghostvue/themes`. Right-click a file
row, or press `Tab` to focus it and press `Shift+F10` (or the `ContextMenu`
key). The menu opens at the row with focus on its first item. Move to
**Duplicate** with the arrow keys and press `Enter`: a copy appears below the
file, the `role="status"` footer names it, and focus returns to the row that
opened the menu. **Pin to top** toggles without closing the menu and updates
the pinned badge. It shows a pin instead of the theme's check, from a direct child
with `data-part="item-indicator"`. The themed `GhostContextMenuContent` sets `data-themed` so
portaled panels receive elevation-3 tokens outside a `.ghost-theme` host.

`GhostContextMenuTrigger` renders a `<span>` from both `@ghostvue/themes` and
`@ghostvue/vue`. It is a context target, not a menu button, so the theme adds
no trigger styles; the row's own class gives it layout. Pass `as` to render
another element, such as `as="div"` around a block of content.

`GhostContextMenu` renders no element, so `class`, `style` and other attributes
on it have nowhere to go and are dropped. Put them on `GhostContextMenuTrigger`
or `GhostContextMenuContent`. In development, passing them logs
[GHOST124](../warnings.md#ghost124).

Checked items and submenu triggers have [default marks](./dropdown-menu.md#marks),
and `tone="danger"` colors an item that [deletes something](./dropdown-menu.md#danger-items).

<!-- @generated docs-api:themes/ghost-context-menu-item begin -->

<!-- Source: packages/themes/manifests/ghost-context-menu-item.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostContextMenuItem` API, which it forwards:

| Prop   | Type                                               | Default     | Description                                                                                                         |
| ------ | -------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------- |
| `tone` | `GhostContextMenuItemTone` `'danger' \| 'neutral'` | `"neutral"` | Color of the text. `danger` marks an item that deletes or cannot be undone. The label still has to name the action. |

<!-- @generated docs-api:themes/ghost-context-menu-item end -->

::: tip Checkbox item model
`GhostContextMenuCheckboxItem` binds its state with `v-model:checked` or plain `v-model`. Both
names stay in sync; if you bind both, `checked` decides what the item shows.
:::

### Nested commands

Choose **Open with → Preview** to act on the invoking file, or **View → Row
density → Compact** to change the list. Enter, Space, and the forward arrow
open a child. The back arrow and Escape return to its trigger. Escape at the
root returns to the file row. Tab and Shift+Tab continue from that row even
when a child is portaled. Forward is Right in LTR and Left in RTL.

Use `GhostContextMenuItem`, checkbox items, or radio items inside
`GhostSubmenuContent`. The shared parts also support controlled open state
and custom portal targets. [Shared submenu API](/components/dropdown-menu#nested-actions)

### Menus on list rows {#composite-trigger}

When the rows are items of a composite widget whose items hold focus, such as
`GhostListbox`, set `focus-target="descendant"` on the trigger. The trigger
becomes a passive wrapper with no tab stop and no `aria-haspopup`. The menu
opens for the option under the pointer, or for the focused option on
`Shift+F10` and the `ContextMenu` key, and focus returns to that option on
close. A listbox selects the option first when it was not selected, so menu
items act on the selection. If the action removes the option, focus moves to
the list's next option. Keep every menu action available in a visible
control outside the list as well. See the
[mail list](/components/listbox#read-mail-with-a-reading-pane).

```vue
<GhostContextMenu>
  <GhostContextMenuTrigger as="div" focus-target="descendant">
    <GhostListbox v-model="selected" aria-label="Inbox">…</GhostListbox>
  </GhostContextMenuTrigger>
  <GhostContextMenuContent>…</GhostContextMenuContent>
</GhostContextMenu>
```

## Advanced: headless composition

Teams that bring their own design system can import the same parts from
`@ghostvue/vue`. They keep the menu behavior and paint nothing, so the example
brings its own consumer CSS for the panel and item states.

### Basic use

<GhostExample id="context-menu/basic" />

Name the menu with `aria-label` on `GhostContextMenuContent`; the trigger can wrap a
whole region, so it is not used as a default name.

Right-click or focus the target and press `Shift+F10` to open. Item keyboard behavior
comes from `useGhostMenuCollection` (shared with `GhostDropdownMenu`). The native
`contextmenu` event is suppressed only when this menu actually opens.

### Your own markup with `useGhostContextMenu` {#use-ghost-context-menu}

`useGhostContextMenu` from `@ghostvue/vue` holds the open state, the ids and the
point where the menu opened. `openAtPointer(x, y)` stores the point and opens the
menu. Pass `virtualReference` to `useFloating` to place the menu there:

```vue
<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue'
import {
  focusFirstMenuItem,
  useDismissableLayer,
  useFloating,
  useGhostContextMenu,
  useGhostMenuCollection,
} from '@ghostvue/vue'

const area = useTemplateRef<HTMLElement>('area')
const menu = useTemplateRef<HTMLElement>('menu')

const { isOpen, close, openAtPointer, virtualReference, contentId } =
  useGhostContextMenu()
const { x, y, strategy } = useFloating(virtualReference, menu, {
  placement: 'bottom-start',
  strategy: 'fixed',
})

function closeAndReturn() {
  close()
  area.value?.focus()
}

useGhostMenuCollection(menu, { onClose: close })
useDismissableLayer(menu, { onDismiss: closeAndReturn })

async function openMenu(x: number, y: number) {
  openAtPointer(x, y)
  await nextTick()
  if (menu.value) focusFirstMenuItem(menu.value)
}

function openFromKeyboard() {
  const box = area.value?.getBoundingClientRect()
  if (box) void openMenu(box.left, box.top)
}
</script>

<template>
  <div
    ref="area"
    tabindex="0"
    role="group"
    aria-label="Canvas"
    @contextmenu.prevent="openMenu($event.clientX, $event.clientY)"
    @keydown.shift.f10.prevent="openFromKeyboard"
  >
    Right-click here
  </div>
  <div
    v-if="isOpen"
    :id="contentId"
    ref="menu"
    role="menu"
    aria-label="Canvas"
    tabindex="-1"
    :style="{ position: strategy, left: `${x}px`, top: `${y}px` }"
  >
    <div role="menuitem" tabindex="-1" @click="closeAndReturn">Paste</div>
  </div>
</template>
```

[Dropdown menu](./dropdown-menu.md#use-ghost-dropdown-menu) describes the helpers
for the items. A long press on a touch screen is yours to add, or use
`GhostContextMenuTrigger`, which has it.

### Styling hooks

<!-- @generated docs-api:styling/ghost-context-menu begin -->

<!-- Source: styling in packages/vue/manifests/ghost-context-menu.manifest.json, packages/vue/manifests/ghost-context-menu-checkbox-item.manifest.json, packages/vue/manifests/ghost-context-menu-content.manifest.json, packages/vue/manifests/ghost-context-menu-group.manifest.json, packages/vue/manifests/ghost-context-menu-item.manifest.json, packages/vue/manifests/ghost-context-menu-label.manifest.json, packages/vue/manifests/ghost-context-menu-radio-group.manifest.json, packages/vue/manifests/ghost-context-menu-radio-item.manifest.json, packages/vue/manifests/ghost-context-menu-separator.manifest.json, packages/vue/manifests/ghost-context-menu-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                      | Hook                                | Description                                                                                                                                                           |
| ------------------------------ | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostContextMenuCheckboxItem` | `data-part="checkbox-item"`         | The context menu item element with role=menuitemcheckbox.                                                                                                             |
| `GhostContextMenuCheckboxItem` | `data-state="checked"`              | The item is checked.                                                                                                                                                  |
| `GhostContextMenuCheckboxItem` | `data-state="unchecked"`            | The item is not checked.                                                                                                                                              |
| `GhostContextMenuCheckboxItem` | `data-disabled` (presence)          | Present while the item is disabled, independent of the checked data-state.                                                                                            |
| `GhostContextMenuContent`      | `data-part="content"`               | The role=menu surface, placed at the pointer or the trigger. It renders while the menu is open and during its exit motion.                                            |
| `GhostContextMenuContent`      | `data-state="open"`                 | Set while the menu is open.                                                                                                                                           |
| `GhostContextMenuContent`      | `data-state="closed"`               | Set while the menu plays its own CSS exit motion after closing. The menu is then inert and ignores the pointer. Without exit motion it unmounts at once.              |
| `GhostContextMenuContent`      | `data-overflow`: `none`, `vertical` | Set while open and positioned: vertical when the items need more room than --ghost-menu-available-height. Scroll the menu only then.                                  |
| `GhostContextMenuContent`      | `--ghost-menu-available-height`     | Set by the component while open: room in pixels for the menu on the side it opened on. Cap a long menu's max-block-size with it.                                      |
| `GhostContextMenuGroup`        | `data-part="group"`                 | The role=group element around related items.                                                                                                                          |
| `GhostContextMenuItem`         | `data-part="item"`                  | The context menu item element with role=menuitem.                                                                                                                     |
| `GhostContextMenuItem`         | `data-disabled` (presence)          | Present while the item is disabled; absent otherwise.                                                                                                                 |
| `GhostContextMenuLabel`        | `data-part="label"`                 | Non-focusable heading for a section of the menu.                                                                                                                      |
| `GhostContextMenuRadioGroup`   | `data-part="radio-group"`           | The role=group element around radio items that share one value.                                                                                                       |
| `GhostContextMenuRadioItem`    | `data-part="radio-item"`            | The context menu item element with role=menuitemradio.                                                                                                                |
| `GhostContextMenuRadioItem`    | `data-state="checked"`              | The item is the selected value of its radio group. data-state is absent otherwise.                                                                                    |
| `GhostContextMenuRadioItem`    | `data-disabled` (presence)          | Present while the item or its radio group is disabled, independent of the checked data-state.                                                                         |
| `GhostContextMenuSeparator`    | `data-part="separator"`             | Line between sections of the menu; role=separator, or role=none when decorative.                                                                                      |
| `GhostContextMenuTrigger`      | `data-part="trigger"`               | The region that opens the menu on right-click, long press, the ContextMenu key or Shift+F10. Inside a listbox option it is a passive wrapper without popup semantics. |
| `GhostContextMenuTrigger`      | `data-state="open"`                 | The menu is open.                                                                                                                                                     |
| `GhostContextMenuTrigger`      | `data-state="closed"`               | The menu is closed.                                                                                                                                                   |

The components on this page also set `[aria-checked]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-context-menu end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

See the [generated component references](/reference/) for props, emits, slots, and
styling hooks.

<!-- @generated docs-api:vue/ghost-context-menu begin -->

<!-- Source: packages/vue/manifests/ghost-context-menu.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type      | Default | Description                                        |
| ------------- | --------- | ------- | -------------------------------------------------- |
| `defaultOpen` | `boolean` | `false` | Initial open state when `open` is omitted.         |
| `open`        | `boolean` | —       | Controlled open state. Omit for uncontrolled mode. |

| Slot      | Slot props                           | Description                |
| --------- | ------------------------------------ | -------------------------- |
| `default` | `close: () => void`, `open: boolean` | Trigger and content parts. |

<!-- @generated docs-api:vue/ghost-context-menu end -->

<!-- @generated docs-api:themes/ghost-context-menu begin -->

<!-- Source: packages/themes/manifests/ghost-context-menu.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostContextMenu` API, which it forwards.

<!-- @generated docs-api:themes/ghost-context-menu end -->

## Specification

See [GhostContextMenu specification](/specs/context-menu) and
[ADR 0011](../adr/0011-overlay-primitives.md).
