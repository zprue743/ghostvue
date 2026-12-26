# GhostSubmenu

`GhostSubmenu` nests one menu inside another, such as a list of export formats
under **Export**. It works inside `GhostDropdownMenu`, `GhostContextMenu`, and
`GhostMenubar`, and each host keeps its own way in and its own focus return.
Import `GhostSubmenu`, `GhostSubmenuTrigger`, and `GhostSubmenuContent` from
`@ghostvue/themes` together with the host's parts. To style the child menu
yourself, see [Advanced: headless composition](#advanced-headless-composition).

## Export a report {#nested-export}

<GhostExample id="dropdown-menu/nested-export" />

Open **Report actions** and move to **Export**. `Enter`, `Space`, or
`ArrowRight` opens the child menu and focuses **Include notes**. Toggling that
checkbox keeps both menus open. Choosing **PDF** or **CSV** closes both and
returns focus to **Report actions**. `ArrowLeft` or `Escape` closes only the
child and returns focus to **Export**.

## When to nest a menu {#when-to-nest}

Use a child menu for a short group of related commands that would crowd the
parent list, such as formats, destinations, or layout choices.

- **Keep common commands at the top level.** Every level costs another step
  for pointer and keyboard users.
- **Avoid deep nesting.** There is no depth limit in the code, but a third level
  is hard to follow. Consider a dialog or a page instead.
- **The trigger only opens its child.** It has no `select` event of its own. If
  the parent label should also do something, add that command as the first item
  of the child.
- **Commands only.** Use `GhostPopover` for a panel that holds form fields or
  other focusable controls, and ordinary links for site navigation.

## Use it in each host {#hosts}

Place `GhostSubmenu` inside the host's content part. Fill
`GhostSubmenuContent` with the host's own items, checkboxes, radio items,
groups, labels, and separators, or with another `GhostSubmenu`. They keep the
same events as they have in the parent menu.

| Host                                           | Place it inside            | Child commands          |
| ---------------------------------------------- | -------------------------- | ----------------------- |
| [GhostDropdownMenu](/components/dropdown-menu) | `GhostDropdownMenuContent` | `GhostDropdownMenuItem` |
| [GhostContextMenu](/components/context-menu)   | `GhostContextMenuContent`  | `GhostContextMenuItem`  |
| [GhostMenubar](/components/menubar)            | `GhostMenubarContent`      | `GhostMenubarItem`      |

```vue
<GhostContextMenuContent>
  <GhostContextMenuItem @select="rename">Rename</GhostContextMenuItem>
  <GhostSubmenu>
    <GhostSubmenuTrigger>Open with</GhostSubmenuTrigger>
    <GhostSubmenuContent>
      <GhostContextMenuItem @select="preview">Preview</GhostContextMenuItem>
      <GhostContextMenuItem @select="edit">Text editor</GhostContextMenuItem>
    </GhostSubmenuContent>
  </GhostSubmenu>
</GhostContextMenuContent>
```

The [context menu](/components/context-menu#nested-commands) and
[menubar](/components/menubar#nested-commands) pages show a nested menu in each
of the other hosts.

The themed trigger shows a chevron that points to its inline end. To draw your own, put it in a direct child with `data-part="expand-indicator"` and
`aria-hidden="true"`. See [marks](/components/dropdown-menu#marks).

## Open state {#open-state}

Leave `open` out and the child manages itself. `default-open` shows it the
first time its parent opens. Bind `v-model:open` to control it.

- **One child per level.** Opening a sibling asks the current child to close
  first. If its controlled owner keeps it open, the sibling stays closed.
- **Opening from code never moves focus.** Focus moves into the child only when
  a key or a press opened it.
- **Closing the parent closes every level below it.** A controlled child emits
  `update:open` with `false`. If its owner still passes `true`, it shows again
  when the parent reopens.

Set `disabled` on `GhostSubmenuTrigger` to make a branch unavailable. Arrow
keys and typeahead skip it, and it cannot open.

## Placement and portals {#portal}

The child opens at the trigger's inline end and flips when there is no room.
It renders next to its trigger by default. Set `portal` on
`GhostSubmenuContent` when an ancestor with `overflow` would clip it, and
`portal-to` to choose the destination. A portaled child keeps the same name,
focus entry, and focus return, and a click in it does not dismiss its parents.

A child taller than the window is capped to it and scrolls. A parent that scrolls
because it is [too long](/components/dropdown-menu#long-menus) does not cut off
its child, unless your own CSS puts `transform`, `filter`, `backdrop-filter` or
`contain` on that parent. Set `portal` then.

With a mouse, hovering a trigger opens its child after a short delay without
moving focus. While the pointer heads for the open child, however slowly or
diagonally, the child stays open and other triggers it passes over do not open.
The same holds on the way back to the trigger. When the pointer turns away, or
rests for 300 ms, the usual delays apply to whatever is under it, so a sibling
still takes over promptly. A key or a press ends this at once. Touch and pen
open a child with a press.

## Advanced: headless composition {#advanced-headless-composition}

Teams that bring their own design system can import the same parts from
`@ghostvue/vue`. They keep the behavior and positioning and paint nothing.

<GhostExample id="submenu/basic" />

**Send to** holds a second level, **Team**, and **Publish to** is a disabled
branch. The example's own CSS styles the items. Target
`[data-part="sub-trigger"]` for the trigger, for example to draw the arrow,
and `[data-part="sub-content"]` for the child surface. The trigger has
`data-state="open"` or `"closed"`, and `data-disabled` when disabled. Hide a
decorative arrow from assistive technology.

### Styling hooks

<!-- @generated docs-api:styling/ghost-submenu begin -->

<!-- Source: styling in packages/vue/manifests/ghost-submenu.manifest.json, packages/vue/manifests/ghost-submenu-content.manifest.json, packages/vue/manifests/ghost-submenu-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component             | Hook                                | Description                                                                                                                                              |
| --------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostSubmenuContent` | `data-part="sub-content"`           | Floating child menu surface.                                                                                                                             |
| `GhostSubmenuContent` | `data-state="open"`                 | Set while the child menu is open.                                                                                                                        |
| `GhostSubmenuContent` | `data-state="closed"`               | Set while the menu plays its own CSS exit motion after closing. The menu is then inert and ignores the pointer. Without exit motion it unmounts at once. |
| `GhostSubmenuContent` | `data-overflow`: `none`, `vertical` | Set while open and positioned: vertical when the items need more room than --ghost-menu-available-height. Scroll the menu only then.                     |
| `GhostSubmenuContent` | `--ghost-menu-available-height`     | Set by the component while open: room in pixels for the menu on the side it opened on. Cap a long menu's max-block-size with it.                         |
| `GhostSubmenuTrigger` | `data-part="sub-trigger"`           | Button that opens the child menu.                                                                                                                        |
| `GhostSubmenuTrigger` | `data-state="open"`                 | The child menu is open.                                                                                                                                  |
| `GhostSubmenuTrigger` | `data-state="closed"`               | The child menu is closed.                                                                                                                                |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-submenu end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

See the [generated component references](/reference/) for models, styling
hooks, and executable examples.

### `GhostSubmenu` (root)

Renders no element. Emits `update:open` with `(open: boolean)`.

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

### `GhostSubmenuTrigger`

Renders `<button type="button" role="menuitem">`.

<!-- @generated docs-api:vue/ghost-submenu-trigger begin -->

<!-- Source: packages/vue/manifests/ghost-submenu-trigger.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type      | Default | Description                                                         |
| ---------- | --------- | ------- | ------------------------------------------------------------------- |
| `disabled` | `boolean` | `false` | Excludes this trigger from roving focus, typeahead, and activation. |

| Slot      | Slot props | Description                        |
| --------- | ---------- | ---------------------------------- |
| `default` | —          | Visible label for the nested menu. |

<!-- @generated docs-api:vue/ghost-submenu-trigger end -->

### `GhostSubmenuContent`

Renders the child's `role="menu"` surface.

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

## Accessibility

- **Trigger:** `aria-haspopup="menu"` and `aria-expanded`, plus
  `aria-controls` while the child is open. Give an icon-only trigger an
  accessible name.
- **Child menu:** `aria-labelledby` points at the trigger, also when the child
  is portaled.

| Key                    | Behavior                                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `Enter`, `Space`       | On a trigger, opens the child and focuses its first enabled item, or the menu itself when no item is enabled.         |
| `ArrowRight`           | On a trigger, the same. On an item in a menubar that has no child, opens the next top-level menu.                     |
| `ArrowLeft`            | In a child, closes that level and focuses its trigger.                                                                |
| `ArrowDown`, `ArrowUp` | Moves through the enabled items of the current level and wraps.                                                       |
| `Home`, `End`          | Moves to the first or last enabled item of the current level.                                                         |
| Printable characters   | Typeahead within the current level.                                                                                   |
| `Escape`               | Closes the current level and focuses its trigger. In the host's root menu, closes everything and returns to the host. |
| `Tab`, `Shift+Tab`     | Closes every level and moves to the next or previous stop relative to the host, wherever a portaled child sits.       |

`ArrowRight` and `ArrowLeft` swap in right-to-left layouts.

## Specification

See the [nested menus specification](/specs/submenu) for the full contract.
