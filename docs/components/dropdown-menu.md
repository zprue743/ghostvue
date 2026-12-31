# GhostDropdownMenu

`GhostDropdownMenu` is the floating actions menu (WAI-ARIA APG **Menu Button**
semantics, not dialog, tooltip, or native `<select>`).

Import the parts from `@ghostvue/themes` for the elevated menu surface and
interactive item styling. Every preview before the advanced section uses those
themed parts. To style the menu yourself, see
[Advanced: headless composition](#advanced-headless-composition), which shows
the headless `@ghostvue/vue` parts.

## Record actions

<GhostExample id="dropdown-menu/record-actions" />

Every part in this example comes from `@ghostvue/themes`. Focus a row's
**Actions** button and press `Enter`, `Space`, or `ArrowDown` to open its menu
on the first item (`ArrowUp` opens it on the last). Move with the arrow keys
and press `Enter` to run a command.

Each brief has an icon-only **Actions** trigger whose accessible name includes
the brief title. The menu groups **Edit title** and **Duplicate**, then the
status action, and sets **Archive** apart after a separator with
[`tone="danger"`](#danger-items). Every action changes the list and is announced in the `role="status"`
line. Focus follows the outcome: **Edit title** moves focus to the title field,
**Save**, **Cancel**, and `Escape` return it to the row's trigger, and
**Archive** moves it to the next row's trigger (or **Undo archive** when the
list is empty) because the trigger that opened the menu has gone. The panel
opens at `bottom-end` under the trigger; `flip` and `shift` keep it inside the
viewport when a row sits near the bottom or the inline edge. Below about 22rem
the status badge moves under the title so the trigger stays on the row.
The menu surface is fully opaque from the first frame so **Archive** keeps its
contrast while the panel opens. It scales into place with normal motion and
only fades when reduced motion is requested. Closing plays the same motion in
reverse.

### Icons, shortcuts and descriptions {#item-content}

An item takes any content. **Duplicate** in the example has an icon, a second
line and a shortcut:

```vue
<GhostDropdownMenuItem
  aria-keyshortcuts="Control+D"
  aria-describedby="duplicate-hint"
  @select="duplicate"
>
  <CopyIcon aria-hidden="true" />
  <span>
    <span>Duplicate</span>
    <span id="duplicate-hint" aria-hidden="true">Creates a draft</span>
  </span>
  <span aria-hidden="true">Ctrl D</span>
</GhostDropdownMenuItem>
```

- **Put the label first** among the visible texts. Typing `du` finds the item by
  the start of its text, and skips anything with `aria-hidden="true"`.
- **Keep the description out of the name** with `aria-hidden="true"`. The item's
  `aria-describedby` still reads it. The item is then called "Duplicate", not "Duplicate Creates a
  draft".
- **`aria-keyshortcuts` announces the shortcut and does nothing else.** Your app
  handles the key. The example listens on the row's trigger.

### Danger items {#danger-items}

Set `tone="danger"` on a themed item that deletes something or cannot be undone.
Its text takes the danger color and stays readable while the item is hovered or
focused. Color alone does not carry the message, so name the action in the label,
such as **Delete invoice**. `GhostContextMenuItem` and `GhostMenubarItem` have the
same prop.

<!-- @generated docs-api:themes/ghost-dropdown-menu-item begin -->

<!-- Source: packages/themes/manifests/ghost-dropdown-menu-item.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostDropdownMenuItem` API, which it forwards:

| Prop   | Type                                                | Default     | Description                                                                                                         |
| ------ | --------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------- |
| `tone` | `GhostDropdownMenuItemTone` `'danger' \| 'neutral'` | `"neutral"` | Color of the text. `danger` marks an item that deletes or cannot be undone. The label still has to name the action. |

<!-- @generated docs-api:themes/ghost-dropdown-menu-item end -->

## Nested actions

<GhostExample id="dropdown-menu/nested-export" />

Place `GhostSubmenu` inside the menu content and give `GhostSubmenuTrigger`
a visible label. The themed trigger shows a chevron at its inline end. The child uses ordinary dropdown items, including
toggleable checkboxes and radio items. Use `portal` on
`GhostSubmenuContent` when an ancestor would clip the child. The accessible
name and focus behavior still follow the trigger with a custom `portalTo`.

Enter, Space, or the inline-end arrow opens a child and focuses its first
enabled item. The inline-start arrow or Escape closes that level and
returns focus to its trigger. Tab and Shift+Tab close the branch and
continue from the dropdown button. The arrows reverse in RTL.

Bind `v-model:open` on `GhostSubmenu` to control visibility. If a controlled
child declines to close, opening a sibling leaves that branch in place.

### GhostSubmenu

<!-- @generated docs-api:vue/ghost-submenu begin -->

<!-- Source: packages/vue/manifests/ghost-submenu.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type      | Default | Description                                     |
| ------------- | --------- | ------- | ----------------------------------------------- |
| `defaultOpen` | `boolean` | `false` | Initially opens the child in uncontrolled mode. |
| `open`        | `boolean` | —       | Controlled request for the child to open.       |

| Slot      | Slot props | Description                        |
| --------- | ---------- | ---------------------------------- |
| `default` | —          | Submenu trigger and content parts. |

<!-- @generated docs-api:vue/ghost-submenu end -->

### GhostSubmenuTrigger

<!-- @generated docs-api:vue/ghost-submenu-trigger begin -->

<!-- Source: packages/vue/manifests/ghost-submenu-trigger.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type      | Default | Description                                                         |
| ---------- | --------- | ------- | ------------------------------------------------------------------- |
| `disabled` | `boolean` | `false` | Excludes this trigger from roving focus, typeahead, and activation. |

| Slot      | Slot props | Description                        |
| --------- | ---------- | ---------------------------------- |
| `default` | —          | Visible label for the nested menu. |

<!-- @generated docs-api:vue/ghost-submenu-trigger end -->

### GhostSubmenuContent

<!-- @generated docs-api:vue/ghost-submenu-content begin -->

<!-- Source: packages/vue/manifests/ghost-submenu-content.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type                | Default | Description                                                                                                    |
| ---------- | ------------------- | ------- | -------------------------------------------------------------------------------------------------------------- |
| `portal`   | `boolean`           | `false` | Renders the child via a Vue teleport.                                                                          |
| `portalTo` | `GhostPortalTarget` | —       | Destination for a portaled child menu. When not set, the nearest `GhostConfigProvider` decides, then `'body'`. |

| Slot      | Slot props | Description                                       |
| --------- | ---------- | ------------------------------------------------- |
| `default` | —          | Items from the host menu, or another nested menu. |

<!-- @generated docs-api:vue/ghost-submenu-content end -->

## View options {#themed-use}

<GhostExample id="dropdown-menu/themed" />

The inbox **View** menu changes how the list above it reads. It labels its checkbox group and radio group with
`GhostDropdownMenuLabel` through `aria-labelledby`. Checkbox items toggle
without closing, and the summary line updates as you go. Choosing a sort order
or **Reset view** closes the menu and returns focus to **View**.

### Marks {#marks}

The theme marks a checked checkbox item with a check, a checked radio item with a
dot, and a submenu trigger with a chevron. An unchecked item keeps the space, so its
label does not move when it is toggled. The marks are painted: they add no text, and
`aria-checked` and `aria-expanded` carry the state for assistive technology.

- **Line up a plain item** with an empty indicator, as **Reset view** does:

  ```vue
  <GhostDropdownMenuItem @select="resetView">
    <span data-part="item-indicator" aria-hidden="true" />
    Reset view
  </GhostDropdownMenuItem>
  ```

- **Use your own mark** in a direct child with `data-part="item-indicator"`, or
  `data-part="expand-indicator"` on a submenu trigger. The default mark is then gone
  for that item. Keep the element while the item is unchecked and change only its
  content. The [context menu example](./context-menu.md#file-actions) shows a pin.
- **Remove a mark** with `content: none` on the item's `::before`, or on the
  submenu trigger's `::after`.

Headless menus from `@ghostvue/vue` get no marks, also inside a themed page or a
themed menu. The chevron follows the `dir` of the menu. A portaled menu for a
right-to-left region of a left-to-right page needs `dir` on its content.

::: tip Checkbox item model
`GhostDropdownMenuCheckboxItem` binds its state with `v-model:checked` or plain `v-model`. Both
names stay in sync; if you bind both, `checked` decides what the item shows.
:::

Importing from `@ghostvue/themes` loads `default.css`, styling
`.ghost-dropdown-menu-content` with elevation-3 surface tokens and
`[data-part="item"]`, checkbox, radio, label, and separator hooks inside the
panel. The themed `GhostDropdownMenuContent` sets `data-themed` so portaled
menus pick up tokens outside a `.ghost-theme` host.

### Long menus {#long-menus}

A menu with more items than fit on its side of the trigger is capped to that room
and scrolls, and so are its submenus. The keys keep the focused item in view and
never scroll the page.

Without a theme, the content gives your CSS the same two hooks. Scroll only a
menu that needs it, because a scrolling menu can cut off what sticks out of it:

```css
.my-menu[data-overflow='vertical'] {
  max-block-size: var(--ghost-menu-available-height);
  overflow: auto;
}
```

### Position {#position}

The themed menu opens 6px from its trigger, lined up with its start edge (the right
edge in RTL). Set `placement` or `offset` on `GhostDropdownMenuContent` to move it,
for example `placement="bottom-end"` for a button at the end of a row.

## Advanced: headless composition

Teams that bring their own design system can import the same parts from
`@ghostvue/vue`. They keep the menu behavior and paint nothing, so the example
brings its own consumer CSS for the panel and item states.

### Basic use

<GhostExample id="dropdown-menu/basic" />

The headless `GhostDropdownMenu` owns `open` via `useControllableState`, assigns deterministic
IDs via `useGhostId`, positions the panel with `useFloating`, renders through
`GhostPortal` by default, unmounts content after its exit motion, closes on
`Escape` and outside `pointerdown` through `useDismissableLayer`, restores focus
to the trigger on close via `useFocusScope`, and delegates item roving,
typeahead, and activation keys to `useGhostMenuCollection`. The example's
short style block is a starting point to copy: it marks checked items through
`[data-state="checked"]`, dims `[data-disabled]` items, highlights the focused
item, and turns the trigger's marker on `[data-state="open"]`.

### Your own markup with `useGhostDropdownMenu` {#use-ghost-dropdown-menu}

`useGhostDropdownMenu` from `@ghostvue/vue` holds the open state and the ids.
`useGhostMenuCollection` adds the arrow keys, typeahead, `Enter` and `Space` for
the items, and leaves the first focus to you:

- `focusFirstMenuItem(menu)` and `focusLastMenuItem(menu)` focus the first or
  last item that is not disabled. They return `false` when there is none.
- `getMenuItems(menu)` returns those items in order, without the items of a menu
  nested inside.

```vue
<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue'
import {
  focusFirstMenuItem,
  focusLastMenuItem,
  useDismissableLayer,
  useFloating,
  useGhostDropdownMenu,
  useGhostMenuCollection,
} from '@ghostvue/vue'

const trigger = useTemplateRef<HTMLElement>('trigger')
const menu = useTemplateRef<HTMLElement>('menu')

const { isOpen, open, close, triggerId, contentId } = useGhostDropdownMenu()
const { x, y, strategy } = useFloating(trigger, menu, {
  placement: 'bottom-start',
})

useGhostMenuCollection(menu, { onClose: close })
useDismissableLayer(menu, {
  ignore: trigger,
  onDismiss: (reason) => {
    close()
    if (reason === 'escape') trigger.value?.focus()
  },
})

async function openMenu(focusItem: (menu: HTMLElement) => boolean) {
  open()
  await nextTick()
  if (menu.value) focusItem(menu.value)
}

function choose(action: string) {
  console.log(action)
  close()
  trigger.value?.focus()
}
</script>

<template>
  <button
    :id="triggerId"
    ref="trigger"
    type="button"
    aria-haspopup="menu"
    :aria-expanded="isOpen"
    :aria-controls="isOpen ? contentId : undefined"
    @click="isOpen ? close() : openMenu(focusFirstMenuItem)"
    @keydown.down.prevent="openMenu(focusFirstMenuItem)"
    @keydown.up.prevent="openMenu(focusLastMenuItem)"
  >
    File
  </button>
  <div
    v-if="isOpen"
    :id="contentId"
    ref="menu"
    role="menu"
    tabindex="-1"
    :aria-labelledby="triggerId"
    :style="{ position: strategy, left: `${x}px`, top: `${y}px` }"
  >
    <div role="menuitem" tabindex="-1" @click="choose('rename')">Rename</div>
    <div role="menuitem" tabindex="-1" @click="choose('delete')">Delete</div>
  </div>
</template>
```

`Enter` and `Space` click the focused item, so one `click` listener per item is
enough. A checkbox item handles its own keys.

### Styling hooks

<!-- @generated docs-api:styling/ghost-dropdown-menu begin -->

<!-- Source: styling in packages/vue/manifests/ghost-dropdown-menu.manifest.json, packages/vue/manifests/ghost-dropdown-menu-checkbox-item.manifest.json, packages/vue/manifests/ghost-dropdown-menu-content.manifest.json, packages/vue/manifests/ghost-dropdown-menu-group.manifest.json, packages/vue/manifests/ghost-dropdown-menu-item.manifest.json, packages/vue/manifests/ghost-dropdown-menu-label.manifest.json, packages/vue/manifests/ghost-dropdown-menu-radio-group.manifest.json, packages/vue/manifests/ghost-dropdown-menu-radio-item.manifest.json, packages/vue/manifests/ghost-dropdown-menu-separator.manifest.json, packages/vue/manifests/ghost-dropdown-menu-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                       | Hook                                | Description                                                                                                                                              |
| ------------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostDropdownMenuCheckboxItem` | `data-part="checkbox-item"`         | The dropdown menu item element with role=menuitemcheckbox.                                                                                               |
| `GhostDropdownMenuCheckboxItem` | `data-state="checked"`              | The item is checked.                                                                                                                                     |
| `GhostDropdownMenuCheckboxItem` | `data-state="unchecked"`            | The item is not checked.                                                                                                                                 |
| `GhostDropdownMenuCheckboxItem` | `data-disabled` (presence)          | Present while the item is disabled, independent of the checked data-state.                                                                               |
| `GhostDropdownMenuContent`      | `data-part="content"`               | The role=menu surface. It renders while the menu is open and during its exit motion.                                                                     |
| `GhostDropdownMenuContent`      | `data-state="open"`                 | Set while the menu is open.                                                                                                                              |
| `GhostDropdownMenuContent`      | `data-state="closed"`               | Set while the menu plays its own CSS exit motion after closing. The menu is then inert and ignores the pointer. Without exit motion it unmounts at once. |
| `GhostDropdownMenuContent`      | `data-overflow`: `none`, `vertical` | Set while open and positioned: vertical when the items need more room than --ghost-menu-available-height. Scroll the menu only then.                     |
| `GhostDropdownMenuContent`      | `--ghost-menu-available-height`     | Set by the component while open: room in pixels for the menu on the side it opened on. Cap a long menu's max-block-size with it.                         |
| `GhostDropdownMenuGroup`        | `data-part="group"`                 | The role=group element around related items.                                                                                                             |
| `GhostDropdownMenuItem`         | `data-part="item"`                  | The dropdown menu item element with role=menuitem.                                                                                                       |
| `GhostDropdownMenuItem`         | `data-disabled` (presence)          | Present while the item is disabled; absent otherwise.                                                                                                    |
| `GhostDropdownMenuLabel`        | `data-part="label"`                 | Non-focusable heading for a section of the menu.                                                                                                         |
| `GhostDropdownMenuRadioGroup`   | `data-part="radio-group"`           | The role=group element around radio items that share one value.                                                                                          |
| `GhostDropdownMenuRadioItem`    | `data-part="radio-item"`            | The dropdown menu item element with role=menuitemradio.                                                                                                  |
| `GhostDropdownMenuRadioItem`    | `data-state="checked"`              | The item is the selected value of its radio group. data-state is absent otherwise.                                                                       |
| `GhostDropdownMenuRadioItem`    | `data-disabled` (presence)          | Present while the item or its radio group is disabled, independent of the checked data-state.                                                            |
| `GhostDropdownMenuSeparator`    | `data-part="separator"`             | Line between sections of the menu; role=separator, or role=none when decorative.                                                                         |
| `GhostDropdownMenuTrigger`      | `data-part="trigger"`               | The element that opens the menu; aria-expanded mirrors the open state.                                                                                   |
| `GhostDropdownMenuTrigger`      | `data-state="open"`                 | The menu is open.                                                                                                                                        |
| `GhostDropdownMenuTrigger`      | `data-state="closed"`               | The menu is closed.                                                                                                                                      |

The components on this page also set `[aria-expanded]`, `[aria-checked]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-dropdown-menu end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, CSS variables, and executable examples.

<!-- @generated docs-api:vue/ghost-dropdown-menu begin -->

<!-- Source: packages/vue/manifests/ghost-dropdown-menu.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type      | Default | Description                                        |
| ------------- | --------- | ------- | -------------------------------------------------- |
| `defaultOpen` | `boolean` | `false` | Initial open state when `open` is omitted.         |
| `open`        | `boolean` | —       | Controlled open state. Omit for uncontrolled mode. |

| Slot      | Slot props                           | Description                |
| --------- | ------------------------------------ | -------------------------- |
| `default` | `close: () => void`, `open: boolean` | Trigger and content parts. |

<!-- @generated docs-api:vue/ghost-dropdown-menu end -->

<!-- @generated docs-api:themes/ghost-dropdown-menu begin -->

<!-- Source: packages/themes/manifests/ghost-dropdown-menu.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostDropdownMenu` API, which it forwards.

<!-- @generated docs-api:themes/ghost-dropdown-menu end -->

### `GhostDropdownMenu` (root)

Emits `update:open` with `(open: boolean)`. The default slot receives
`{ open: boolean, close: () => void }`.

`GhostDropdownMenu` renders no element, so `class`, `style` and other attributes
on it have nowhere to go and are dropped. Put them on `GhostDropdownMenuTrigger`
or `GhostDropdownMenuContent`. In development, passing them logs
[GHOST124](../warnings.md#ghost124).

### `GhostDropdownMenuTrigger`

Sets `type="button"` (when `as="button"`), `aria-haspopup="menu"`,
`aria-expanded`, `aria-controls`, `data-part="trigger"`, and
`data-state="open" | "closed"`. Any other tag also gets `role="button"` and
`tabindex="0"`. A consumer `role` or `tabindex` wins on every host, including
`as="button"` and a component host. `ArrowDown` / `ArrowUp` opens the menu and
focuses the first or last item. Exposes `{ element, focus, blur }`.

### `GhostDropdownMenuContent`

Keeps `visibility: hidden` until `useFloating().isPositioned` resolves. Sets
`role="menu"`, `tabindex="-1"`, `data-part="content"`, and `data-state`. Exposes
`{ element, focus, blur }`.

### Items and groups

- `GhostDropdownMenuItem` — `role="menuitem"`; emits `select` with the activating
  event. The menu closes unless the handler calls `event.preventDefault()`.
- `GhostDropdownMenuCheckboxItem` — `role="menuitemcheckbox"` with
  `v-model:checked` or plain `v-model`; toggles without closing.
- `GhostDropdownMenuRadioGroup` / `GhostDropdownMenuRadioItem` —
  `menuitemradio` collection with `v-model`; selecting a radio emits
  `(value, event)` and closes unless `event.preventDefault()`.
- `GhostDropdownMenuLabel`, `GhostDropdownMenuSeparator`, `GhostDropdownMenuGroup`
  — structural parts with `data-part` hooks only (no roving focus).

For an item that opens a page, render a link and give it the link's own props:
`<GhostDropdownMenuItem :as="RouterLink" to="/billing">`, or `as="a"` with
`href`. With `vueCompilerOptions.strictTemplates` a missing or wrong prop of the
target is a compile-time error. The checkbox and radio items, and the items of
the context menu and menubar, work the same way. The menu closes when the link is
followed.

## Accessibility

- **Menu semantics:** Trigger advertises `aria-haspopup="menu"`; content uses
  `role="menu"` with roving `tabindex="-1"` items (not a dialog or listbox).
- **Keyboard:** Arrow keys move among enabled items; `Home` / `End` jump;
  typeahead focuses the next match; `Enter` / `Space` activate; checkbox items
  toggle on either key without dismissing; `Escape` closes and returns focus to the
  trigger; `Tab` and `Shift+Tab` close and move to the stop after or before the
  trigger. Keys owned by an active IME composition are left to the input method.
  Typeahead matches the item text without `aria-hidden="true"` content, such as a
  check mark, and a space typed within a query is part of it.
- **Name:** The trigger names the menu. Pass `aria-label` or `aria-labelledby` to
  `GhostDropdownMenuContent` to override it.
- **Dismissal:** Outside pointer and `Escape` use `useDismissableLayer` with the
  trigger ignored so trigger clicks toggle cleanly.

## Specification

See [GhostDropdownMenu specification](/specs/dropdown-menu) and
[ADR 0011](../adr/0011-overlay-primitives.md).
