# GhostDialog

`GhostDialog` renders a modal or non-modal dialog overlay with accessible
focus trapping, scroll locking, and background isolation. Import
`GhostDialog`, `GhostDialogTrigger`, `GhostDialogOverlay`,
`GhostDialogContent`, `GhostDialogTitle`, `GhostDialogDescription`, and
`GhostDialogClose` from `@ghostvue/vue` for headless use, or from
`@ghostvue/themes` for the default elevation-4 surface and scrim backdrop.

<GhostExample id="dialog/edit-profile" />

The profile card opens an edit dialog that works on a draft copy. **Save
changes** validates the name and email, writes the draft back to the card, and
closes; focus returns to **Edit profile**. If a field is invalid, the dialog
stays open and focus moves to the first field that needs attention. **Cancel**,
`Escape`, and a backdrop click close without saving and the card stays as it
was. Focus enters on the first field, the default when no `initialFocus` is
set. The name row stacks when it gets narrow. When the window is too low for the
form, only the form scrolls, so the title and **Save changes** stay in view.

While the modal is open, `Tab` stays inside, the background is inert, and body
scroll is locked. The overlay and surface render through `GhostPortal` by
default and unmount after their exit motion.

## Themed use and long content

<GhostExample id="dialog/themed" />

The themed surface caps its width and height to the viewport, minus the
`--ghost-space-inset-lg` inset, and scrolls when the content is taller. It stays
centered in both left-to-right and right-to-left documents.

Importing from `@ghostvue/themes` loads `default.css`, styling
`.ghost-dialog-overlay` with `var(--ghost-scrim)` and
`.ghost-dialog-content` with `--ghost-elevation-4-*`, border, hairline width,
radius, inset padding, typography, and focus-ring `--ghost-*` tokens. Composing
`:as="GhostButton"` delegates trigger and close styling cleanly.

`GhostDialogClose` from `@ghostvue/themes` has no look of its own: without `as` it is
the browser's plain button. For a themed button, render it as `GhostButton`:

```vue
<GhostDialogClose :as="GhostButton" variant="soft" tone="neutral">
  Close
</GhostDialogClose>
```

## Scrolling body and footer

