# GhostDrawer

`GhostDrawer` (also called a Sheet) is an edge-anchored panel built as a
`GhostDialog` variant. It anchors to the `start`, `end`, `top`, or `bottom`
viewport edge and keeps the dialog's focus trapping, dismissal, scroll locking,
and background isolation. Use it for DataTable filter panels, row-detail
inspectors, and navigation drawers. Import `GhostDrawer`, `GhostDrawerTrigger`,
`GhostDrawerOverlay`, `GhostDrawerContent`, `GhostDrawerTitle`,
`GhostDrawerDescription`, and `GhostDrawerClose` from `@ghostvue/vue` for
headless use, or from `@ghostvue/themes` for the default edge panel, scrim, and
slide-in entry. For site navigation that is a side rail on wide screens and a
drawer on narrow ones, use [`GhostNavigationShell`](./navigation-shell.md).

<GhostExample id="drawer/themed" />

**Inspect order** opens an `end`-anchored modal drawer with order details and
actions. Importing from `@ghostvue/themes` loads `default.css`, which styles
`.ghost-drawer-overlay` with `var(--ghost-scrim)` and `.ghost-drawer-content`
with `--ghost-elevation-4-*`, radius, hairline border, inset padding, and
focus-ring tokens. Panels slide and fade in with `@starting-style`.

`GhostDrawer` defaults to `side="end"` and modal behavior. `Tab` loops inside
the open panel while the background is inert. `Escape` dismisses the drawer
and returns focus to **Inspect order**. In a low window only the order details
scroll, so the title and the buttons stay in view.

`GhostDrawerClose` from `@ghostvue/themes` has no look of its own: without `as` it is
the browser's plain button. For a themed button, render it as `GhostButton`:

```vue
<GhostDrawerClose :as="GhostButton" variant="soft" tone="neutral">
  Close
</GhostDrawerClose>
```

## Sides and writing direction

<GhostExample id="drawer/sides" />

`start` and `end` are logical. A drawer portaled to `<body>` cannot inherit the
direction of the subtree around its trigger, so `GhostDrawerContent` resolves it
(explicit `dir` → content ancestor → trigger ancestor → `<html dir>` → `ltr`),
exposes `data-dir="ltr" | "rtl"`, and sets `dir="rtl"` on the panel when needed.
The theme maps `data-side` + `data-dir` to physical `left` / `right` edges.
`top` and `bottom` open as full-width sheets. Set `side` on `GhostDrawer`, or
override it on `GhostDrawerContent`. Every part reports the effective side in
`data-side`.

## Scrolling body and footer

`data-part="body"` on a direct child of the themed `GhostDrawerContent` makes that
element scroll while the rest stays in view, and `data-part="footer"` lines up the
buttons. A `start` or `end` drawer always fills the window, so its footer sits at
the bottom edge also when the body is short.

```vue
<GhostDrawerContent>
  <GhostDrawerTitle>Order #4182</GhostDrawerTitle>
  <div data-part="body" role="region" aria-label="Order details" tabindex="0">
    <!-- text -->
  </div>
  <div data-part="footer">
    <GhostDrawerClose :as="GhostButton" variant="soft" tone="neutral">
      Close
    </GhostDrawerClose>
  </div>
</GhostDrawerContent>
```

