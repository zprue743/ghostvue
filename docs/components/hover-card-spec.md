---
schemaVersion: 1.0.0
component: GhostHoverCard
components:
  - GhostHoverCard
  - GhostHoverCardTrigger
  - GhostHoverCardContent
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'Approved for minimal `GhostHoverCard` (GHO-100). Visual baselines use `pnpm test:visual:docker`. zprue743 approved the Tab order amendment on 2026-12-17 after an independent review; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Implemented. zprue743 approved the shared card amendment on 2026-12-24 after an independent review; recorded in PR #983: https://github.com/zprue743/ghostvue/pull/983. Implemented. The link tap amendment was approved on 2026-12-24 under the delegation of 0.8.0 pull request decisions by zprue743, after a separate review; recorded in PR #1033: https://github.com/zprue743/ghostvue/pull/1033. Implemented. The closing focus amendment was approved on 2026-12-25 under the delegation of 0.8.0 pull request decisions by zprue743; recorded in PR #1047: https://github.com/zprue743/ghostvue/pull/1047. Implemented. zprue743 approved the 0.9.0 additions on 2026-12-26, as written in PR #1214: https://github.com/zprue743/ghostvue/pull/1214. Design approval only. zprue743 approved the long cards amendment on 2026-12-27, as written in PR #1321: https://github.com/zprue743/ghostvue/pull/1321. Implemented in PR #1326: https://github.com/zprue743/ghostvue/pull/1326.'
manifests:
  - packages/vue/manifests/ghost-hover-card.manifest.json
  - packages/vue/manifests/ghost-hover-card-trigger.manifest.json
  - packages/vue/manifests/ghost-hover-card-content.manifest.json
  - packages/themes/manifests/ghost-hover-card.manifest.json
  - packages/themes/manifests/ghost-hover-card-content.manifest.json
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

# GhostHoverCard specification

