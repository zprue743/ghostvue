---
schemaVersion: 1.0.0
component: GhostDialog
components:
  - GhostDialog
  - GhostDialogTrigger
  - GhostDialogOverlay
  - GhostDialogContent
  - GhostDialogTitle
  - GhostDialogDescription
  - GhostDialogClose
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'Approved for minimal `GhostDialog` (GHO-28 PR 2 of 2). zprue743 approved the 0.9.0 additions on 2026-12-26, as written in PR #1214: https://github.com/zprue743/ghostvue/pull/1214, with the initial focus part narrowed in PR #1222: https://github.com/zprue743/ghostvue/pull/1222. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-dialog.manifest.json
  - packages/vue/manifests/ghost-dialog-trigger.manifest.json
  - packages/vue/manifests/ghost-dialog-overlay.manifest.json
  - packages/vue/manifests/ghost-dialog-content.manifest.json
  - packages/vue/manifests/ghost-dialog-title.manifest.json
  - packages/vue/manifests/ghost-dialog-description.manifest.json
  - packages/vue/manifests/ghost-dialog-close.manifest.json
  - packages/themes/manifests/ghost-dialog.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# GhostDialog specification

**Status:** Approved for minimal `GhostDialog` (GHO-28 PR 2 of 2).
**Predecessor:** [ADR 0012: Modal overlays](../adr/0012-modal-overlays.md) and
PR #66 (`useScrollLock`, `useInertOthers`, and `dismissable-layer-stack.ts`).