Every body needs a role and a name, and one that holds only text needs
`tabindex="0"`. See
[the dialog guide](./dialog.md#scrolling-body-and-footer) for forms and for what
happens in a low window.

## Non-modal drawers

<GhostExample id="drawer/non-modal" />

`:modal="false"` removes `GhostDrawerOverlay`, `aria-modal`, scroll lock,
background `inert`, and the `Tab` trap, so the page stays usable. A non-modal
drawer open at mount does not steal focus. Clicking another focusable control
outside closes the drawer and leaves focus on that control.

## Where focus starts and returns

A drawer focuses its first control when it opens and the control that opened it
when it closes. Three optional props on `GhostDrawerContent` change that. They
are the ones of [`GhostDialogContent`](./dialog.md#ghostdialogcontent):

- `initialFocus` returns the element to start at. The panel scrolls to it when it
  is out of view.
- `returnFocus` returns the element to go to on close. Use it when the control
  that opened the drawer can be gone, for example after deleting its row.
- `focusReady` holds focus back while it is `false`, for content that loads
  late. Focus moves in when it turns `true`.

```vue
<GhostDrawerContent
  :focus-ready="loaded"
  :initial-focus="() => amountInput"
  :return-focus="() => (rowDeleted ? listHeading : null)"
>
  ...
</GhostDrawerContent>
```

Return `null` to keep the default. A non-modal drawer that is open on the first
render does not take focus, so it does not use `initialFocus` then.

## Nested overlays

<GhostExample id="drawer/nested" />

Dialogs, popovers, selects, and menus opened inside a drawer stack above it.
`Escape` dismisses only the topmost layer. `GhostDrawer` uses its own injection
key, so `GhostDialog` parts inside a drawer always bind to their own dialog.

In the theme, these overlays share one `z-index`, and their place in the page
decides which is on top. Do not raise it on a drawer: see
[stacking order of overlays](../themes/default.md#overlay-order).

## Motion

With `prefers-reduced-motion: no-preference`, panels slide in from their edge on
the gentle spring, which slows into place without overshooting, and fade in
using `--ghost-motion-enter-duration` and `--ghost-motion-enter-easing`. With
`prefers-reduced-motion: reduce`, the theme sets `translate: none` and keeps
only a short opacity fade. Closing slides the panel back to its edge over the
faster `--ghost-motion-exit-duration` (a fade only under reduced motion). Focus,
scroll lock, and background `inert` release as soon as it closes, and the panel
unmounts when the slide ends (see [GhostPresence](./presence.md)).

## Advanced: headless composition

### Basic use

<GhostExample id="drawer/basic" />

Use the headless parts when your application supplies the panel and scrim
styles. The example keeps the default end side, dismissal, and focus behavior.

`GhostDrawer`, `GhostDrawerTrigger`, `GhostDrawerContent`, and
`GhostDrawerTitle` are the minimal composition; the title names the drawer.
`GhostDrawerOverlay` (the backdrop), `GhostDrawerClose`, and
`GhostDrawerDescription` are optional. `Escape` and outside clicks close the
drawer without a close control, and an `alertdialog` drawer needs a
description. The example's short style block is a starting point to copy: it
pins the content to its edge through the `[data-side]` and `[data-dir]` hooks
and paints the backdrop through the overlay's `[data-state="open"]` hook.

### Styling hooks

<!-- @generated docs-api:styling/ghost-drawer begin -->

<!-- Source: styling in packages/vue/manifests/ghost-drawer.manifest.json, packages/vue/manifests/ghost-drawer-close.manifest.json, packages/vue/manifests/ghost-drawer-content.manifest.json, packages/vue/manifests/ghost-drawer-description.manifest.json, packages/vue/manifests/ghost-drawer-overlay.manifest.json, packages/vue/manifests/ghost-drawer-title.manifest.json, packages/vue/manifests/ghost-drawer-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                | Hook                                         | Description                                                                                                                                                      |
| ------------------------ | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostDrawerClose`       | `data-part="close"`                          | Close control marked with data-part="close".                                                                                                                     |
| `GhostDrawerContent`     | `data-part="content"`                        | Drawer surface with class ghost-drawer-content.                                                                                                                  |
| `GhostDrawerContent`     | `data-state="open"`                          | Applied on data-state while mounted and open.                                                                                                                    |
| `GhostDrawerContent`     | `data-state="closed"`                        | Applied on data-state while the surface plays its exit motion after logical close; the surface is also inert with inline pointer-events: none until it unmounts. |
| `GhostDrawerContent`     | `data-side`: `start`, `end`, `top`, `bottom` | Effective side (the content override when set, otherwise the root side) on the surface. Always present.                                                          |
| `GhostDrawerContent`     | `data-dir`: `ltr`, `rtl`                     | Resolved writing direction on content, used to map the logical start and end sides. Always present.                                                              |
| `GhostDrawerDescription` | `data-part="description"`                    | Description element marked with data-part="description".                                                                                                         |
| `GhostDrawerOverlay`     | `data-part="overlay"`                        | Backdrop element marked with class ghost-drawer-overlay and data-part="overlay".                                                                                 |
| `GhostDrawerOverlay`     | `data-state="open"`                          | Applied on data-state while open and modal.                                                                                                                      |
| `GhostDrawerOverlay`     | `data-state="closed"`                        | Applied on data-state while the backdrop plays its exit fade after logical close; inline pointer-events: none lets clicks reach the page.                        |
| `GhostDrawerOverlay`     | `data-side`: `start`, `end`, `top`, `bottom` | Effective side (the content override when set, otherwise the root side) on the backdrop. Always present.                                                         |
| `GhostDrawerTitle`       | `data-part="title"`                          | Heading element marked with data-part="title".                                                                                                                   |
| `GhostDrawerTrigger`     | `data-part="trigger"`                        | Trigger element marked with data-part="trigger".                                                                                                                 |
| `GhostDrawerTrigger`     | `data-state="open"`                          | Drawer is open.                                                                                                                                                  |
| `GhostDrawerTrigger`     | `data-state="closed"`                        | Drawer is closed.                                                                                                                                                |
| `GhostDrawerTrigger`     | `data-side`: `start`, `end`, `top`, `bottom` | Effective side (the content override when set, otherwise the root side) on the trigger. Always present.                                                          |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-drawer end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, CSS variables, and executable examples.

<!-- @generated docs-api:vue/ghost-drawer begin -->

<!-- Source: packages/vue/manifests/ghost-drawer.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                                                      | Default | Description                                                                        |
| ------------- | --------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------- |
| `defaultOpen` | `boolean`                                                 | `false` | Initial open state when `open` is omitted.                                         |
| `dir`         | `GhostDrawerDirection` `'ltr' \| 'rtl'`                   | —       | Explicit writing direction for mapping logical `start` / `end` sides.              |
| `modal`       | `boolean`                                                 | `true`  | Enables modal behavior (trapped focus, scroll lock, inert background, overlay).    |
| `open`        | `boolean`                                                 | —       | Controlled open state. Omit for uncontrolled mode.                                 |
| `side`        | `GhostDrawerSide` `'bottom' \| 'end' \| 'start' \| 'top'` | `"end"` | Viewport edge the drawer is anchored to (`'start'`, `'end'`, `'top'`, `'bottom'`). |

| Slot      | Slot props                                                    | Description                                                            |
| --------- | ------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `default` | `close: () => void`, `open: boolean`, `side: GhostDrawerSide` | Drawer trigger, overlay, content, title, description, and close parts. |

<!-- @generated docs-api:vue/ghost-drawer end -->

<!-- @generated docs-api:themes/ghost-drawer begin -->

<!-- Source: packages/themes/manifests/ghost-drawer.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostDrawer` API, which it forwards.

<!-- @generated docs-api:themes/ghost-drawer end -->

### `GhostDrawer` (root)

Props: `open`, `defaultOpen`, `modal` (default `true`), `side` (default
`'end'`), and `dir`. Emits `update:open`. The default slot receives
`{ open, close, side }`.

`GhostDrawer` renders no element, so `class`, `style` and other attributes on it
have nowhere to go and are dropped. Put them on `GhostDrawerContent` or another
part. In development, passing them logs [GHOST124](../warnings.md#ghost124).

### `GhostDrawerTrigger`

Sets `type="button"` (for `as="button"`), `aria-haspopup="dialog"`,
`aria-expanded`, `aria-controls`, `data-part="trigger"`, `data-state`, and
`data-side`.

A `tabindex` you pass is kept on every host. Set `-1` when a widget such as a
grid or toolbar moves focus itself.

### `GhostDrawerOverlay`

Renders only while open and modal. Sets `aria-hidden="true"`,
`data-part="overlay"`, `data-state="open"`, and `data-side`.

### `GhostDrawerContent`

Props: `as`, `side`, `dir`, `role`, `closeOnEscape`, `closeOnOutsideClick`,
`portal`, `portalTo`, and the three
[focus options](#where-focus-starts-and-returns). Sets `role`, `aria-modal="true"` (when modal),
`tabindex="-1"`, `data-part="content"`, `data-state="open"`, `data-side`,
`data-dir`, `aria-labelledby`, and `aria-describedby`.

### `GhostDrawerTitle`, `GhostDrawerDescription`, `GhostDrawerClose`

Title and Description register their IDs for `aria-labelledby` and
`aria-describedby`. Close closes the drawer on click, `Enter`, or `Space`.
Every part exposes `{ element, focus, blur }`.

### `useGhostDrawer(options?)` and `resolveDrawerDir(options?)`

`useGhostDrawer` returns `{ isOpen, isModal, side, dir, open, close, toggle, triggerId, contentId, titleId, descriptionId }`.
`resolveDrawerDir({ dir, contentElement, triggerElement, documentElement })`
returns `'ltr' | 'rtl'` and is safe to call during SSR.

## Accessibility

- Always render `GhostDrawerTitle` (or pass `aria-label` / `aria-labelledby` on
  `GhostDrawerContent`); otherwise [GHOST002](../warnings.md#ghost002) is logged
  in development. `role="alertdialog"` also needs a description
  ([GHOST003](../warnings.md#ghost003)).
- Modal drawers trap focus, mark the background `inert`, and restore focus to
  the trigger after closing.
- Placement and direction are visual only; the drawer is announced as a dialog.
- In forced-colors mode the panel uses system `Canvas` / `CanvasText` colors and
  a `Highlight` focus outline.

## Specification

See [GhostDrawer specification](/specs/drawer),
[GhostDialog](./dialog.md), and
[ADR 0012: Modal overlays](../adr/0012-modal-overlays.md).
