# GhostContextMenu

`GhostContextMenu` implements the WAI-ARIA APG **context menu** pattern for
[GHO-92](https://linear.app/ghost-vue/issue/GHO-92): right-click, long-press, and
`Shift+F10` / `ContextMenu` keyboard shortcuts open a portaled `role="menu"` at the
pointer via a virtual `useFloating` anchor.

Import parts from `@ghostvue/vue` for headless use, or from `@ghostvue/themes` for the
default elevated menu surface (same item tokens as `GhostDropdownMenu`).

<GhostExample id="context-menu/themed" />

Right-click any file row or focus it and press `Shift+F10` (or the `ContextMenu`
key) to open the menu. The themed `GhostContextMenuContent` sets `data-themed` so
portaled panels receive elevation-3 tokens outside a `.ghost-theme` host, and
each action announces its outcome in the `role="status"` footer.

Choose **Open with → Preview** to act on the invoking file, or **View → Row
density → Compact** to change the list. Enter, Space, and the forward arrow
open a child. The back arrow and Escape return to its trigger. Escape at the
root returns to the file row. Tab and Shift+Tab continue from that row even
when a child is portaled. Forward is Right in LTR and Left in RTL.

Use `GhostContextMenuItem`, checkbox items, or radio items inside
`GhostSubmenuContent`. The shared parts also support controlled open state
and custom portal targets. [Shared submenu API](/components/dropdown-menu#nested-actions)

## Basic use

<GhostExample id="context-menu/basic" />

Right-click or focus the target and press `Shift+F10` to open. Item keyboard behavior
comes from `useGhostMenuCollection` (shared with `GhostDropdownMenu`). The native
`contextmenu` event is suppressed only when this menu actually opens.

## API

See the [generated component references](/reference/) for props, emits, slots, and
styling hooks.

<!-- @generated docs-api:vue/ghost-context-menu begin -->

<!-- Source: packages/vue/manifests/ghost-context-menu.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type      | Default | Description                  |
| ------------- | --------- | ------- | ---------------------------- |
| `defaultOpen` | `boolean` | `false` | Declared prop `defaultOpen`. |
| `open`        | `boolean` | —       | Declared prop `open`.        |

| Slot      | Slot props                           | Description        |
| --------- | ------------------------------------ | ------------------ |
| `default` | `close: () => void`, `open: boolean` | Container content. |

<!-- @generated docs-api:vue/ghost-context-menu end -->

<!-- @generated docs-api:themes/ghost-context-menu begin -->

<!-- Source: packages/themes/manifests/ghost-context-menu.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostContextMenu` API, which it forwards.

<!-- @generated docs-api:themes/ghost-context-menu end -->

## Specification

See [GhostContextMenu specification](/specs/context-menu) and
[ADR 0011](../adr/0011-overlay-primitives.md).
