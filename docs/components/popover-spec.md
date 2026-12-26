---
schemaVersion: 1.0.0
component: GhostPopover
components:
  - GhostPopover
  - GhostPopoverTrigger
  - GhostPopoverContent
  - GhostPopoverClose
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'Approved and implemented (`GhostPopover` on `master`, GHO-78 complete). zprue743 approved the Tab order amendment on 2026-12-17 after an independent review; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Implemented. zprue743 approved the 0.9.0 review, which adds nothing, on 2026-12-26, as written in PR #1214: https://github.com/zprue743/ghostvue/pull/1214. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-popover.manifest.json
  - packages/vue/manifests/ghost-popover-trigger.manifest.json
  - packages/vue/manifests/ghost-popover-content.manifest.json
  - packages/vue/manifests/ghost-popover-close.manifest.json
  - packages/themes/manifests/ghost-popover.manifest.json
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

# GhostPopover specification

**Status:** Approved and implemented (`GhostPopover` on `master`, GHO-78 complete). The [Tab order amendment](#tab-order-amendment) was approved on 2026-12-17 and is implemented.

> **Amendment** ([approved
> 2026-12-25](https://github.com/zprue743/ghostvue/pull/1092) by @zprue743,
> implemented): the surface [arrives on the snappy
> spring](/specs/presence#rendering-and-customization) from 96% scale.

## Purpose and user problems

`GhostPopover` displays a floating, non-modal disclosure surface anchored to a
trigger control. It composes `@ghostvue/vue`'s overlay primitives
(`useDismissableLayer`, `useFloating`, `GhostPortal`, `useFocusScope`,
`useControllableState`, and `useGhostId`) so applications get reliable
positioning, portaling, Escape/outside-pointer dismissal, and focus entry/return
without reimplementing layer stacking or Floating UI wiring.

## Non-goals

- Modal dialog behavior (`aria-modal="true"`, backdrop, or `Tab` focus
  trapping). Those belong to a future `GhostDialog`.
- Tooltip hover/focus delay timing (`aria-describedby` / `role="tooltip"`).
  Those belong to `GhostTooltip`.
- Menu or listbox keyboard navigation (`aria-haspopup="menu"`, arrow-key roving,
  typeahead). Those belong to `GhostDropdownMenu` and `GhostSelect`.
- Decorative arrow/caret elements or open/close CSS transition hooks beyond
  `data-state` and `data-placement`.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostPopover` (root state and context provider; renderless)
- `GhostPopoverTrigger` (anchor and toggle button)
- `GhostPopoverContent` (positioned, dismissable floating `role="dialog"` surface)
- `GhostPopoverClose` (convenience close button inside content)
- `useGhostPopover` (composable returning reactive open state, controls, and
  trigger/content IDs)
- Types: `GhostPopoverProps`, `GhostPopoverSlotProps`,
  `GhostPopoverTriggerElement`, `GhostPopoverTriggerProps`,
  `GhostPopoverTriggerExposed`, `GhostPopoverContentElement`,
  `GhostPopoverContentProps`, `GhostPopoverContentExposed`,
  `GhostPopoverCloseElement`, `GhostPopoverCloseProps`,
  `GhostPopoverCloseExposed`, `UseGhostPopoverOptions`,
  `UseGhostPopoverReturn`, `GhostPopoverContext`

Themed exports from `@ghostvue/themes`:

- `GhostPopover`, `GhostPopoverTrigger`, `GhostPopoverContent`,
  `GhostPopoverClose` (plus re-exported types and styles via `default.css`)

### Props and configuration

#### `GhostPopover` (root)

| Prop          | Type                   | Default     | Contract                                           |
| ------------- | ---------------------- | ----------- | -------------------------------------------------- |
| `open`        | `boolean \| undefined` | `undefined` | Controlled open state. Omit for uncontrolled mode. |
| `defaultOpen` | `boolean`              | `false`     | Initial open state in uncontrolled mode.           |

#### `GhostPopoverTrigger`

| Prop       | Type                                                 | Default    | Contract                                                                                                                               |
| ---------- | ---------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `as`       | `GhostPopoverTriggerElement` (`Component \| string`) | `'button'` | Element tag or component (for example `GhostButton`).                                                                                  |
| `disabled` | `boolean`                                            | `false`    | Prevents toggling when `true`. Uses native `disabled` on `<button>` / button components and `aria-disabled="true"` on non-button tags. |

Native attributes and listeners fall through to the rendered root element.

#### `GhostPopoverContent`

| Prop        | Type                                                 | Default      | Contract                                                                   |
| ----------- | ---------------------------------------------------- | ------------ | -------------------------------------------------------------------------- |
| `as`        | `GhostPopoverContentElement` (`Component \| string`) | `'div'`      | Element tag or component for the dialog surface.                           |
| `placement` | `Placement`                                          | `'bottom'`   | Preferred placement relative to the trigger.                               |
| `offset`    | `OffsetOptions \| boolean \| undefined`              | `undefined`  | Distance or axis offsets passed to `useFloating`.                          |
| `flip`      | `boolean \| FlipOptions`                             | `true`       | Flip to an opposite side when overflowing.                                 |
| `shift`     | `boolean \| ShiftOptions`                            | `true`       | Shift along the cross axis to stay in view.                                |
| `strategy`  | `Strategy` (`'absolute' \| 'fixed'`)                 | `'absolute'` | CSS positioning strategy passed to `useFloating`.                          |
| `portal`    | `boolean`                                            | `true`       | Renders content through `GhostPortal` when `true`, or inline when `false`. |
| `portalTo`  | `GhostPortalTarget`                                  | `'body'`     | Teleport target passed to `GhostPortal` when `portal` is `true`.           |

Native attributes and listeners fall through to the floating content element.

#### `GhostPopoverClose`

| Prop       | Type                                               | Default    | Contract                         |
| ---------- | -------------------------------------------------- | ---------- | -------------------------------- |
| `as`       | `GhostPopoverCloseElement` (`Component \| string`) | `'button'` | Element tag or component.        |
| `disabled` | `boolean`                                          | `false`    | Disables activation when `true`. |

### v-model contracts

`GhostPopover` owns `open` via `useControllableState`:

- `open` (`modelValue: false` — uses explicit `open` + `update:open` per Vue 3
  `v-model:open` convention).
- When `open` is `undefined` (omitted), internal state starts at `defaultOpen`
  and updates automatically on trigger, Escape, outside pointerdown, or close
  activations while still emitting `update:open`.
- When `open` is `boolean`, `update:open` is emitted and the consumer owns the
  state update.

### Events, callbacks, slots, and exposed methods

- `GhostPopover` emits `update:open` with `[open: boolean]`.
- `GhostPopover` default slot receives `{ open: boolean, close: () => void }`.
- `GhostPopoverTrigger`, `GhostPopoverContent`, and `GhostPopoverClose` expose
  `{ element: HTMLElement | null, focus(options?: FocusOptions): void, blur(): void }`
  matching `GhostButton`. When `:as="GhostButton"` is used, `element` resolves to
  the underlying `<button>` element.

## State model

- Two binary states: `'closed'` and `'open'`.
- `GhostPopoverContent` renders with `v-if` on `useGhostPresence`, not
  `v-show`. Logical close removes it from `useDismissableLayer`'s `layerStack`
  and `useFocusScope` immediately; the node stays mounted with
  `data-state="closed"`, `inert`, `pointer-events: none`, and its
  `useFloating` coordinates only while its CSS exit motion runs, then unmounts
  and stops `autoUpdate` ([presence spec](/specs/presence#state-model)).
- `data-state="open" | "closed"` is set on `GhostPopoverTrigger` and
  `GhostPopoverContent`.
- `data-placement` is written on `GhostPopoverContent` by `useFloating` once the
  resolved placement is computed.
- `GhostPopoverContent` keeps `visibility: hidden` inline until
  `useFloating().isPositioned` becomes `true`, preventing any first-frame flash
  at `(0, 0)`.

### Loading, empty, disabled, read-only, and error states

`GhostPopoverTrigger` and `GhostPopoverClose` support `disabled`. A disabled
trigger ignores click and keyboard activation.

## Consumer data

`GhostPopover` holds no domain collections and never mutates consumer props.

## Accessibility contract

Follows WAI-ARIA APG disclosure / non-modal dialog guidance:

### Semantics and relationships

- `GhostPopoverTrigger` renders `type="button"` (when `as="button"`),
  `id` (from `useGhostId`, overridable by consumer `id`), `aria-haspopup="dialog"`,
  `aria-expanded="true" | "false"`, `aria-controls="<contentId>"`,
  `data-part="trigger"`, and `data-state="open" | "closed"`. A consumer
  `tabindex` is kept on every host, so a widget that manages focus itself can
  take the trigger out of the Tab order.
- `GhostPopoverContent` renders `id` (matching `aria-controls`, overridable by
  consumer `id`), `role="dialog"`, `tabindex="-1"`, `data-part="content"`,
  `data-state="open"`, and `aria-labelledby="<triggerId>"` by default unless the
  consumer provides `aria-label` or `aria-labelledby`. No `aria-modal="true"`.
- `GhostPopoverClose` renders `type="button"` (when `as="button"`),
  `data-part="close"`.

### Keyboard interaction

| Key                 | Where                                                                          | Behavior                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `Enter` / `Space`   | `GhostPopoverTrigger`                                                          | Toggles `open`. Non-button `as` elements also support `Enter` / `Space` with `role="button"` and `tabindex="0"`.                  |
| `Escape`            | Topmost open `GhostPopoverContent`                                             | Closes the topmost popover layer via `useDismissableLayer` and restores focus to the trigger.                                     |
| `Enter` / `Space`   | `GhostPopoverClose`                                                            | Closes the popover and restores focus to the trigger.                                                                             |
| `Tab`               | `GhostPopoverTrigger` while open                                               | Moves focus to the first stop in the content. Content with no stops is skipped (see [Tab order amendment](#tab-order-amendment)). |
| `Tab`               | Last stop in `GhostPopoverContent`, or the content itself when it has no stops | Moves focus to the stop after the trigger. The popover stays open.                                                                |
| `Shift+Tab`         | First stop in `GhostPopoverContent`, or the content itself                     | Moves focus to the trigger. The popover stays open.                                                                               |
| `Shift+Tab`         | The stop after the trigger, while open                                         | Moves focus to the last stop in the content, or to the trigger when the content has no stops.                                     |
| `Tab` / `Shift+Tab` | Any other stop inside `GhostPopoverContent`                                    | Moves between the content's stops. Focus is never trapped.                                                                        |

### Focus behavior

- Reuses `useFocusScope` with `{ trapped: false, autoFocus: true, restoreFocus }`
  (no second focus implementation).
- Focus activation waits until the content is both teleported (if `portal` is
  enabled) and positioned (`isPositioned === true`, i.e., `visibility: hidden`
  removed) so `getTabbableElements()` and `.focus()` succeed reliably.
- On open, focus moves to `[data-autofocus]` if present and focusable, else the
  first tabbable descendant inside `GhostPopoverContent`, else
  `GhostPopoverContent` itself (`tabindex="-1"`).
- On close via Escape, `GhostPopoverClose`, trigger toggle, or outside click on a
  non-focusable target, focus restores to the trigger (the active element at
  open). Outside clicks targeting another focusable element allow focus to move
  to that target without yanking it back.

## Rendering and customization

- `GhostPopoverTrigger` (`data-part="trigger"`, `data-state`),
  `GhostPopoverContent` (`ghost-popover-content`, `data-part="content"`,
  `data-state`, `data-placement`), `GhostPopoverClose` (`data-part="close"`).
- Styled `@ghostvue/themes` CSS adds minimal dialog surface tokens under
  `@layer ghostvue-theme` using `--ghost-elevation-3-*`, `--ghost-radius-lg`,
  `--ghost-border-hairline-width`, `--ghost-surface-fg`, `--ghost-space-inset-md`,
  focus ring tokens, and `@media (forced-colors: active)`. No new tokens added.

## Environment behavior

### SSR and hydration

- `useGhostId` provides deterministic SSR-safe IDs.
- Closed popovers render only the trigger (`v-if="false"` for content).
- `defaultOpen: true` SSR renders the dialog inline via `GhostPortal` without
  accessing `window` or `document`; `useFloating`, `useDismissableLayer`, and
  `useFocusScope` only attach browser behavior inside `onMounted`.

### Mobile and touch

- `useDismissableLayer` listens to capture-phase `pointerdown`, supporting mouse,
  touch, and pen input consistently. `GhostPopoverContent` shifts within
  viewport edges by default (`shift: true`, `flip: true`).

## Performance

- `useFloating` (`autoUpdate`) and `useDismissableLayer` document listeners are
  active only while `GhostPopoverContent` is open and mounted. Closed popovers
  register zero global listeners and zero observers.

## Composition

- `useGhostPopover` + `useControllableState` + `useGhostId` for state and IDs.
- `GhostPortal` for teleportation.
- `useFloating` for anchor positioning, collision handling, `data-placement`,
  and `isPositioned`.
- `useDismissableLayer` for stacked Escape and outside-pointer dismissal with
  trigger `ignore`.
- `useFocusScope` (`trapped: false`) for focus entry and restoration.

## Test plan

- **Unit tests (`packages/vue/src/GhostPopover.test.ts`, `use-floating.test.ts`):**
  controlled/uncontrolled `open`, `aria-*` and `data-*` attrs, `aria-labelledby`
  fallback vs override, `isPositioned` & `visibility: hidden` first-paint guard,
  `portal` vs `portal=false`, `as` prop (including `GhostButton`), `GhostPopoverClose`,
  focus entry (first tabbable + container fallback) and return on close, Escape,
  outside `pointerdown`, trigger toggle without close-then-reopen, `v-if`
  unmount removing the layer from `layerStack`, nested popovers closing one at a time.
- **SSR test (`packages/vue/src/overlay-ssr.test.ts`):** Node environment with no
  `window`/`document`, closed and `defaultOpen: true` SSR rendering.
- **Theme CSS integration test (`tests/integration/ghost-popover-theme-css.test.ts`):**
  zero hard-coded colors/px/time literals in `ghost-popover.css`.
- **Browser & Axe E2E tests (`tests/e2e/popover.spec.ts`, `tests/e2e/docs-examples.spec.ts`):**
  click and keyboard open/close, Escape focus return, outside click dismissal,
  viewport-edge flip, nested popover one-layer-at-a-time dismissal, popover inside
  an offset `position: relative` parent landing at the expected offset from its
  anchor, production docs page demo verification, and `@axe-core/playwright` zero
  violations. Nested popover dismissal and a portaled popover's Tab order inside
  a modal trap are tagged `@cross-browser` and also run in Firefox and WebKit.
- **Tab order (`tests/e2e/ghost-popover-tab-order.spec.ts`,
  `tests/e2e/dialog.spec.ts`, `packages/vue/src/get-trigger-tab-neighbor.test.ts`):**
  the [Tab order amendment](#tab-order-amendment) tests on the test-only
  `/overlay-tab-order.html` playground fixture, all tagged `@cross-browser`.

## Documentation plan

- `docs/components/popover.md` led by the themed sharing-settings showcase
  (`examples/popover/share-settings.vue`), with headless and themed executable
  examples (`examples/popover/basic.vue`, `examples/popover/themed.vue`), API tables, and
  non-modal dialog accessibility guidance.
- Sidebar entry in `apps/docs/.vitepress/docs-nav.ts` and roadmap status update
  in `docs/roadmap.md`.
- Machine-readable manifests generated via `pnpm manifests:write`.

## Compatibility and release impact

- Additive minor change (`minor` Changeset) for `@ghostvue/vue` and
  `@ghostvue/themes`.
- Additive `isPositioned` property on `UseFloatingReturn` (non-breaking).

## GHO-78 acceptance traceability

Audit (GHO-78): implementation on `master` satisfies the issue scope. Gaps closed
in [#61](https://github.com/zprue743/ghostvue/pull/61) and follow-up PRs; this
issue confirms coverage via the tests below rather than new public API.

| Criterion                        | Implementation                                               | Proof                                                                                |
| -------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Controlled / uncontrolled `open` | `useControllableState` in `useGhostPopover` / `GhostPopover` | `GhostPopover.test.ts` — uncontrolled and controlled cases                           |
| Trigger toggle                   | `GhostPopoverTrigger` click / `Enter` / `Space`              | `GhostPopover.test.ts`, `tests/e2e/popover.spec.ts`                                  |
| Disabled trigger                 | Native `disabled` on `<button>`; no open on click / `Enter`  | `GhostPopover.test.ts` — `disabled` prop                                             |
| Outside interaction              | `useDismissableLayer` + trigger `ignore`                     | `GhostPopover.test.ts` — outside `pointerdown`                                       |
| `Escape` dismissal               | `useDismissableLayer` stack                                  | `GhostPopover.test.ts`, `tests/e2e/popover.spec.ts`                                  |
| Focus entry / restoration        | `useFocusScope` (`trapped: false`)                           | `GhostPopover.test.ts` — open/close and outside-focusable clicks                     |
| Positioning / collision          | `useFloating` (`flip`, `shift`, `data-placement`)            | `GhostPopover.test.ts` — `isPositioned`; `tests/e2e/popover.spec.ts` — viewport flip |
| Portal                           | `GhostPortal` default `body`                                 | `GhostPopover.test.ts` — `portal` / `portal=false`                                   |
| Nesting                          | `dismissable-layer-stack`                                    | `GhostPopover.test.ts` — nested `Escape`; `tests/e2e/popover.spec.ts`                |
| SSR                              | `useGhostId`, mount guards in composables                    | `overlay-ssr.test.ts`                                                                |
| Not Menu / Tooltip / Dialog      | `aria-haspopup="dialog"`, `role="dialog"`, no `aria-modal`   | `GhostPopover.test.ts` — APG attributes; semantics guard test                        |

## Tab order amendment {#tab-order-amendment}

**Status:** Approved on 2026-12-17 by @zprue743 after an independent review;
recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).
Implemented: its rows are in [Keyboard interaction](#keyboard-interaction).

**Problem.** `GhostPopoverContent` is portaled to `<body>` by default. `Tab`
past its last stop leaves the page and `Shift+Tab` from its first stop goes to
the last tabbable on the page, while the popover stays open. An inline popover
(`portal=false`) already keeps the content after its trigger in the Tab order,
and the usage page and showcase test rely on that. `portal` is a rendering
option and should not change keyboard behavior.

**Keyboard rows.** These replace the `Tab` / `Shift+Tab` row of
[Keyboard interaction](#keyboard-interaction):

| Key                 | Where                                                                          | Behavior                                                                                      |
| ------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `Tab`               | Last stop in `GhostPopoverContent`, or the content itself when it has no stops | Moves focus to the stop after the trigger. The popover stays open.                            |
| `Shift+Tab`         | First stop in `GhostPopoverContent`, or the content itself                     | Moves focus to the trigger. The popover stays open.                                           |
| `Tab`               | `GhostPopoverTrigger` while open                                               | Moves focus to the first stop in the content. Content with no stops is skipped (see below).   |
| `Shift+Tab`         | The stop after the trigger, while open                                         | Moves focus to the last stop in the content, or to the trigger when the content has no stops. |
| `Tab` / `Shift+Tab` | Any other stop inside `GhostPopoverContent`                                    | Moves between the content's stops. Focus is never trapped.                                    |

`Tab` is measured from the trigger: the content takes the place immediately
after its trigger in the Tab order, whether it is portaled or inline. `portal`
changes where the content renders, not where `Tab` goes. A trigger that is not a
Tab stop itself, for example with `tabindex="-1"`, keeps its place: `Tab` from
the last stop goes to the stop after the trigger's position. With `portal=false`
this is the browser's own order and the component handles no key. With a
portaled surface the component moves focus itself on the four edges above.

The content element itself is not a tab stop (`tabindex="-1"`). It holds focus
only when it was focused on open because it has no stops; from there `Tab`
and `Shift+Tab` follow the first two rows. Content with no stops is therefore
skipped by `Tab` from the trigger, which then reaches the stop after the
trigger, and by `Shift+Tab` from that stop, which reaches the trigger. This
matches the browser's own order for an inline popover, so portaled and inline
content behave the same.

Leaving the content with `Tab` does not close the popover. It is a non-modal
dialog, so the page stays usable while it is open. This differs on purpose
from `GhostDropdownMenu` and `GhostSelect`, whose menu and listbox patterns
close on `Tab`. `Escape` still closes the topmost popover from anywhere in the
document and returns focus to its trigger. An open popover can cover the
control that receives focus next; that is the author's layout to manage, as it
already is for an inline popover.

The handling is skipped when a consumer listener has called
`preventDefault()` on the `keydown`, during IME composition, and when Alt,
Ctrl, or Meta is held. When no stop follows the trigger, `Tab` keeps the
browser's default. Inside a trapped scope such as a modal `GhostDialog`, the
trap's own edge rule applies as it does for an inline popover. Stops inside an
`<iframe>` or a nested shadow root in the content are not detected.

**Focus behavior.** When focus leaves the content with `Tab` or `Shift+Tab`,
the popover stays open and no focus is restored. A later close by `Escape`
returns focus to the trigger; a later close by an outside press follows
[Focus behavior](#focus-behavior). `Tab` order across the portal boundary uses
an internal trigger-neighbor helper shared with the menus and `GhostSelect`;
the neighbor is focused without `preventScroll`, so an off-screen stop is
revealed.

**Performance.** The portaled `Tab` listener lives only while
`GhostPopoverContent` is open and mounted, with the `useDismissableLayer`
document listeners.

**Compatibility.** No prop, event, slot, exposed member, export, type, or
styling hook changes. It is a focus-movement change for the default
`portal: true`, shipped as a `@ghostvue/vue` patch Changeset. The root manifest
gains `Tab` and `Shift+Tab` keys, each mapped to a browser test.

**Tests.** Browser tests (`@cross-browser`) on a fixture with a stop before the
trigger, the trigger, a stop after it, and portaled content with two stops:
both edges in both directions with `aria-expanded="true"` kept; `Escape` from
the outside stop; `portal=false` parity; content with no stops; `defaultOpen`;
an off-screen next stop revealed; nested popovers; a popover inside a modal
`GhostDialog`; a consumer `preventDefault()` opt-out; a named radio group as
the last stop; axe with focus outside the open popover. A unit test covers the
shared neighbor helper.

## Review for 0.9.0 {#review-0-9-0}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for 0.9.0**, as written in
> [PR #1214](https://github.com/zprue743/ghostvue/pull/1214). The review adds nothing to `GhostPopover`.

- **`disabled` on the root** is not added. A popover opens only from its
  trigger's own press, so `disabled` on `GhostPopoverTrigger` already covers it.
  A working button that does nothing would confuse people. Tooltips and hover
  cards differ, because their trigger has another job; they get
  [their own prop](/specs/tooltip#root-disabled).
- **Arrows** are not added, for the
  [reasons in the tooltip specification](/specs/tooltip#not-added-0-9-0).

## Open architectural questions

None.