In a long themed dialog, keep the title and the buttons in view with two
attributes on your own elements. They work on direct children of
`GhostDialogContent` and [`GhostDrawerContent`](./drawer.md#scrolling-body-and-footer).

- `data-part="body"` takes the free height and scrolls. Everything else in the
  dialog keeps its size and stays in view.
- `data-part="footer"` puts buttons in a row at the end that wraps. It also works
  without a body.

```vue
<GhostDialogContent>
  <GhostDialogTitle>Edit profile</GhostDialogTitle>
  <form
    id="profile"
    data-part="body"
    aria-label="Profile details"
    @submit.prevent="save"
  >
    <!-- fields -->
  </form>
  <div data-part="footer">
    <GhostDialogClose :as="GhostButton" variant="soft" tone="neutral">
      Cancel
    </GhostDialogClose>
    <GhostButton type="submit" form="profile">Save changes</GhostButton>
  </div>
</GhostDialogContent>
```

The footer is outside the form, so the submit button names the form with the
native `form` attribute. `Enter` in a field still submits.

The body scrolls on its own, so give it a role and a name. A `form` with an
`aria-label` has both. Any other element needs `role="region"`. A body that holds
only text also needs `tabindex="0"`, or the keyboard can't scroll it:

```vue
<div data-part="body" role="region" aria-label="Terms" tabindex="0">
  <!-- text -->
</div>
```

Such a body is a `Tab` stop, so focus starts there when it is the first one. Use
[`initialFocus`](#ghostdialogcontent) to start at another element.

In a window lower than `30rem`, for example a phone on its side or a page zoomed
to 400%, the dialog scrolls as a whole. The same happens when a long description
leaves less than `6rem` for the body. Leave the attributes out when the content
always fits.

## Nested dialogs

<GhostExample id="dialog/nested" />

Opening a dialog from inside another dialog stacks their dismissable layers,
trapped focus scopes, `inert` sibling sets, and scroll locks cleanly. Pressing
`Escape` dismisses only the innermost open dialog and restores focus and
isolation back to the outer dialog.

The dialog that opened last is on top, wherever it is declared. A confirmation
can sit next to the dialog that opens it, before or after it.
A surface of your own that opens a dialog needs a `z-index` of 50 or lower. See
[stacking order of overlays](../themes/default.md#overlay-order).

Revoking the link disables the **Revoke link** button that opened the
confirmation, so focus cannot return to it. The confirmation passes
`returnFocus` to send focus to **Done** instead. While the link is active,
`returnFocus` returns `null` and the default target is kept.

## Alert dialogs

To ask for one confirmation and run it, use
[`GhostAlertDialog`](./alert-dialog.md): it has the two buttons, waits for the
action and handles a failure. Build an alert dialog from the parts when it needs
another layout or more than two answers.

<GhostExample id="dialog/alert" />

Passing `role="alertdialog"` on `GhostDialogContent` disables outside-click
dismissal by default so destructive confirmations cannot be dismissed
accidentally by clicking the backdrop, and emits a development warning
([GHOST003](../warnings.md#ghost003)) if no description is provided. The result
is announced in a polite `role="status"` next to the trigger.

## Non-modal and controlled use

- Set `:modal="false"` on `GhostDialog` to disable `aria-modal`, `GhostDialogOverlay`,
  scroll lock, background `inert`, and `Tab` trapping. Non-modal dialogs open at
  mount follow `GhostPopover`'s `openedAtMount` rule so initial render does not
  steal focus on page load, whereas modal dialogs always move focus inside on
  open.
- Use `v-model:open` for controlled state, or omit `open` with `defaultOpen` for
  uncontrolled state.

## Advanced: headless composition

### Basic use

<GhostExample id="dialog/basic" />

Import the same dialog parts from `@ghostvue/vue` when your application owns
the scrim, surface, and focus styles. The modal still traps focus, isolates the
background, and restores focus on close.

`GhostDialog`, `GhostDialogTrigger`, `GhostDialogContent`, and
`GhostDialogTitle` are the minimal composition; the title names the dialog.
`GhostDialogOverlay` (the backdrop), `GhostDialogClose`, and
`GhostDialogDescription` are optional. `Escape` and outside clicks close the
dialog without a close control, and an `alertdialog` needs a description. The
example's short style block is a starting point to copy: it centers the
content, paints the backdrop through the overlay's `[data-state="open"]` hook,
and sizes the title.

### Styling hooks

<!-- @generated docs-api:styling/ghost-dialog begin -->

<!-- Source: styling in packages/vue/manifests/ghost-dialog.manifest.json, packages/vue/manifests/ghost-dialog-close.manifest.json, packages/vue/manifests/ghost-dialog-content.manifest.json, packages/vue/manifests/ghost-dialog-description.manifest.json, packages/vue/manifests/ghost-dialog-overlay.manifest.json, packages/vue/manifests/ghost-dialog-title.manifest.json, packages/vue/manifests/ghost-dialog-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                | Hook                      | Description                                                                                                                                                      |
| ------------------------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostDialogClose`       | `data-part="close"`       | Close control marked with data-part="close".                                                                                                                     |
| `GhostDialogContent`     | `data-part="content"`     | Dialog surface marked with class ghost-dialog-content and data-part="content".                                                                                   |
| `GhostDialogContent`     | `data-state="open"`       | Applied on data-state while mounted and open.                                                                                                                    |
| `GhostDialogContent`     | `data-state="closed"`     | Applied on data-state while the surface plays its exit motion after logical close; the surface is also inert with inline pointer-events: none until it unmounts. |
| `GhostDialogDescription` | `data-part="description"` | Description element marked with data-part="description".                                                                                                         |
| `GhostDialogOverlay`     | `data-part="overlay"`     | Backdrop element marked with class ghost-dialog-overlay and data-part="overlay".                                                                                 |
| `GhostDialogOverlay`     | `data-state="open"`       | Applied on data-state while open and modal.                                                                                                                      |
| `GhostDialogOverlay`     | `data-state="closed"`     | Applied on data-state while the backdrop plays its exit fade after logical close; inline pointer-events: none lets clicks reach the page.                        |
| `GhostDialogTitle`       | `data-part="title"`       | Heading element marked with data-part="title".                                                                                                                   |
| `GhostDialogTrigger`     | `data-part="trigger"`     | Trigger element marked with data-part="trigger".                                                                                                                 |
| `GhostDialogTrigger`     | `data-state="open"`       | Dialog is open.                                                                                                                                                  |
| `GhostDialogTrigger`     | `data-state="closed"`     | Dialog is closed.                                                                                                                                                |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-dialog end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, CSS variables, and executable examples.

<!-- @generated docs-api:vue/ghost-dialog begin -->

<!-- Source: packages/vue/manifests/ghost-dialog.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type      | Default | Description                                                                     |
| ------------- | --------- | ------- | ------------------------------------------------------------------------------- |
| `defaultOpen` | `boolean` | `false` | Initial open state when `open` is omitted.                                      |
| `modal`       | `boolean` | `true`  | Enables modal behavior (trapped focus, scroll lock, inert background, overlay). |
| `open`        | `boolean` | —       | Controlled open state. Omit for uncontrolled mode.                              |

| Slot      | Slot props                           | Description                                                                                                  |
| --------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `default` | `close: () => void`, `open: boolean` | Trigger, overlay, content, title, description, close parts, and optional custom UI reading the scoped state. |

<!-- @generated docs-api:vue/ghost-dialog end -->

<!-- @generated docs-api:themes/ghost-dialog begin -->

<!-- Source: packages/themes/manifests/ghost-dialog.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostDialog` API, which it forwards.

<!-- @generated docs-api:themes/ghost-dialog end -->

### `GhostDialog` (root)

Emits `update:open` with `(open: boolean)`. The default slot receives
`{ open: boolean, close: () => void }`.

`GhostDialog` renders no element, so `class`, `style` and other attributes on it
have nowhere to go and are dropped. Put them on `GhostDialogContent` or another
part. In development, passing them logs [GHOST124](../warnings.md#ghost124).

### `GhostDialogTrigger`

Sets `type="button"` (when `as="button"`), `aria-haspopup="dialog"`,
`aria-expanded`, `aria-controls`, `data-part="trigger"`, and
`data-state="open" | "closed"`. Exposes `{ element, focus, blur }`.

A `tabindex` you pass is kept on every host. Set `-1` when a widget such as a
grid or toolbar moves focus itself.

### `GhostDialogOverlay`

Renders only when both `open` and `modal` are `true`. Sets
`aria-hidden="true"`, `data-part="overlay"`, and `data-state="open"`. Exposes
`{ element, focus, blur }`.

### `GhostDialogContent`

Sets `role`, `aria-modal="true"` (when `modal=true`), `tabindex="-1"`,
`data-part="content"`, `data-state="open"`, `aria-labelledby` (linking
`GhostDialogTitle`), and `aria-describedby` (linking `GhostDialogDescription`).
Exposes `{ element, focus, blur }`.

Three optional props control focus entry and exit. Most dialogs never need
them.

| Prop           | Default     | Behavior                                                                                                                                                                                                     |
| -------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `focusReady`   | `true`      | While `false`, focus does not enter the dialog yet. Use it while content is still positioning or rendering. Once focus has entered, the trap stays on until close.                                           |
| `initialFocus` | `undefined` | Function returning the element to focus on entry. `null` or an invalid element keeps the default: `[data-autofocus]`, then the first tabbable element. The dialog scrolls to an element that is out of view. |
| `returnFocus`  | `undefined` | Function returning the element to focus on close. `null`, or a removed or disabled element, keeps the default: the element focused when the dialog opened.                                                   |

```vue
<GhostDialogContent
  :focus-ready="positioned"
  :initial-focus="() => selectedCell"
  :return-focus="() => (triggerEnabled ? null : inputElement)"
>
  ...
</GhostDialogContent>
```

Both functions run in the browser only, at the moment focus moves. They are
never called during server rendering.

### `GhostDialogTitle`

Sets `id` and `data-part="title"`, and registers as the dialog's accessible name
unless `aria-label` or `aria-labelledby` is provided directly on
`GhostDialogContent`. Exposes `{ element, focus, blur }`.

### `GhostDialogDescription`

Sets `id` and `data-part="description"`, and registers as the dialog's
description (`aria-describedby`) on `GhostDialogContent`. Exposes
`{ element, focus, blur }`.

### `GhostDialogClose`

Closes the enclosing `GhostDialog` on click or keyboard activation and exposes
`{ element, focus, blur }`.

### `useGhostDialog(options?)`

Returns `{ isOpen, isModal, open, close, toggle, triggerId, contentId, titleId, descriptionId }`
for building custom dialog compositions over the same controllable state and
deterministic IDs.

## Accessibility

- **Accessible name & description:** Always render `GhostDialogTitle` (or pass
  `aria-label` / `aria-labelledby` on `GhostDialogContent`). Missing accessible
  names log [GHOST002](../warnings.md#ghost002) in development. For
  `role="alertdialog"`, also render `GhostDialogDescription` (or pass
  `aria-describedby`) to avoid [GHOST003](../warnings.md#ghost003).
- **Modal isolation:** Modal dialogs combine `aria-modal="true"` with `inert` on
  background siblings (excluding `[data-ghost-live]` regions), ref-counted scroll
  locking, and looped `Tab` trapping.
- **Popovers inside dialogs:** Portaled `GhostPopover` layers opened inside a
  modal dialog receive normal `Tab` navigation without focus pull-back, whereas
  inline popovers (`:portal="false"`) keep `Tab` bounded inside the dialog.
- **Focus restoration:** Closing via `Escape`, `GhostDialogClose`, overlay
  click, or controlled close restores focus to the trigger or previously focused
  element after background `inert` is cleared.

## Specification

See [GhostDialog specification](/specs/dialog) and
[ADR 0012: Modal overlays](../adr/0012-modal-overlays.md).