**Status:** Approved for minimal `GhostHoverCard` (GHO-100). Visual baselines use `pnpm test:visual:docker`. The [Tab order amendment](#tab-order-amendment) was approved on 2026-12-17 and is implemented.

> **Amendment (approved 2026-12-24, implemented):** several triggers
> may share one card, which moves to the active one. See the
> [Shared card amendment](#shared-card-amendment).

> **Amendment (approved 2026-12-24, implemented):** a tap on a link trigger does not open its
> card. See the [Link tap amendment](#link-tap-amendment).

> **Approved on 2026-12-26 for 0.9.0, implemented:** a root `disabled` that turns off only
> the card. See [Additions for 0.9.0](#additions-0-9-0).

> **Amendment (approved 2026-12-27, implemented):** a card taller than its room
> can be scrolled, also with the keyboard. See the
> [Long cards amendment](#long-cards-amendment).

## Purpose and user problems

`GhostHoverCard` shows a rich preview panel on pointer hover or keyboard focus of a
trigger, with open and close delays so users can move the pointer onto interactive
content without the panel vanishing. It composes `@ghostvue/vue` overlay primitives
(`useFloating`, `useDismissableLayer`, `GhostPortal`, `useControllableState`, and
`useGhostId`) so applications get reliable positioning, portaling, delay timing,
Escape/outside dismissal, and non-modal dialog semantics without reimplementing
Floating UI or WCAG 1.4.13 hover/focus behavior.

Typical uses include profile previews, link cards, and contextual summaries with
links or secondary actions.

## Non-goals

- Click-to-toggle disclosure on the trigger (`GhostPopover`).
- Modal dialog behavior (`aria-modal`, scroll lock, focus trapping, or inert
  background). Those belong to `GhostDialog`.
- Brief supplemental `role="tooltip"` hints without interactive descendants.
  Those belong to `GhostTooltip`.
- Menu or listbox keyboard navigation inside the card beyond normal tab order.
- Decorative arrow/caret elements or open/close CSS transition hooks beyond
  `data-state` and `data-placement`.
- Shared skip-delay coordination across adjacent cards (`GhostTooltipProvider` is
  tooltip-specific).

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostHoverCard` (root state, delays, and context provider; renderless)
- `GhostHoverCardTrigger` (hover/focus anchor)
- `GhostHoverCardContent` (positioned floating non-modal `role="dialog"` surface)
- `useGhostHoverCard` (composable returning reactive open state, controls, and
  trigger/content IDs)
- Types: `GhostHoverCardProps`, `GhostHoverCardSlotProps`,
  `GhostHoverCardTriggerElement`, `GhostHoverCardTriggerProps`,
  `GhostHoverCardTriggerExposed`, `GhostHoverCardContentElement`,
  `GhostHoverCardContentProps`, `GhostHoverCardContentExposed`,
  `UseGhostHoverCardOptions`, `UseGhostHoverCardReturn`, `GhostHoverCardContext`

Themed exports from `@ghostvue/themes`:

- `GhostHoverCard`, `GhostHoverCardTrigger`, `GhostHoverCardContent` (plus
  re-exported types and styles via `default.css`)

### Props and configuration

#### `GhostHoverCard` (root)

| Prop            | Type                   | Default     | Contract                                                                  |
| --------------- | ---------------------- | ----------- | ------------------------------------------------------------------------- |
| `open`          | `boolean \| undefined` | `undefined` | Controlled open state. Omit for uncontrolled mode.                        |
| `defaultOpen`   | `boolean`              | `false`     | Initial open state in uncontrolled mode (discouraged; for tests/SSR).     |
| `openDelay`     | `number`               | `700`       | Milliseconds before showing after hover or focus begins.                  |
| `closeDelay`    | `number`               | `300`       | Milliseconds before hiding after hover/focus leaves the trigger and card. |
| `closeOnEscape` | `boolean`              | `true`      | When `true`, `Escape` dismisses via `useDismissableLayer`.                |

#### `GhostHoverCardTrigger`

| Prop       | Type                                                   | Default    | Contract                                                                                                                                                                                   |
| ---------- | ------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `as`       | `GhostHoverCardTriggerElement` (`Component \| string`) | `'button'` | Element tag or component (for example `GhostButton`).                                                                                                                                      |
| `disabled` | `boolean`                                              | `false`    | Prevents show scheduling when `true`. Uses native `disabled` on `<button>` / button components and `aria-disabled="true"` otherwise. A [native link trigger](#link-triggers) gets neither. |

Native attributes and listeners fall through to the rendered root element.

#### `GhostHoverCardContent`

| Prop        | Type                                                   | Default      | Contract                                                                   |
| ----------- | ------------------------------------------------------ | ------------ | -------------------------------------------------------------------------- |
| `as`        | `GhostHoverCardContentElement` (`Component \| string`) | `'div'`      | Element tag or component for the card surface.                             |
| `placement` | `Placement`                                            | `'bottom'`   | Preferred placement relative to the trigger.                               |
| `offset`    | `OffsetOptions \| boolean \| undefined`                | `undefined`  | Distance or axis offsets passed to `useFloating`.                          |
| `flip`      | `boolean \| FlipOptions`                               | `true`       | Flip to an opposite side when overflowing.                                 |
| `shift`     | `boolean \| ShiftOptions`                              | `true`       | Shift along the cross axis to stay in view.                                |
| `strategy`  | `Strategy` (`'absolute' \| 'fixed'`)                   | `'absolute'` | CSS positioning strategy passed to `useFloating`.                          |
| `portal`    | `boolean`                                              | `true`       | Renders content through `GhostPortal` when `true`, or inline when `false`. |
| `portalTo`  | `GhostPortalTarget`                                    | `'body'`     | Teleport target passed to `GhostPortal` when `portal` is `true`.           |

The themed `GhostHoverCardContent` defaults to `offset` `6` and `placement="bottom"`.
The defaults here are the headless ones. See [Popup
position](../standards/public-api.md#convention-popup-position).

Native attributes and listeners fall through to the floating content element.

### v-model contracts

`GhostHoverCard` owns `open` via `useControllableState`:

- `open` (`modelValue: false` — uses explicit `open` + `update:open` per Vue 3
  `v-model:open` convention).
- When `open` is `undefined` (omitted), internal state starts at `defaultOpen`
  and updates on hover/focus timers, pointer/focus leave, Escape, or outside
  pointerdown while still emitting `update:open`.
- When `open` is `boolean`, `update:open` is emitted and the consumer owns the
  state update.

### Events, callbacks, slots, and exposed methods

- `GhostHoverCard` emits `update:open` with `[open: boolean]`.
- `GhostHoverCard` default slot receives `{ open: boolean, close: () => void }`.
- `GhostHoverCardTrigger` and `GhostHoverCardContent` expose
  `{ element: HTMLElement | null, focus(options?: FocusOptions): void, blur(): void }`
  matching `GhostButton`. When `:as="GhostButton"` is used, `element` resolves to
  the underlying `<button>` element.

## State model

- Two binary states: `'closed'` and `'open'`.
- `GhostHoverCardContent` renders with `v-if` on `useGhostPresence`, not
  `v-show`. Logical close leaves `useDismissableLayer`'s layer stack at once;
  the card stays mounted with `data-state="closed"`, `inert`, and
  `pointer-events: none` (overriding its `auto` default) only while its CSS exit
  motion runs, then unmounts and stops `autoUpdate`
  ([presence spec](/specs/presence#state-model)).
- `data-state="open" | "closed"` is set on `GhostHoverCardTrigger` and
  `GhostHoverCardContent`.
- `data-placement` is written on `GhostHoverCardContent` by `useFloating` once the
  resolved placement is computed.
- `GhostHoverCardContent` keeps `visibility: hidden` inline until
  `useFloating().isPositioned` becomes `true`, preventing any first-frame flash
  at `(0, 0)`.

### Loading, empty, disabled, read-only, and error states

`GhostHoverCardTrigger` supports `disabled`. A disabled trigger does not schedule
show on hover or focus. `disabled` is about the card, not the trigger's own
action: a [native link trigger](#link-triggers) still navigates.

## Consumer data

`GhostHoverCard` holds no domain collections and never mutates consumer props.

## Accessibility contract

Follows WAI-ARIA APG non-modal dialog / disclosure-on-hover guidance and WCAG
1.4.13 (Content on Hover or Focus):

### Semantics and relationships

- `GhostHoverCardTrigger` renders `type="button"` (when `as="button"`),
  `id` (from `useGhostId`, overridable by consumer `id`), `aria-haspopup="dialog"`,
  `aria-expanded="true" | "false"`, `aria-controls="<contentId>"`,
  `data-part="trigger"`, and `data-state="open" | "closed"`. No
  `aria-describedby` (content may be rich and interactive).
- `GhostHoverCardContent` renders `id` (matching `aria-controls`, overridable by
  consumer `id`), `role="dialog"`, `tabindex="-1"`, `data-part="content"`,
  `data-state="open"`, and `aria-labelledby="<triggerId>"` by default unless the
  consumer provides `aria-label` or `aria-labelledby`. No `aria-modal="true"`.
  Interactive descendants are allowed.

#### Link triggers {#link-triggers}

`GhostHoverCardTrigger` has no activation behavior of its own, so a trigger
rendered as a native link (`as="a"` with an `href`) stays a link:

- No `role` and no `tabindex` are added. The element keeps its implicit `link`
  role and its own Tab stop, and `Enter` follows it.
- `disabled` stops the card only. The link still navigates, so it gets no
  `aria-disabled`, which would announce a working link as unavailable. To
  remove the link itself, leave out `href`.
- A consumer `role` or `tabindex` still wins.

`as="a"` without an `href`, and every other non-button tag, gets
`role="button"` and `tabindex="0"`; when `disabled`, it gets
`aria-disabled="true"` and no added `tabindex`.
Component hosts such as `:as="GhostLink"` own their semantics and get no
`role`.

### Keyboard interaction

| Key         | Where                                                            | Behavior                                                                                      |
| ----------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `Escape`    | Document while open                                              | Closes when `closeOnEscape` is `true`; focus inside the card returns to the trigger.          |
| `Tab`       | `GhostHoverCardTrigger` while the card is open and has a stop    | Moves focus to the first stop in the card. The card stays open.                               |
| `Tab`       | Last stop in `GhostHoverCardContent`                             | Moves focus to the stop after the trigger. The card closes after `closeDelay`.                |
| `Shift+Tab` | First stop in `GhostHoverCardContent`                            | Moves focus to the trigger. The card stays open.                                              |
| `Tab`       | Trigger while the card is closed, still opening, or has no stops | Browser default. A card with no stops closes after `closeDelay` once the trigger loses focus. |

A card that scrolls is a stop itself, before its controls (see
[Long cards amendment](#long-cards-amendment)).

Opening on hover does **not** move focus. Opening on focus follows delay timing
without auto-moving focus into the card.

### Focus behavior

- Pointer hover open does not move focus.
- The card remains open while the trigger has pointer hover or focus, while the
  pointer is over the card, or while focus is inside the card.
- Closing via `Escape`, outside pointerdown, leaving all hover/focus targets, or
  the `closeDelay` timing elapses after all leave.
- A card that closes while focus is inside it returns focus to its trigger and
  stays closed, except after an outside press. See the
  [Closing focus amendment](#closing-focus-amendment).

### Assistive technology expectations

- The trigger exposes expanded/collapsed state and names the associated dialog
  surface via `aria-controls` / `aria-labelledby`.

## Rendering and customization

- `GhostHoverCardTrigger` (`data-part="trigger"`, `data-state`),
  `GhostHoverCardContent` (`ghost-hover-card-content`, `data-part="content"`,
  `data-state`, `data-placement`, `data-hoverable`).
- Themed `@ghostvue/themes` CSS adds an elevation-3 surface (between tooltip and
  popover density) using `--ghost-*` semantic tokens. Content uses
  `pointer-events: auto` so links and buttons inside the card receive pointer
  input.

## Environment behavior

### SSR and hydration

- `useGhostId` provides deterministic SSR-safe IDs.
- Closed cards render only the trigger (`v-if="false"` for content).
- `defaultOpen: true` SSR renders the card inline via `GhostPortal` without
  accessing `window` or `document`; `useFloating` and dismiss listeners attach
  only after mount.
- Hydration covered by `expectSsrHydration` integration test.

### Mobile and touch

- Pointer show/hide uses `pointerenter` / `pointerleave` (with grace delay).
- There is no tap behavior. On 2026-12-23 @zprue743 decided against an opt-in
  where a first tap opens the card: click-to-toggle stays with `GhostPopover`
  ([non-goals](#non-goals)). The guide documents the pattern instead: keep
  essential content on the page and offer the rest in a popover, as in
  `examples/hover-card/touch.vue`.
- A tap on a link follows the link and never opens the card
  ([Link tap amendment](#link-tap-amendment)). On any other trigger the tap's
  pointer enters and leaves at once, which cancels the pending open, so only
  focus can open the card. Results with the default `openDelay`
  (`tests/e2e/ghost-hover-card-touch.spec.ts`, Playwright with touch input):

  | Trigger                                | Chromium, Firefox and WebKit                                     |
  | -------------------------------------- | ---------------------------------------------------------------- |
  | `button`                               | The tap focuses it and the card opens after `openDelay`.         |
  | `a`, the link loads another page       | The tap follows the link and the page unloads. No card is shown. |
  | `a`, the link keeps the trigger around | The tap focuses the link. No card is shown.                      |

  Playwright's WebKit is not Safari on iOS, which was not tested and may not
  focus a tapped button. The card then stays closed, so a button trigger is not
  a substitute for the pattern above.

- `useFloating` (`shift: true`, `flip: true`) keeps cards in view.

## Performance

- `useFloating` (`autoUpdate`) is active only while `GhostHoverCardContent` is open
  and mounted.
- Open/close timers clear on unmount; no global listeners remain when closed.

## Composition

- `useGhostHoverCard` + `useControllableState` + `useGhostId` for state and IDs.
- `GhostPortal` for teleportation.
- `useFloating` for anchor positioning, collision handling, `data-placement`,
  and `isPositioned`.
- `useDismissableLayer` on content for Escape and outside-pointer dismissal
  (trigger ignored).
- Root owns delay timers, pointer/focus/content hover and content focus tracking,
  and timer cleanup on unmount.

## Test plan

- **Unit tests (`packages/vue/src/GhostHoverCard.test.ts`):** controlled/uncontrolled
  `open`, delay timers (Vitest fake timers), `aria-haspopup` / `aria-expanded` /
  `aria-controls`, `role="dialog"`, interactive content hover, `data-*` attrs,
  `isPositioned` visibility guard, `portal` vs `portal=false`, disabled trigger,
  `Escape` dismissal, outside-pointer dismissal, timer/listener cleanup on
  unmount, parent ignoring `update:open`, `as` prop including `GhostButton`,
  `v-if` unmount stopping `autoUpdate`.
- **SSR test (`packages/vue/src/overlay-ssr.test.ts`):** closed and
  `defaultOpen: true` SSR rendering in Node without `window`/`document`.
- **SSR hydration test (`tests/integration/ghost-hover-card-ssr.test.ts`):**
  `expectSsrHydration` for closed and `defaultOpen` fixtures.
- **Theme CSS integration test:** zero hard-coded colors/px/time literals in
  `ghost-hover-card.css`.
- **Browser & Axe E2E tests (`tests/e2e/ghost-hover-card.spec.ts`,
  `tests/e2e/docs-examples.spec.ts`):** hover/focus show with delay, grace delay
  on leave, pointer onto interactive content, `Escape` dismissal, disabled
  trigger, and zero Axe violations.
- **Link triggers (`tests/e2e/hover-triggers.spec.ts`):** a link trigger is
  found by the link role, opens on focus, navigates on `Enter`, still navigates
  when `disabled`, and passes Axe open and closed.
- **Touch (`tests/e2e/ghost-hover-card-touch.spec.ts`):** taps on button and
  link triggers in all three engines, and the popover in the touch example. The
  [Link tap amendment](#link-tap-amendment) lists the link cases.
- **Tab order (`tests/e2e/ghost-hover-card-tab-order.spec.ts`,
  `tests/e2e/ghost-hover-card.spec.ts`):** the
  [Tab order amendment](#tab-order-amendment) tests on the test-only
  `/overlay-tab-order.html` playground fixture, all tagged `@cross-browser`.

## Documentation plan

- `docs/components/hover-card.md` with headless and themed executable examples
  (`examples/hover-card/basic.vue`, `examples/hover-card/themed.vue`,
  `examples/hover-card/touch.vue`), API
  tables, and hover/focus accessibility guidance.
- Playground `HoverCardReference.vue` section with unique copy for strict
  locators.
- Sidebar entry in `apps/docs/.vitepress/docs-nav.ts` and roadmap status update
  in `docs/roadmap.md`.
- Machine-readable manifests generated via `pnpm manifests:write`.

## Compatibility and release impact

- Additive minor change (`minor` Changeset) for `@ghostvue/vue` and
  `@ghostvue/themes`.

## Tab order amendment {#tab-order-amendment}

**Status:** Approved on 2026-12-17 by @zprue743 after an independent review;
recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).
Implemented: its rows are in [Keyboard interaction](#keyboard-interaction).

**Problem.** A hover card does not move focus on open, so `Tab` from the
trigger is the only keyboard route into it. With the default portal that `Tab`
goes to the next page control instead, the trigger loses focus, and the card
closes. Links and buttons inside a default hover card are unreachable from the
keyboard, although interactive descendants are allowed.

**Keyboard rows.** These replace [Keyboard interaction](#keyboard-interaction):

| Key         | Where                                                            | Behavior                                                                                      |
| ----------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `Escape`    | Document while open                                              | Closes when `closeOnEscape` is `true`; focus stays where it is.                               |
| `Tab`       | `GhostHoverCardTrigger` while the card is open and has a stop    | Moves focus to the first stop in the card. The card stays open.                               |
| `Tab`       | Last stop in `GhostHoverCardContent`                             | Moves focus to the stop after the trigger. The card closes after `closeDelay`.                |
| `Shift+Tab` | First stop in `GhostHoverCardContent`                            | Moves focus to the trigger. The card stays open.                                              |
| `Tab`       | Trigger while the card is closed, still opening, or has no stops | Browser default. A card with no stops closes after `closeDelay` once the trigger loses focus. |

`Tab` is measured from the trigger: the card takes the place immediately after
its trigger in the Tab order, whether it is portaled or inline, so its links
and buttons are reachable from the keyboard with the default portal. With
`portal=false` this is the browser's own order. The handling is skipped when a
consumer listener has called `preventDefault()` on the `keydown`, during IME
composition, and when Alt, Ctrl, or Meta is held. A user who presses `Tab`
before `openDelay` has elapsed moves on without entering the card.

**Focus behavior.** `Tab` and `Shift+Tab` never close the card directly. It
closes `closeDelay` after focus and pointer have both left the trigger and the
card, as today. The same internal trigger-neighbor helper as
`GhostPopover` is used.

**Compatibility.** No public API change. A focus-movement change for the
default `portal: true`, shipped in the same `@ghostvue/vue` patch Changeset as
the popover. The root manifest gains `Tab` and `Shift+Tab` keys, each mapped to
a browser test.

**Tests.** Browser tests (`@cross-browser`): `Tab` from the focused trigger
enters the card (replacing the `link.focus()` shortcut in the existing test);
`Tab` from the last stop reaches the stop after the trigger and the card closes
after `closeDelay`; `Shift+Tab` from the first stop returns to the trigger with
the card open; a card with no stops; `Tab` before `openDelay`; `portal=false`
parity.

## Shared card amendment {#shared-card-amendment}

> [!NOTE]
> Approved 2026-12-24 and implemented.

**Problem.** A dense grid shows one card at a time but needs a root, a trigger
and a content part for every cell. An app with a strip of 286 linked cells
mounts 286 roots, and passing between neighbors closes one card and opens
another. `GhostTooltip` has the same limit for hand-built chart columns; the
[shared tooltip amendment](/specs/tooltip#shared-tooltip-amendment) applies
this contract there and lists what differs.

**Decision.** Several triggers may register with one root. The single card
belongs to the **active trigger**: it is anchored to it, named by it, placed
after it in the Tab order, and given its value. Considered and not chosen: an
`anchor` prop on the content, which leaves hover, focus, delays and ARIA to
every app, and guidance only, which leaves the roots in place.

### API {#shared-card-api}

| Part                    | Addition                        | Contract                                                                                                                                    |
| ----------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostHoverCardTrigger` | `triggerValue?: string` prop    | Makes the trigger a **shared trigger** and says what the card is about when it is active. Not rendered to the DOM.                          |
| `GhostHoverCardContent` | default slot prop `value`       | `string \| undefined`. The active trigger's `triggerValue`. Keeps its last value while the exit motion runs.                                |
| `GhostHoverCard`        | default slot prop `activeValue` | `string \| undefined`. The same value while the card is open, `undefined` while it is closed. For marking the active cell outside the card. |

- The prop is not called `value` because triggers forward that attribute to
  their host today: a submit button posts it, and
  `:as="GhostToggleGroupItem"` requires it. A host `value` still falls through.
- `triggerValue` is a `string`, like the values of `GhostTabs` and
  `GhostAccordion`: an id the app looks its record up by. It types the slot
  without a cast and stays the same when the app replaces its data. Two triggers
  may share one, for example a cell and its legend entry; the root tells
  triggers apart by element.
- Whether a trigger is shared is read once, at setup, from whether
  `triggerValue` is defined. It may change to another string later, and the
  open card's slot follows it.
- The slot's `value` can outlive its record: when the app removes the active
  record, the card closes but renders until its exit motion ends. Card content
  handles a missing record.
- A consumer `tabindex` wins on every host. Today both triggers drop it on a
  native button and on component hosts, which rules out a roving `tabindex`
  there. This applies to every trigger, shared or not.
- The themed wrappers forward `triggerValue` and both slot props.
- No new prop on the root, no new event, and no new part. `openDelay`,
  `closeDelay` and `closeOnEscape` apply to the one card.
- The exported `GhostHoverCardContext` type gains optional members only, so an
  app that provides or injects it keeps compiling. Its `triggerElement` and
  `triggerId` describe the active trigger. The existing setters and `notify`
  functions, which name no trigger, keep acting for the one trigger without a
  `triggerValue`.
- `useGhostHoverCard` is unchanged and returns one `triggerId`. Shared triggers
  are available through the components only.

A root with one trigger and no `triggerValue` renders the same DOM, ids and
timing as today. Two triggers mounted in one root when either has no
`triggerValue` is a mistake, since the card cannot say what it shows: a
development warning with a new `GHOST` code names the root.

### Which trigger is active {#shared-card-active}

A trigger is **held** while the pointer is over it or focus is in it. Disabled
triggers are never held. Where two triggers are held, the one that was entered
or focused last wins.

| Card   | What happens                                                            | Result                                                                                                                                                             |
| ------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Closed | A trigger is entered or focused                                         | `openDelay` starts. Entering or focusing another trigger starts it again. When it ends, the card opens on the held trigger.                                        |
| Open   | Focus moves from one trigger to another                                 | The card moves at once, unless the first trigger is still waiting for its `openDelay` (two rows down).                                                             |
| Open   | Focus leaves the card for another trigger                               | The card does not move yet. It closes after `closeDelay`, and the newly focused trigger starts `openDelay`, as with separate cards.                                |
| Open   | Focus moves on from a trigger that is still waiting for its `openDelay` | The card does not move, and the `closeDelay` count goes on. `openDelay` starts again for the newly focused trigger. If that is the active trigger, the card stays. |
| Open   | The pointer moves onto another trigger                                  | The card stays for `closeDelay`, counted from when the pointer left the active trigger or the card. It then moves to the trigger under the pointer.                |
| Open   | The pointer moves on to a third trigger within that time                | The count is not restarted, so a card follows a slow sweep instead of closing.                                                                                     |
| Open   | The pointer reaches the card within that time                           | The card stays on the trigger it belongs to.                                                                                                                       |
| Open   | `closeDelay` ends with the pointer on no trigger                        | The card moves to the focused trigger if that one matches `:focus-visible` and is not waiting for its own `openDelay`. Otherwise it closes.                        |
| Open   | Focus is inside the card                                                | The pointer never moves the card. `Escape` and an outside press still close it.                                                                                    |

- **Why the pointer waits.** The card can hold links, and in a grid the path
  from a cell to its card crosses other cells. An immediate move would take the
  card away from a pointer that is on its way to it ([WCAG
  1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html)).
  `closeDelay` is already the time allowed for that trip, so it needs no new
  prop. A pointer that enters another trigger while the active one is still
  focused starts the same count.
- **Why focus leaving the card waits.** If the card moved at once, `Tab`
  through a strip would enter the card at every cell. Waiting keeps today's
  promise that pressing `Tab` before `openDelay` ends moves on without entering
  the card, however many triggers are passed. If `openDelay` ends first, the
  card moves then.
- **Why `:focus-visible`.** Clicking a chart column leaves focus on it. Without
  this rule the card would jump back to that column whenever the pointer left
  the chart. A keyboard user whose card was borrowed by a stray pointer still
  gets it back.
- **Scrolling does not move an open card.** Arrow keys that scroll a grid would
  otherwise hand the card to whatever cell lands under a still mouse. While the
  card is open, a trigger other than the active one counts as entered at its
  first `pointermove` whose screen position differs from the previous pointer
  event's. An uncounted `pointerenter` is made good by that same event after
  the card has closed, so the trigger is never dead.
- **Before anything is active** (`defaultOpen`, or a controlled `open` that no
  trigger started), the first registered trigger is active.
- **An active trigger that unmounts closes the card** at once and without exit
  motion, since there is nothing left to anchor to, as when a virtualized row
  scrolls away. An app that removes a trigger while focus is in
  its card moves focus itself, as for any removed content.
- A pending trigger changes nothing on screen: the active trigger changes only
  when the card opens or moves. A closing card keeps its anchor and `value`
  until its exit motion ends or it opens again.

### Moving without a flash {#shared-card-move}

A move changes the anchor, the slot's `value` and the ARIA attributes in one
update. The content element stays mounted, `data-state` stays `open`, no exit or
entry motion runs, and `update:open` is not emitted. The new position is applied
before the next paint, so no painted frame shows the new content at the old
trigger or a hidden card. `useFloating` resets `isPositioned` when its anchor
changes; that public behavior stays, and the content part keeps the surface
visible through a move instead of hiding it on that reset.

Because the element stays, so does state inside it, such as scroll position. An
app that wants a fresh subtree for each trigger puts `:key="value"` on its own
element in the slot.

### Accessibility {#shared-card-accessibility}

| Attribute       | Active trigger, card open | Every other shared trigger |
| --------------- | ------------------------- | -------------------------- |
| `aria-haspopup` | `dialog`                  | `dialog`                   |
| `aria-expanded` | `true`                    | `false`                    |
| `aria-controls` | the content id            | not set                    |
| `data-state`    | `open`                    | `closed`                   |

- With the card closed, every shared trigger is in the second column. A trigger
  without a `triggerValue` keeps `aria-controls` at all times, as today.
- The card is `aria-labelledby` the active trigger, so its name changes with
  each move. Each shared trigger gets its own generated `id`, which a consumer
  `id` overrides.
- These rules depend on `triggerValue`, never on how many triggers have
  registered, so server and client markup match.
- With `defaultOpen` on the server, the root slot renders before any trigger
  registers: `activeValue` is `undefined` beside a first trigger that has
  `aria-expanded="true"`. A content part placed before the triggers renders with
  `value` `undefined` and no `aria-labelledby`. The client's first render is the
  same, and both fill in after mount. Put the content after the triggers.
- **Tab order.** The card takes the place right after the active trigger, by the
  rules in [Keyboard interaction](#keyboard-interaction). `Tab` from the card's
  last stop reaches the stop after the active trigger, and `Shift+Tab` from the
  first stop returns to the active trigger. When the active trigger is not
  itself a Tab stop, as a cell the pointer opened in a roving grid, `Tab` goes
  to the first stop after it in document order and `Shift+Tab` to the last stop
  before it. `Tab` from a focused trigger that is not active is the browser's
  own.
- Pressing any trigger of the root is not an outside press.
- Arrow keys across a grid, and which cell has the grid's Tab stop, belong to
  the app. With a roving `tabindex` on the triggers, the card follows focus as
  the keys move it.

### Worked cases {#shared-card-cases}

A strip of linked cells, one card:

```vue
<GhostHoverCard v-slot="{ activeValue }" :close-delay="150">
  <ol class="strip">
    <li v-for="rule in rules" :key="rule.id">
      <GhostHoverCardTrigger
        as="a"
        :href="`/rules/${rule.id}`"
        :trigger-value="rule.id"
        :aria-label="rule.title"
        :class="{ 'strip__cell--active': rule.id === activeValue }"
      />
    </li>
  </ol>
  <GhostHoverCardContent v-slot="{ value }">
    <RulePreview v-if="value !== undefined" :rule-id="value" />
  </GhostHoverCardContent>
</GhostHoverCard>
```

`RulePreview` is the app's own component. It looks the rule up by id and
renders nothing when the rule is gone.

The cells stay links ([link triggers](#link-triggers)). Resting on a cell opens
the card after `openDelay`. Sliding along the strip moves it, at most once every
150 ms, and it can still be entered from any cell. On a touch screen a tap
follows the link, so the [touch guidance](/components/hover-card#touch) applies
unchanged.

The chart case, a tooltip shared by the columns of a stacked column chart, is
worked in the [tooltip spec](/specs/tooltip#shared-tooltip-cases).

### Mount cost {#shared-card-cost}

`pnpm bench:hover-triggers` mounts 286 links with a closed card or tooltip, with
layout, in a production build. It takes the median of 20 mounts after a warm-up
mount in headless Chromium, and fails when the shared case needs more than 60%
of the time of one root per trigger. That share holds across machines; the
milliseconds do not. Recorded with the implementation:

| Case                                  | Card   | Tooltip | Plain links |
| ------------------------------------- | ------ | ------- | ----------- |
| One root per trigger                  | 24 ms  | 23 ms   | 4 ms        |
| Shared                                | 13 ms  | 11 ms   | 4 ms        |
| One root per trigger, 4x CPU slowdown | 124 ms | 116 ms  | 15 ms       |
| Shared, 4x CPU slowdown               | 59 ms  | 50 ms   | 15 ms       |

Most of what is left is one component instance for each trigger. A shared root
adds no listener on `document` or `window` while closed.

### Out of scope {#shared-card-non-goals}

- Coordinating separate roots. The non-goal on shared skip-delay between
  adjacent cards stands.
- Controlling which trigger is active from the app (`v-model:active-value`), or
  anchoring to something that is not a trigger.
- SVG elements as triggers. Triggers resolve to an `HTMLElement`, as today.
- `GhostPopover`, and virtualizing the grid.

### Tests and documentation {#shared-card-tests}

- **Unit:** each row of [Which trigger is active](#shared-card-active) with fake
  timers; the attribute table; slot values through open, move, close and exit;
  a `value` that changes while open; unmounting the active and an inactive
  trigger; a disabled trigger; the warning, and its absence when `v-if` swaps
  one trigger for another; controlled `open` whose parent ignores the event; a
  consumer `tabindex` on button, component, link and other hosts; a host `value`
  still reaching a submit button.
- **SSR and hydration:** closed and `defaultOpen` with three shared triggers,
  with the content before and after them.
- **Browser, all three engines:** the pointer crosses other cells to reach a
  link in the card; a slow sweep moves one mounted content element with no
  `update:open` and no hidden or misplaced frame; arrow keys that scroll the
  grid under a still pointer, then a small pointer move; after
  leaving a card, repeated `Tab` presses faster than both delays that enter no
  other card; Tab out of and back from a card whose
  trigger is not a Tab stop; a clicked trigger that keeps focus after the
  pointer leaves; axe closed, open and after a move.
- **Types:** `value` and `activeValue` are `string | undefined`, headless and
  themed; `:as="GhostToggleGroupItem" value="bold"` still type-checks and
  forwards; an existing `GhostHoverCardContext` provider still compiles.
- **Docs:** a guide section with one example of a linked strip, the manifests of
  all three parts, and a minor Changeset for `@ghostvue/vue` and
  `@ghostvue/themes`.

## Link tap amendment {#link-tap-amendment}

> [!NOTE]
> Approved on 2026-12-24 under the delegation of 0.8.0 pull request decisions by
> @zprue743, after a separate review; recorded in
> [PR #1033](https://github.com/zprue743/ghostvue/pull/1033). Implemented. It covers `GhostHoverCardTrigger` in
> `@ghostvue/vue` and `@ghostvue/themes`.

**Problem.** A tap on a link also focuses it, and focus schedules the card. If
the trigger is still on screen after `openDelay`, the card opens over the view
the person has just moved to and stays until the next tap. That happens with a
client-side route whose layout keeps the link, with a fragment link that has no
target, and with a page that is slow to load. With an `openDelay` shorter than
the tap itself, the card opens while the finger is still down.

**Decision.** Touch never opens the card from a link trigger. The tap already
has a job, following the link. A tap on any other trigger opens the card through
focus, as before: for some people on a touch screen it is the only way to it.

### Contract {#link-tap-contract}

A **link trigger** here is one whose rendered element is an `a` with an `href`.
That includes the link a component host renders, such as `:as="GhostLink"` or
`:as="RouterLink"`, because client-side routes use those. It is wider than the
[native link rule](#link-triggers), which decides roles before anything renders.

| On a link trigger                                                  | Result                                                                                         |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| A finger touches it, for any length of time                        | Does not count as hover.                                                                       |
| A finger or pen tap focuses it                                     | The focus does not count: the card does not open, and an open card does not stay for it.       |
| Keyboard focus, also on a link that was tapped before              | Opens the card after `openDelay`, as today.                                                    |
| A mouse hovers it, or a pen that the device reports while hovering | Opens the card after `openDelay`, as today, and also while a tap's focus is still on the link. |
| That mouse or pen leaves                                           | The card closes after `closeDelay`. The focus the tap left does not keep it open.              |
| A key is pressed while a tap's focus is on it                      | Nothing opens. `Enter` follows the link, and `Tab` moves on.                                   |
| A mouse click focuses it                                           | Unchanged: the focus counts.                                                                   |
| It already had focus when it was tapped                            | Unchanged: no focus moves, so an open or pending card stays.                                   |

- **Telling a tap from the keyboard.** The focus is a tap's when the last
  `pointerdown` on the trigger came from touch or a pen and the link does not
  match `:focus-visible`. `:focus-visible` alone would also stop mouse clicks,
  and the press alone would stop keyboard focus that comes back later. There is
  no time limit to tune. An app or browser setting that makes every focus
  visible keeps today's behavior.
- **Focus moved by script.** When an app returns focus to a tapped link, for
  example after closing a dialog, the card stays closed unless the browser shows
  the focus.
- **Shared cards.** A tapped link is not [held](#shared-card-active). When the
  card is open for another trigger, it does not move to the tapped link and
  closes after `closeDelay`.
- **Focus inside the card.** A tap on the link while focus is in its open card
  closes the card after `closeDelay`, since focus has left the card and the
  link does not hold it.
- **Listeners.** The trigger's own `pointerenter`, `pointerdown` and `focusin`
  listeners still run.
- **Tooltips keep today's behavior.** A tooltip is a short hint that takes no
  input, and on an icon link the tap's focus is the only thing that shows a
  touch user its text.

**Compatibility.** No prop, event, type or markup changes. An app that relied on
a tap or a press-and-hold on a link to show the card loses it, and should use
the [touch pattern](/components/hover-card#touch). Patch Changeset for
`@ghostvue/vue`; the themed wrapper follows it with no change of its own.

**Tests.** Unit: touch, pen, mouse and keyboard focus on a native link, a
component that renders a link and a shared link, a link that already had focus,
and a tap on a button and on an `a` without an `href`.
Browser, all three engines: a tap on a native link and on `GhostLink` that keep
the page, a mouse and the keyboard after a tap, and a button. Chromium: a tap
that outlasts `openDelay`. Safari on iOS is not tested.

## Closing focus amendment {#closing-focus-amendment}

**Status:** Approved on 2026-12-25 under the authority @zprue743 gave on
2026-12-24 to decide the remaining 0.8.0 pull requests; recorded in
[PR #1047](https://github.com/zprue743/ghostvue/pull/1047). Implemented: its row
is in [Keyboard interaction](#keyboard-interaction).

**Problem.** Since the [Tab order amendment](#tab-order-amendment), `Tab` moves
focus into the card. `Escape` then removed the element that had focus, so focus
fell to `<body>` and the next `Tab` started from the top of the page. "Focus
stays where it is" only held while focus was on the trigger.

**Decision.** When the card closes while focus is inside it, focus moves to the
trigger, or to the active trigger of a [shared card](#shared-card-amendment),
before the card leaves the DOM.

- This covers `Escape`, the `close` slot function and a controlled `open` that
  becomes `false`.
- An outside press does not move focus. The pressed element decides.
- That focus does not start `openDelay`, so the card stays closed until the
  trigger is entered or focused again.
- A trigger that cannot take focus is skipped. Focus outside the card never
  moves, and neither does focus while a controlled parent keeps the card open.
- Removing the focused element from an open card counts as focus leaving the
  card, in every browser: the card closes after `closeDelay` unless something
  else holds it. Only Chromium sends `focusout` for that, so the card watches
  its own subtree while open.

**Compatibility.** No public API change. A patch Changeset for `@ghostvue/vue`.

**Tests.** Unit tests for `Escape`, `close`, an outside press, focus elsewhere,
a removed element and a parent that ignores the event. Browser tests (`@cross-browser`): `Escape`
from a link in the card, portaled, inline and shared; a focused link that is
removed.

## Additions for 0.9.0 {#additions-0-9-0}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for 0.9.0**, as written in
> [PR #1214](https://github.com/zprue743/ghostvue/pull/1214). **Implemented.**

`GhostHoverCard` gets `disabled?: boolean`, default `false`, with the contract
and the acceptance cases of the tooltip's
[root `disabled`](/specs/tooltip#root-disabled), except the provider rule. In
addition:

- **Link triggers** navigate as they do without a card, and a tap on any other
  trigger opens nothing.
- **No popup is announced.** While the root is disabled and the card is closed, the
  trigger has no `aria-haspopup`, `aria-expanded` or `aria-controls`, because
  there is nothing to open.
- **Turning it on while the card is open** closes it like `Escape` does: the exit
  motion runs, and focus inside the card moves to the trigger first
  ([Closing focus amendment](#closing-focus-amendment)). Focus elsewhere stays.
- **Evidence.** One more browser test: `Tab` into the card, turn it off, and
  focus is on the trigger, never on `<body>`. A unit test covers the three
  attributes in both states.

About 0.1 kB for the root. Minor Changeset for both packages. Arrows are
[not added](/specs/tooltip#not-added-0-9-0).

## Long cards amendment {#long-cards-amendment}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1321](https://github.com/zprue743/ghostvue/pull/1321). Implemented in [PR #1326](https://github.com/zprue743/ghostvue/pull/1326).

A hover card has the popover's problem: with large text or a small window, the
part outside the window cannot be reached. It gets the contract of the popover's
[Long popovers amendment](/specs/popover#long-popovers-amendment), under its own
name: `--ghost-hover-card-available-height`, and `data-overflow` as `none` or
`vertical`. The themed recipe limits and scrolls only a `vertical` card.

These points differ or need saying:

- **Keyboard.** Opening still never moves focus. While the card itself scrolls, `Tab`
  from the trigger moves focus to the card itself, also when it has no controls.
  Today `Tab` skips such a card, and then nobody without a pointer could scroll
  it. Inside the card, `Tab`
  and `Shift+Tab` follow the popover's table. The card stays open while it has focus,
  and `Escape` returns focus to the trigger, as today.
- **[Shared cards](#shared-card-amendment).** A card that moves to another trigger
  starts at its top, because it now shows another record. Scroll areas inside the
  slot keep their position, as today.
- **Essential content.** The advice does not change: what people need belongs on
  the page. A long card is a sign that a popover fits better.

**Cost.** About 0.7 kB for `GhostHoverCardContent` (13.35 kB today, limit
13.80 kB), estimated from the popover prototype, since both parts share the code.
The limit has to be raised. The build measured 14.30 kB, because the popover
already had the code that scrolls a control into view and the hover card did not.
`GhostCitation` contains a hover card and grows with it, from 17.61 kB to 18.56 kB,
and the themed one from 17.72 kB to 18.66 kB. Both limits have to be raised too.

**Tests.** The popover's table applies, without focus on open. In addition, in the browser
(`@cross-browser`): `Tab` into a long card without controls, `End` shows its last
line and the card stays open past `closeDelay`; `Escape` then focuses the trigger;
a shared card scrolled to its end shows the top of the next record.

**Compatibility.** Minor Changesets for both packages. A card that fits changes
only by the inline property and the attribute.

## Open architectural questions

None for the minimal scope. Styling-hook contract beyond `data-part` /
`data-state` remains deferred (GHO-38).