> **Added in 0.9.0 (approved on 2026-12-26):** a body that scrolls between the title
> and the footer. See [Additions for 0.9.0](#additions-0-9-0).

## Purpose and user problems

`GhostDialog` provides a composable headless and themed dialog system supporting
modal dialogs, alert dialogs (`role="alertdialog"`), and non-modal dialogs
(`modal=false`). It composes `@ghostvue/vue`'s internal modal primitives
(`useScrollLock`, `useInertOthers`, `dismissable-layer-stack.ts`) with
`GhostPortal`, `useDismissableLayer`, `useFocusScope`, `useControllableState`,
and `useGhostId` so applications get reliable Tab trapping, background isolation,
scroll locking without layout shift, accessible labeling, and nested layer
coordination without relying on native `<dialog>.showModal()`.

## Non-goals

- Exit motion is CSS-only and owned by the
  [presence lifecycle](/specs/presence): no JavaScript leave hooks, keyframe
  orchestration, or `forceMount` prop.
- Anchored floating positioning (`GhostPopover` and `useFloating` handle that).
- Pre-built confirmation state machines or async action spinners.
- Drawers, sheets, or command palettes (those will build on `GhostDialog` in
  later components).

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostDialog` (root state and context provider; renderless)
- `GhostDialogTrigger` (control that opens/toggles the dialog)
- `GhostDialogOverlay` (modal backdrop rendered while open and `modal=true`)
- `GhostDialogContent` (dialog/alertdialog surface composing focus scope,
  dismissable layer, scroll lock, and background inert)
- `GhostDialogTitle` (`h2` heading automatically linked via `aria-labelledby`)
- `GhostDialogDescription` (`p` description automatically linked via
  `aria-describedby`)
- `GhostDialogClose` (convenience close button inside dialog content)
- `useGhostDialog` (composable returning reactive open/modal state, controls,
  and deterministic part IDs)
- Types: `GhostDialogProps`, `GhostDialogSlotProps`,
  `GhostDialogTriggerElement`, `GhostDialogTriggerProps`,
  `GhostDialogTriggerExposed`, `GhostDialogOverlayElement`,
  `GhostDialogOverlayProps`, `GhostDialogOverlayExposed`,
  `GhostDialogContentElement`, `GhostDialogContentRole`,
  `GhostDialogContentProps`, `GhostDialogContentExposed`,
  `GhostDialogTitleElement`, `GhostDialogTitleProps`,
  `GhostDialogTitleExposed`, `GhostDialogDescriptionElement`,
  `GhostDialogDescriptionProps`, `GhostDialogDescriptionExposed`,
  `GhostDialogCloseElement`, `GhostDialogCloseProps`,
  `GhostDialogCloseExposed`, `UseGhostDialogOptions`, `UseGhostDialogReturn`,
  `GhostDialogContext`

Themed exports from `@ghostvue/themes`:

- `GhostDialog`, `GhostDialogTrigger`, `GhostDialogOverlay`,
  `GhostDialogContent`, `GhostDialogTitle`, `GhostDialogDescription`,
  `GhostDialogClose` (plus re-exported types and styles via `default.css`)

### Props and configuration

#### `GhostDialog` (root)

| Prop          | Type                   | Default     | Contract                                                                                |
| ------------- | ---------------------- | ----------- | --------------------------------------------------------------------------------------- |
| `open`        | `boolean \| undefined` | `undefined` | Controlled open state. Omit for uncontrolled mode.                                      |
| `defaultOpen` | `boolean`              | `false`     | Initial open state in uncontrolled mode.                                                |
| `modal`       | `boolean`              | `true`      | Enables focus trapping/looping, scroll lock, inert siblings, `aria-modal`, and overlay. |

#### `GhostDialogTrigger`

| Prop       | Type                                                | Default    | Contract                                                                                                                              |
| ---------- | --------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `as`       | `GhostDialogTriggerElement` (`Component \| string`) | `'button'` | Element tag or component (for example `GhostButton`).                                                                                 |
| `disabled` | `boolean`                                           | `false`    | Prevents opening/toggling when `true`. Uses native `disabled` on `<button>` / button components and `aria-disabled="true"` otherwise. |

#### `GhostDialogOverlay`

| Prop       | Type                                                | Default  | Contract                                                                   |
| ---------- | --------------------------------------------------- | -------- | -------------------------------------------------------------------------- |
| `as`       | `GhostDialogOverlayElement` (`Component \| string`) | `'div'`  | Element tag or component for the backdrop.                                 |
| `portal`   | `boolean`                                           | `true`   | Renders overlay through `GhostPortal` when `true`, or inline when `false`. |
| `portalTo` | `GhostPortalTarget`                                 | `'body'` | Teleport target passed to `GhostPortal` when `portal` is `true`.           |

Renders only when both `open` and `modal` are `true`.

#### `GhostDialogContent`

| Prop                  | Type                                                | Default                              | Contract                                                                       |
| --------------------- | --------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------ |
| `as`                  | `GhostDialogContentElement` (`Component \| string`) | `'div'`                              | Element tag or component for the dialog surface.                               |
| `role`                | `'dialog' \| 'alertdialog'`                         | `'dialog'`                           | Semantic role. `'alertdialog'` turns off outside-click close by default.       |
| `closeOnEscape`       | `boolean`                                           | `true`                               | Whether `Escape` dismisses the topmost dialog layer.                           |
| `closeOnOutsideClick` | `boolean \| undefined`                              | `true` (`false` for `'alertdialog'`) | Whether pointer clicks outside content (including overlay) dismiss the dialog. |
| `portal`              | `boolean`                                           | `true`                               | Teleports content through `GhostPortal` when `true`, or inline when `false`.   |
| `portalTo`            | `GhostPortalTarget`                                 | `'body'`                             | Teleport target passed to `GhostPortal` when `portal` is `true`.               |
| `focusReady`          | `boolean`                                           | `true`                               | Gates the first focus-scope activation of each opening (see Focus behavior).   |
| `initialFocus`        | `(() => HTMLElement \| null) \| undefined`          | `undefined`                          | Preferred initial focus target; invalid or `null` keeps the default order.     |
| `returnFocus`         | `(() => HTMLElement \| null) \| undefined`          | `undefined`                          | Preferred close focus target; invalid or `null` keeps the saved opener.        |

#### `GhostDialogTitle`

| Prop | Type                                              | Default | Contract                                      |
| ---- | ------------------------------------------------- | ------- | --------------------------------------------- |
| `as` | `GhostDialogTitleElement` (`Component \| string`) | `'h2'`  | Element tag or component for the dialog name. |

#### `GhostDialogDescription`

| Prop | Type                                                    | Default | Contract                                             |
| ---- | ------------------------------------------------------- | ------- | ---------------------------------------------------- |
| `as` | `GhostDialogDescriptionElement` (`Component \| string`) | `'p'`   | Element tag or component for the dialog description. |

#### `GhostDialogClose`

| Prop       | Type                                              | Default    | Contract                         |
| ---------- | ------------------------------------------------- | ---------- | -------------------------------- |
| `as`       | `GhostDialogCloseElement` (`Component \| string`) | `'button'` | Element tag or component.        |
| `disabled` | `boolean`                                         | `false`    | Disables activation when `true`. |

### v-model contracts

`GhostDialog` owns `open` via `useControllableState`:

- `v-model:open` (`open` + `update:open`).
- When `open` is `undefined`, internal state initializes to `defaultOpen` and
  transitions automatically on trigger, dismissable-layer, or close control
  events while emitting `update:open`.
- When `open` is boolean, `update:open` is emitted and the consumer owns the
  state update.

### Events, callbacks, slots, and exposed methods

- `GhostDialog` emits `update:open` with `[open: boolean]`.
- `GhostDialog` default slot receives `{ open: boolean, close: () => void }`.
- `GhostDialogTrigger`, `GhostDialogOverlay`, `GhostDialogContent`,
  `GhostDialogTitle`, `GhostDialogDescription`, and `GhostDialogClose` expose
  `{ element: HTMLElement | null, focus(options?: FocusOptions): void, blur(): void }`.

## State model

- Two binary open states: `'closed'` and `'open'`.
- Closed dialogs release scroll lock, inert attributes, `layerStack` entries,
  and `trappedStack` entries immediately on logical close.
  `GhostDialogOverlay` and `GhostDialogContent` render via `v-if` on
  `useGhostPresence`: they stay mounted with `data-state="closed"` only while
  their own CSS exit motion runs (content also `inert` and both
  `pointer-events: none`), then unmount
  ([presence spec](/specs/presence#state-model)).
- Each opening moves the overlay and content portals to the end of their target,
  overlay first, so the dialog that opened last is on top wherever it is
  declared. A dialog that reopens while a part is still fading out keeps its
  place ([portal spec](/specs/portal)).
- Modals that open in the same update never make each other unusable: the
  innermost, or the last of unrelated ones, stays interactive, and the ones
  below it are `inert` until it closes.
- `data-state="open" | "closed"` is set on `GhostDialogTrigger`,
  `GhostDialogOverlay`, and `GhostDialogContent`.

### Loading, empty, disabled, read-only, and error states

`GhostDialogTrigger` and `GhostDialogClose` support `disabled`.

## Consumer data

`GhostDialog` holds no domain collections and never mutates consumer props.

## Accessibility contract

Follows WAI-ARIA APG Dialog (Modal) and Alert Dialog patterns:

### Semantics and relationships

- `GhostDialogTrigger`: `type="button"` (when `as="button"`),
  `aria-haspopup="dialog"`, `aria-expanded="true" | "false"`,
  `aria-controls="<contentId>"`, `data-part="trigger"`, `data-state`.
  A consumer `tabindex` is kept on every host, so a widget that manages focus
  itself can take the trigger out of the Tab order.
- `GhostDialogOverlay`: `aria-hidden="true"`, `data-part="overlay"`,
  `data-state="open"`.
- `GhostDialogContent`: `role="dialog" | "alertdialog"`,
  `aria-modal="true"` when `modal=true` (omitted when `modal=false`),
  `tabindex="-1"`, `data-part="content"`, `data-state="open"`,
  `aria-labelledby="<titleId>"` when `GhostDialogTitle` is mounted (unless
  `aria-label` or `aria-labelledby` is explicitly provided), and
  `aria-describedby="<descriptionId>"` when `GhostDialogDescription` is mounted
  (unless `aria-describedby` is explicitly provided).
- **Development diagnostics:**
  - `GHOST002`: warns in development if `GhostDialogContent` mounts without an
    accessible name (`GhostDialogTitle`, `aria-label`, or `aria-labelledby`).
  - `GHOST003`: warns in development if `GhostDialogContent` with
    `role="alertdialog"` mounts without a description (`GhostDialogDescription`
    or `aria-describedby`).

### Keyboard interaction

| Key                 | Where                             | Behavior                                                                            |
| ------------------- | --------------------------------- | ----------------------------------------------------------------------------------- |
| `Enter` / `Space`   | `GhostDialogTrigger`              | Opens/toggles the dialog (`role="button"` + `tabindex="0"` for non-button `as`).    |
| `Escape`            | Topmost open `GhostDialogContent` | Closes the dialog when `closeOnEscape` is `true` and restores focus to the trigger. |
| `Enter` / `Space`   | `GhostDialogClose`                | Closes the dialog and restores focus to the trigger.                                |
| `Tab` / `Shift+Tab` | Inside `GhostDialogContent`       | Loops within the dialog when `modal=true`; moves freely when `modal=false`.         |

### Focus behavior

- When `modal=true`: uses `useFocusScope` with `{ trapped: true, loop: true,
autoFocus: true, restoreFocus: true }`. Even when open at mount (`defaultOpen`
  or initial `open=true`), a modal dialog moves initial focus inside the dialog
  (matching APG Dialog entry behavior) and traps `Tab` / `Shift+Tab`.
- When `modal=false`: sets `trapped: false, loop: false`, and follows
  `GhostPopover`'s `openedAtMount` rule (`autoFocus: () => !openedAtMount`).
  Allows clicking outside focusable controls without pulling focus back, while
  still restoring focus to the trigger on `Escape`, `GhostDialogClose`, or
  outside clicks on non-focusable areas.
- Upper dismissable layers: per [ADR 0012](../adr/0012-modal-overlays.md) and
  `dismissable-layer-stack.ts`, a portaled `GhostPopover` opened inside a modal
  dialog owns `Tab` while focus sits outside the dialog root, while an inline
  (`portal=false`) popover inside the dialog keeps `Tab` bounded inside the modal
  dialog.
- Focus readiness and targets (GHO-209, added for the anchored
  DatePicker, specified in `docs/components/date-picker-spec.md`):
  - `focusReady` (default `true`) gates the first focus-scope activation of
    each opening. Activation also waits for portal placement. Scroll lock,
    background `inert`, and dismissal start when the dialog opens. Once the
    scope has activated, it stays active (and a modal trap stays on) until
    close, even if `focusReady` turns `false` again.
  - The element focused when an opening starts is captured before background
    `inert` applies, because browsers blur a focused element once it becomes
    inert. When activation was deferred, that element is the restore fallback.
    A dialog closed before it ever activated restores focus the same way if
    focus was left on `<body>`.
  - `initialFocus` is resolved at activation, after mount. A missing,
    disconnected, unfocusable, or outside-the-content element keeps the default
    order (`[data-autofocus]`, first tabbable, the content). A target that is
    out of view is [scrolled into view](#focus-scrolls-into-view).
  - `returnFocus` is resolved on each close that restores focus, after mount.
    A missing, disconnected, or unfocusable (for example disabled) element
    keeps the saved opener. It is not called while a controlled parent keeps
    the dialog open, and focus does not move in that case.
  - A modal dialog with no usable opener, for example one that is open on the
    first render, returns focus to its trigger. If the trigger cannot take
    focus either, a dialog around it keeps focus inside.
  - Resolvers are plain functions read at those moments, so a descendant can
    register its target (for example a Calendar grid cell) without timers or
    DOM queries into undocumented nesting.
  - `GhostDrawerContent` has the same three props; see its
    [focus options](/specs/drawer#focus-options).
- On modal close, `useInertOthers` releases `inert` from background elements
  before `useFocusScope` restores focus to the trigger/previous element.
- Modal outside-pointer close happens on `pointerdown`, so the overlay is gone
  before the press finishes. Chromium and Firefox then dispatch `mousedown` at
  the uncovered page, which the dialog cancels so it cannot blur the restored
  focus. WebKit dispatches no `mousedown` once its target is removed but still
  moves focus to `<body>` as the press default action; the dialog therefore
  reapplies the restored focus in the next task when, and only when, focus was
  dropped to `<body>` (a deliberate move to another control is kept). Covered in
  Chromium, Firefox, and WebKit by the `@cross-browser` dialog e2e spec.

## Rendering and customization

- Headless `data-part` hooks: `trigger`, `overlay`, `content`, `title`,
  `description`, `close`. `data-state`: `open` | `closed`.
- Classes: `.ghost-dialog-overlay` and `.ghost-dialog-content`.
- `@ghostvue/themes` CSS (`ghost-dialog.css`) under `@layer ghostvue-theme`
  styles `.ghost-dialog-overlay` with `var(--ghost-scrim)`
  and `.ghost-dialog-content` with `--ghost-elevation-4-*`, `--ghost-radius-lg`,
  `--ghost-border-hairline-width`, `--ghost-surface-fg`, `--ghost-space-inset-lg`,
  `--ghost-space-gap-*`, focus-ring tokens, typography tokens, and
  `@media (forced-colors: active)`. Exit recipes on `[data-state='closed']`
  use `--ghost-motion-exit-*` (fade-only under reduced motion); geometry and
  forced-colors rules do not depend on `[data-state='open']`.

## Environment behavior

### SSR and hydration

- `useGhostId` generates deterministic IDs across server and client.
- Closed dialogs render only the trigger (`v-if="false"` on overlay/content).
- `defaultOpen: true` renders overlay and content inline cleanly via
  `GhostPortal` with zero `window` or `document` access during setup.

### Mobile and touch

- `useDismissableLayer` uses capture-phase `pointerdown` for mouse, touch, and
  pen parity. `GhostDialogContent` stays constrained to viewport bounds.

## Performance

- Zero global listeners, scroll locks, or `inert` attributes exist when the
  dialog is closed.

## Composition

- `useGhostDialog` + `useControllableState` + `useGhostId`
- `GhostPortal`
- `useDismissableLayer` + `dismissable-layer-stack.ts`
- `useFocusScope`
- `useScrollLock`
- `useInertOthers` (keeping both `contentElement` and `overlayElement` active)

## Test plan

- **Unit & SSR (`packages/vue/src/GhostDialog.test.ts`,
  `use-focus-scope.test.ts`, `overlay-ssr.test.ts`, `dev-codes.test.ts`):**
  every part, props, exposed refs, `modal` vs non-modal, `alertdialog`, `GHOST002`/
  `GHOST003`, inline `portal=false` popover Tab containment inside a modal
  dialog, overlay order before/after content keeping both non-inert, nested
  dialogs, Node SSR without globals, and `focusReady` / `initialFocus` /
  `returnFocus` defaults, fallbacks, SSR without resolver calls, and hydration
  of an initially open, not-yet-ready dialog.
- **Theme integration (`tests/integration/ghost-dialog-themed.test.ts`,
  `ghost-dialog-theme-css.test.ts`):** all themed wrappers preserving >= 80%
  line coverage in `packages/themes/src`, CSS tokens (`--ghost-scrim`)
  with token-only exit recipes and no unexpected literals.
- **Browser E2E (`tests/e2e/dialog.spec.ts`):** Tab/Shift+Tab wrap, Escape,
  overlay click, `closeOnEscape`/`closeOnOutsideClick=false`, scroll lock with
  no layout shift, inert background (skipping `[data-ghost-live]`), focus
  restore, nested dialogs, popover inside dialog (portaled and `portal=false`),
  `alertdialog`, `modal=false`, and Axe clean. Deferred focus entry
  (`focusReady`, registered `initialFocus` target, trap continuity, nested
  dialogs, disabled and removed opener with `returnFocus`, close before
  readiness, ignored controlled close, and cleanup).
  `tests/e2e/dialog-stacking.spec.ts` presses with the real mouse on a dialog
  opened in the app's mounted hook, on a list inside it, on a dialog declared
  before its opener, and on nested dialogs open on the first render, and checks
  their order in `<body>`.
- **Cross-browser (`@cross-browser`, Chromium, Firefox, WebKit):** focus trap
  and overlay-click restore, nested dialog Escape, root scroll lock with
  `html { overflow-y: scroll }`, and the modal primitives (portaled popover Tab
  inside a trap, body scroll lock, inert background). Headless Firefox and
  WebKit on Linux only have 0px overlay scrollbars, so scroll-lock specs assert
  `padding-right` compensation equal to the classic scrollbar width in Chromium
  and no compensation (untouched inline padding) in Firefox and WebKit; the
  overflow lock, zero scroll delta, and zero layout shift are asserted
  everywhere.

## Documentation plan

- `docs/components/dialog.md` with API reference and `<GhostExample />` entries
  for `dialog/basic`, `dialog/themed`, `dialog/nested`, and `dialog/alert`.
- Sidebar entry in `apps/docs/.vitepress/docs-nav.ts`, roadmap status update in
  `docs/roadmap.md`, `docs/warnings.md` updated via `renderGhostCodeDocs()`, and
  manifests regenerated via `pnpm manifests:write`.

## Compatibility and release impact

- Additive minor release (`minor` Changeset) for `@ghostvue/vue` and
  `@ghostvue/themes`.
- PR 1 review fix in `dismissable-layer-stack.ts` ensures non-portaled child
  layers inside a trapped root do not bypass the dialog's Tab trap.

## Additions for 0.9.0 {#additions-0-9-0}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for 0.9.0**, as written in
> [PR #1214](https://github.com/zprue743/ghostvue/pull/1214)
> and narrowed in [PR #1222](https://github.com/zprue743/ghostvue/pull/1222). The section corrects how the focus scope in `@ghostvue/vue` scrolls
> ([details](#focus-scrolls-into-view)), and adds one theme style for
> `GhostDialogContent` and `GhostDrawerContent` in `@ghostvue/themes`
> ([details](#scrolling-body)). Both are implemented.

### Problem {#scrolling-body-problem}

A themed dialog or drawer that is taller than the window scrolls as a whole. In
a long form the title leaves at the top and Save is only reachable at the end.
An app that wants both to stay writes the layout itself: the Billing showcase
needs about 30 lines of CSS for one drawer footer, and that footer can cover a
focused control. Every themed example with buttons also repeats the same rule
to line them up.

### Focus scrolls into view (fix) {#focus-scrolls-into-view}

The focus scope moved focus with `preventScroll`, so that opening an overlay
never scrolls the page. Inside a surface that scrolls, that hid the focused
control: in a themed dialog with 40 fields, `Tab` on the last button went to the
first field, which stayed above the visible part.

**Fixed: `Tab` and `Shift+Tab` that wrap.** The scope now focuses the control at
the other end without `preventScroll`, so the browser shows it the way it does for
every other `Tab`. This holds for every overlay with a focus trap, themed or not.

**Fixed: `initialFocus`.** When an overlay opens with an `initialFocus` target
that its surface has scrolled out of view, the scope scrolls the surface, and any
scrolling element inside it, by the least that shows the target. The page never
scrolls. A target that is already visible scrolls nothing. Without `initialFocus`
an overlay still opens at its start, also when its only control is below a long
text, so that people read the text first.

### Scrolling body and footer {#scrolling-body}

Two attributes on the app's own elements, as direct children of a themed
`GhostDialogContent` or `GhostDrawerContent`:

| Element              | Style                                                                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-part="body"`   | Takes the free height and scrolls. Everything else in the surface keeps its size and stays in view: title, description, footer and any other child. |
| `data-part="footer"` | Lays buttons out in a row at the inline end that wraps, with the theme's small gap. Works with and without a body.                                  |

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

- **Forms.** The footer is outside the form, so its submit button names the form
  with the native `form` attribute. `Enter` in a field still submits, because
  that button belongs to the form. A form around both the fields and the buttons
  does not get this layout, because the attributes only work on direct children.
- **Height.** A dialog, and a drawer at the top or bottom, is as tall as its
  content until it reaches its limit. A side drawer always fills the window, so
  its footer sits at the bottom edge also when the body is short.
- **Short windows.** Below a window height of `30rem` the surface scrolls as a
  whole, as today. That covers a phone on its side and a page zoomed to 400%,
  where a fixed title and footer would leave no room for the body.
- **Long titles.** The body is never lower than `6rem`. When a long description
  leaves less than that, the surface scrolls as a whole. Content that always fits
  needs no body.
- **Focus rings.** The body reaches the surface's edges and has the surface's
  own inline padding, so it does not cut off focus rings.
- **Scope.** Only surfaces with `data-themed`. A headless surface inside a theme
  host keeps the app's own layout. `GhostAlertDialog` has parts with the same
  names and keeps [its own layout](/specs/alert-dialog).
- The rules have zero specificity in `@layer ghostvue-theme`, so any app rule
  wins. A surface without the two attributes does not change.

#### Accessibility {#scrolling-body-accessibility}

The theme changes no roles, names or keys. A focused control
[scrolls into view](#focus-scrolls-into-view) inside the body and the footer never
covers it (WCAG 2.2
[2.4.11 Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)).

The app gives every body a role and an accessible name, because it scrolls on its
own. A `form` with a name has the role `form`, and needs no other. Any other
element gets `role="region"`.

A body that holds only text, such as terms to read, has nothing to focus, so the
keyboard could not scroll it. The app also gives that body `tabindex="0"`. The body
is then a `Tab` stop, and it gets the initial focus when it is the first one;
`initialFocus` can name another element. The guide shows this next to the form.
Axe reports a body without it (`scrollable-region-focusable`).

#### Acceptance cases {#scrolling-body-acceptance-cases}

Browser cases, in a dialog, a side drawer and a bottom drawer
(`tests/e2e/overlay-scrolling-body.spec.ts`; Billing is in
`tests/e2e/docs-showcases.spec.ts`).

| Invariant                                                                                                                                            | Violating example                                                   | Evidence                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| With 40 fields at 390 x 700, title and footer are inside the window at any scroll                                                                    | The surface scrolls and Save starts below the window                | Browser test: positions before and after focusing the last field           |
| A focused field and its ring are fully visible inside the body                                                                                       | The footer covers the field, or the body clips the ring             | Browser test: `Tab` through all fields and compare boxes                   |
| `Tab` on the last control shows the first one, `Shift+Tab` the reverse, and a far `initialFocus` target is visible on open; the page does not scroll | The first field has focus 900px above the visible part              | Browser test in all three engines, with and without a body, in a long page |
| At 320 x 490 with a description of 600 characters the body can still be used                                                                         | The body is 2px high                                                | Browser test at that size                                                  |
| At 320 x 256 every control can be scrolled into view                                                                                                 | The title and footer fill the window and the body has no height     | Browser test at that size                                                  |
| Every body in the guide, examples and showcases has a role and a name                                                                                | A screen reader user lands in an unnamed scrolling area             | Browser test on the examples: `form` or `region` by name                   |
| A text-only body with the documented attributes scrolls with the arrow keys                                                                          | The guide's example has no stop, so only a pointer reaches the text | Browser test on the example, and axe                                       |
| `Enter` in a field and the footer button each submit once                                                                                            | The button is outside the form without `form`, and does nothing     | Browser test on the example                                                |
| Surfaces without the attributes, headless surfaces and `GhostAlertDialog` look the same                                                              | The rule matches any `[data-part='body']` and changes alert dialogs | Existing visual baselines, plus one headless dialog inside a theme host    |

The profile form example, the themed drawer example and the Billing showcase
move to the two attributes and drop their own layout CSS. The two forms that wrap
their buttons move them to the footer. The Billing invoice drawer still puts focus
on Close when it opens, through [`initialFocus`](/specs/drawer#focus-options).

#### Size and compatibility {#scrolling-body-compatibility}

About 0.2 kB of compressed CSS in each of the two recipes, measured on a
prototype, so both size limits go up. Minor Changeset for `@ghostvue/themes`. An
app that already has a direct child with `data-part="body"` or
`data-part="footer"` in a themed dialog or drawer gets the new layout; its own
rules still win.

The scroll fix is a patch for `@ghostvue/vue`, an estimated 0.1 kB in each overlay
with a focus scope, and does not depend on the rest.

### Not added in 0.9.0 {#not-added-0-9-0}

- **Header, body and footer components.** Six new exports for what two
  attributes do. A header needs no style of its own.
- **An imperative `confirm()`.** [GhostAlertDialog](/specs/alert-dialog)
  already confirms once and handles pending and failed work. A function needs an
  app-wide host, and what it opens would not see the caller's theme, messages or
  provided values.
- **Functions that open a dialog or drawer.** The same reason. An app that opens
  one dialog from many places keeps `v-model:open` in shared state.

## Open architectural questions

None.
