---
schemaVersion: 1.0.0
component: GhostTooltip
components:
  - GhostTooltip
  - GhostTooltipTrigger
  - GhostTooltipContent
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'Approved for minimal `GhostTooltip` (GHO-79). zprue743 approved the shared tooltip amendment on 2026-12-24 after an independent review; recorded in PR #983: https://github.com/zprue743/ghostvue/pull/983. Implemented. zprue743 approved the 0.9.0 additions on 2026-12-26, as written in PR #1214: https://github.com/zprue743/ghostvue/pull/1214. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-tooltip.manifest.json
  - packages/vue/manifests/ghost-tooltip-trigger.manifest.json
  - packages/vue/manifests/ghost-tooltip-content.manifest.json
  - packages/themes/manifests/ghost-tooltip.manifest.json
  - packages/themes/manifests/ghost-tooltip-content.manifest.json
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

# GhostTooltip specification

**Status:** Approved for minimal `GhostTooltip` (GHO-79).

> **Amendment (approved 2026-12-24, implemented):** several triggers
> may share one tooltip, which moves to the active one. See the
> [Shared tooltip amendment](#shared-tooltip-amendment).

> **Approved on 2026-12-26 for 0.9.0, implemented:** a root `disabled` that turns off only
> the tooltip. See [Additions for 0.9.0](#additions-0-9-0).

## Purpose and user problems

`GhostTooltip` shows a brief, supplemental description on pointer hover or
keyboard focus without stealing focus or implying required information. It
composes `@ghostvue/vue` overlay primitives (`useFloating`, `GhostPortal`,
`useControllableState`, and `useGhostId`) so applications get reliable
positioning, portaling, open/close delay timing, and assistive-technology wiring
without reimplementing Floating UI or WCAG 1.4.13 hover/focus behavior.

Typical uses include truncated table headers and icon-only actions in future
`GhostDataTable` work.

## Non-goals

- Modal, dialog, or popover disclosure (`aria-haspopup`, `aria-expanded`,
  interactive panels, focus entry). Those belong to `GhostPopover` /
  `GhostDialog`.
- Required field hints, form validation text, or any content that must be read
  to complete a task.
- Interactive tooltip content (links, buttons, inputs). Consumers must not
  place focusable or operable descendants inside `GhostTooltipContent`.
- Menu / listbox semantics or roving focus inside the tooltip.
- Decorative arrow/caret elements or open/close CSS transition hooks beyond
  `data-state` and `data-placement`.
- Click-to-toggle activation on the trigger (tooltips are hover/focus driven).

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostTooltip` (root state, delays, and context provider; renderless)
- `GhostTooltipTrigger` (hover/focus anchor)
- `GhostTooltipContent` (positioned floating `role="tooltip"` surface)
- `useGhostTooltip` (composable returning reactive open state, controls, and
  trigger/content IDs)
- Types: `GhostTooltipProps`, `GhostTooltipSlotProps`,
  `GhostTooltipTriggerElement`, `GhostTooltipTriggerProps`,
  `GhostTooltipTriggerExposed`, `GhostTooltipContentElement`,
  `GhostTooltipContentProps`, `GhostTooltipContentExposed`,
  `UseGhostTooltipOptions`, `UseGhostTooltipReturn`, `GhostTooltipContext`

Themed exports from `@ghostvue/themes`:

- `GhostTooltip`, `GhostTooltipTrigger`, `GhostTooltipContent` (plus re-exported
  types and styles via `default.css`)

### Props and configuration

#### `GhostTooltip` (root)

| Prop                      | Type                   | Default     | Contract                                                                                   |
| ------------------------- | ---------------------- | ----------- | ------------------------------------------------------------------------------------------ |
| `open`                    | `boolean \| undefined` | `undefined` | Controlled open state. Omit for uncontrolled mode.                                         |
| `defaultOpen`             | `boolean`              | `false`     | Initial open state in uncontrolled mode (discouraged; for tests/SSR snapshots).            |
| `delayDuration`           | `number`               | `700`       | Milliseconds before showing after hover or focus begins.                                   |
| `closeDelay`              | `number`               | `300`       | Milliseconds before hiding after hover/focus leaves the trigger and content.               |
| `disableHoverableContent` | `boolean`              | `false`     | When `true`, hides immediately on leave (`closeDelay` ignored) and disables content hover. |

#### `GhostTooltipTrigger`

| Prop       | Type                                                 | Default    | Contract                                                                                                                                                                                   |
| ---------- | ---------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `as`       | `GhostTooltipTriggerElement` (`Component \| string`) | `'button'` | Element tag or component (for example `GhostButton`).                                                                                                                                      |
| `disabled` | `boolean`                                            | `false`    | Prevents show scheduling when `true`. Uses native `disabled` on `<button>` / button components and `aria-disabled="true"` otherwise. A [native link trigger](#link-triggers) gets neither. |

Native attributes and listeners fall through to the rendered root element.

#### `GhostTooltipContent`

| Prop        | Type                                                 | Default      | Contract                                                                   |
| ----------- | ---------------------------------------------------- | ------------ | -------------------------------------------------------------------------- |
| `as`        | `GhostTooltipContentElement` (`Component \| string`) | `'div'`      | Element tag or component for the tooltip surface.                          |
| `placement` | `Placement`                                          | `'top'`      | Preferred placement relative to the trigger.                               |
| `offset`    | `OffsetOptions \| boolean \| undefined`              | `undefined`  | Distance or axis offsets passed to `useFloating`.                          |
| `flip`      | `boolean \| FlipOptions`                             | `true`       | Flip to an opposite side when overflowing.                                 |
| `shift`     | `boolean \| ShiftOptions`                            | `true`       | Shift along the cross axis to stay in view.                                |
| `strategy`  | `Strategy` (`'absolute' \| 'fixed'`)                 | `'absolute'` | CSS positioning strategy passed to `useFloating`.                          |
| `portal`    | `boolean`                                            | `true`       | Renders content through `GhostPortal` when `true`, or inline when `false`. |
| `portalTo`  | `GhostPortalTarget`                                  | `'body'`     | Teleport target passed to `GhostPortal` when `portal` is `true`.           |

The themed `GhostTooltipContent` defaults to `offset` `6` and `placement="top"`. The
defaults here are the headless ones. See [Popup
position](../standards/public-api.md#convention-popup-position).

Native attributes and listeners fall through to the floating content element.

### v-model contracts

`GhostTooltip` owns `open` via `useControllableState`:

- `open` (`modelValue: false` — uses explicit `open` + `update:open` per Vue 3
  `v-model:open` convention).
- When `open` is `undefined` (omitted), internal state starts at `defaultOpen`
  and updates on hover/focus timers, pointer/focus leave, or `Escape` while
  still emitting `update:open`.
- When `open` is `boolean`, `update:open` is emitted and the consumer owns the
  state update.

### Events, callbacks, slots, and exposed methods

- `GhostTooltip` emits `update:open` with `[open: boolean]`.
- `GhostTooltip` default slot receives `{ open: boolean }`.
- `GhostTooltipTrigger` and `GhostTooltipContent` expose
  `{ element: HTMLElement | null, focus(options?: FocusOptions): void, blur(): void }`
  matching `GhostButton`. When `:as="GhostButton"` is used, `element` resolves to
  the underlying `<button>` element.

## State model

- Two binary states: `'closed'` and `'open'`.
- `GhostTooltipContent` renders with `v-if="open"`, not `v-show`, so closed
  tooltips unmount cleanly from the DOM and `useFloating`'s `autoUpdate`.
- `data-state="open" | "closed"` is set on `GhostTooltipTrigger`; open content
  uses `data-state="open"`.
- `data-placement` is written on `GhostTooltipContent` by `useFloating` once the
  resolved placement is computed.
- `GhostTooltipContent` keeps `visibility: hidden` inline until
  `useFloating().isPositioned` becomes `true`, preventing any first-frame flash
  at `(0, 0)`.

### Loading, empty, disabled, read-only, and error states

`GhostTooltipTrigger` supports `disabled`. A disabled trigger does not schedule
show on hover or focus. `disabled` is about the tooltip, not the trigger's own
action: a [native link trigger](#link-triggers) still navigates.

## Consumer data

`GhostTooltip` holds no domain collections and never mutates consumer props.

## Accessibility contract

Follows WAI-ARIA APG Tooltip pattern and WCAG 1.4.13 (Content on Hover or Focus):

### Semantics and relationships

- `GhostTooltipTrigger` renders `type="button"` (when `as="button"`),
  `id` (from `useGhostId`, overridable by consumer `id`), `aria-describedby`
  merging consumer-provided ids with the tooltip content id while open (deduped),
  `data-part="trigger"`, and `data-state="open" | "closed"`. No `aria-expanded`
  or `aria-haspopup`.
- `GhostTooltipContent` renders `id` (matching `aria-describedby`, overridable by
  consumer `id`), `role="tooltip"`, no `tabindex`, `data-part="content"`,
  `data-state="open"`, and **must not** contain focusable or interactive
  descendants.

#### Link triggers {#link-triggers}

`GhostTooltipTrigger` has no activation behavior of its own, so a trigger
rendered as a native link (`as="a"` with an `href`) stays a link:

- No `role` and no `tabindex` are added. The element keeps its implicit `link`
  role and its own Tab stop, and `Enter` follows it.
- `disabled` stops the tooltip only. The link still navigates, so it gets no
  `aria-disabled`, which would announce a working link as unavailable. To
  remove the link itself, leave out `href`.
- A consumer `role` or `tabindex` still wins.

`as="a"` without an `href`, and every other non-button tag, gets
`role="button"` and `tabindex="0"`; when `disabled`, it gets
`aria-disabled="true"` and no added `tabindex`.
Component hosts such as `:as="GhostLink"` own their semantics and get no
`role`.

### Keyboard interaction

| Key      | Where                 | Behavior                                                                                                      |
| -------- | --------------------- | ------------------------------------------------------------------------------------------------------------- |
| `Escape` | Document while open   | Closes immediately (`hideImmediate`) when the tooltip is the topmost open overlay layer; does not move focus. |
| `Tab`    | `GhostTooltipTrigger` | Normal tab order; focus scheduling opens the tooltip after delay.                                             |

Tooltip content is not in the tab order and must not receive focus.

### Focus behavior

- Opening a tooltip does **not** move focus.
- The tooltip remains open while either the trigger has pointer hover or focus.
- Closing via `Escape`, leaving both hover and focus, or the `closeDelay` timing
  elapses after all leave.

### Assistive technology expectations

- While open, the trigger's accessible description includes tooltip text via
  `aria-describedby`.
- Tooltips are supplemental; they must not be the only source of a required name
  or description.

## Rendering and customization

- `GhostTooltipTrigger` (`data-part="trigger"`, `data-state`),
  `GhostTooltipContent` (`ghost-tooltip-content`, `data-part="content"`,
  `data-state`, `data-placement`).
- Themed `@ghostvue/themes` CSS adds a compact elevation surface using
  `--ghost-elevation-2-*`, `--ghost-radius-md`, `--ghost-border-hairline-width`,
  `--ghost-surface-fg`, and `--ghost-space-inset-sm`. `pointer-events: none` by
  default; `data-hoverable` on content enables `pointer-events: auto` for WCAG
  hoverable movement unless `disableHoverableContent` is set.

## Environment behavior

### SSR and hydration

- `useGhostId` provides deterministic SSR-safe IDs.
- Closed tooltips render only the trigger (`v-if="false"` for content).
- `defaultOpen: true` SSR renders the tooltip inline via `GhostPortal` without
  accessing `window` or `document`; `useFloating` and document `keydown` attach
  only inside `onMounted`.

### Mobile and touch

- Pointer show/hide uses `pointerenter` / `pointerleave` (with grace delay).
- `useFloating` (`shift: true`, `flip: true`) keeps tooltips in view.

## Performance

- `useFloating` (`autoUpdate`) is active only while `GhostTooltipContent` is open
  and mounted.
- Open/close timers clear on unmount; no global listeners remain when closed.

## Composition

- `useGhostTooltip` + `useControllableState` + `useGhostId` for state and IDs.
- `GhostPortal` for teleportation.
- `useFloating` for anchor positioning, collision handling, `data-placement`,
  and `isPositioned`.
- Root owns delay timers, pointer/focus/content hover tracking, `hideImmediate`,
  and timer cleanup on unmount.
- `GhostTooltipContent` joins the shared dismissable-layer stack
  (`useDismissableLayer`'s internal escape-only registration) while open, so
  `Escape` dismisses only the topmost open overlay. A tooltip inside a dialog
  or popover closes on the first `Escape`; the next `Escape` reaches the layer
  beneath. Escape-only layers never take part in outside-pointer dismissal
  (presses outside pass through to the layer beneath; presses on the tooltip are
  not "outside" for it) and never claim focus above a modal focus trap. A
  separate per-tooltip `document` listener was rejected because listener
  registration order decides which handler runs first, so local
  `preventDefault()` cannot coordinate dismissal reliably.

## Test plan

- **Unit tests (`packages/vue/src/GhostTooltip.test.ts`):** controlled/uncontrolled
  `open`, delay timers (Vitest fake timers), `aria-describedby` while open,
  `role="tooltip"`, `data-*` attrs, `isPositioned` visibility guard,
  `portal` vs `portal=false`, disabled trigger, `Escape` dismissal and ordering
  above dialogs/popovers (inline and portaled), consumer-canceled `Escape`, timer/listener
  cleanup on unmount, `as` prop including `GhostButton`, `v-if` unmount stopping
  `autoUpdate`.
- **SSR test (`packages/vue/src/overlay-ssr.test.ts`):** closed and
  `defaultOpen: true` SSR rendering in Node without `window`/`document`.
- **Theme CSS integration test:** zero hard-coded colors/px/time literals in
  `ghost-tooltip.css`.
- **Browser & Axe E2E tests (`tests/e2e/ghost-tooltip.spec.ts`,
  `tests/e2e/docs-examples.spec.ts`):** hover/focus show with delay, grace delay
  on leave, `Escape` dismissal, disabled trigger, viewport positioning, and zero
  Axe violations. `tests/e2e/tooltip-layers.spec.ts` covers tooltips inside a
  modal dialog (inline and portaled, controlled state) and a popover: one
  `Escape` per layer, real focus, outside-pointer pass-through, and Axe with
  overlays open and closed. `tests/e2e/hover-triggers.spec.ts` covers
  [link triggers](#link-triggers): found by the link role, open on focus,
  navigation on `Enter`, `disabled`, and Axe.

## Documentation plan

- `docs/components/tooltip.md` with headless and themed executable examples
  (`examples/tooltip/basic.vue`, `examples/tooltip/themed.vue`), API tables, and
  supplemental-description accessibility guidance.
- Playground `TooltipReference.vue` section with unique copy for strict locators.
- Sidebar entry in `apps/docs/.vitepress/docs-nav.ts` and roadmap status update
  in `docs/roadmap.md`.
- Machine-readable manifests generated via `pnpm manifests:write`.

## Compatibility and release impact

- Additive minor change (`minor` Changeset) for `@ghostvue/vue` and
  `@ghostvue/themes`.

## Shared tooltip amendment {#shared-tooltip-amendment}

> [!NOTE]
> Approved 2026-12-24 and implemented.

Several triggers may register with one `GhostTooltip`, which shows one tooltip
for the active trigger. The API, the active-trigger rules, moving without a
flash, ids, the development warning, the mount cost and what is out of scope are
those of the [shared card amendment](/specs/hover-card#shared-card-amendment),
with `GhostTooltipTrigger` taking `triggerValue`, `GhostTooltipContent` passing
`value` to its slot, and `GhostTooltip` passing `activeValue` to its slot. A
tooltip has no stops and never takes focus, so the rules about focus inside or
leaving the card and Tab order do not apply. `GhostTooltipContext` gains
optional members only, on the same terms, and `useGhostTooltip` is unchanged.

### What differs from the card {#shared-tooltip-differences}

- **The pointer moves an open tooltip at once.** A tooltip holds nothing to
  click, and neighboring tooltips under a `GhostTooltipProvider` already hand
  over at once. The first tooltip still waits `delayDuration`, and leaving every
  trigger still waits `closeDelay`. As with neighbors today, a trigger that lies
  between the pointer and the tooltip takes it; the tooltip can be reached by a
  path that crosses no other trigger.
- **Description.** Only the active trigger, while the tooltip is open, has the
  content id in `aria-describedby`. Consumer ids there are kept on every
  trigger. No `aria-expanded`, `aria-controls` or `aria-haspopup`, as today.
  When focus moves to another trigger, its description is in place in the same
  update instead of after `delayDuration`.
- **No exit motion.** A tooltip unmounts as soon as it closes, so nothing keeps
  its last `value`.
- **`disableHoverableContent`** closes at once when the pointer leaves for
  something other than a trigger. Moving to another trigger still moves the
  tooltip.
- **Inside a `GhostTooltipProvider`** the root counts as one tooltip. It takes
  its delay from the provider and hides when another tooltip opens. Moving
  between its own triggers tells the provider nothing.

### Worked case {#shared-tooltip-cases}

Hover and keyboard details for the columns of a hand-built stacked column chart:

```vue
<GhostTooltip :delay-duration="150">
  <div class="columns" role="group" aria-label="Findings by month">
    <GhostTooltipTrigger
      v-for="month in months"
      :key="month.id"
      class="column"
      :trigger-value="month.id"
      :aria-label="`${month.label}: ${month.total} findings`"
      @click="openMonth(month.id)"
    >
      <span
        v-for="part in month.parts"
        :key="part.status"
        :style="{ blockSize: part.share }"
      />
    </GhostTooltipTrigger>
  </div>
  <GhostTooltipContent v-slot="{ value }">
    <MonthTotals v-if="value !== undefined" :month-id="value" />
  </GhostTooltipContent>
</GhostTooltip>
```

Each column is a button because it acts on click, and its name carries the total
so the tooltip stays supplemental. After a click, the column keeps focus but
does not pull the tooltip back when the pointer leaves
([`:focus-visible`](/specs/hover-card#shared-card-active)). The tooltip follows
the pointer and focus from column to column, and `flip` and `shift` keep it in
view at the chart's edges. A chart whose marks do nothing on click should not
make each one a button for the sake of a tooltip. `GhostLineChart` has its own
readout with one Tab stop and does not use this.

### Tests and documentation {#shared-tooltip-tests}

The card's [test list](/specs/hover-card#shared-card-tests) without the cases
for focus inside the card, plus: the pointer moves an open tooltip with no
delay; `aria-describedby` on the active trigger only, with consumer ids kept;
`disableHoverableContent`; one provider holding a shared and an ordinary
tooltip. The guide gets a section with one example of chart columns.

## Additions for 0.9.0 {#additions-0-9-0}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for 0.9.0**, as written in
> [PR #1214](https://github.com/zprue743/ghostvue/pull/1214). **Implemented.** It adds one prop to the `GhostTooltip` and `GhostHoverCard` roots in
> `@ghostvue/vue` and `@ghostvue/themes`.

### Turning off only the tooltip {#root-disabled}

**Problem.** A navigation rail shows tooltips while it is collapsed and none
while it is open, because the labels are then visible. The buttons work in both
states. Today there is no clean way to write this:

- `disabled` on the trigger also disables the button.
- `v-if` on the content leaves the trigger with an `aria-describedby` that points
  to nothing while it is hovered or focused.
- `:open="collapsed ? undefined : false"` switches between uncontrolled and
  controlled and logs `GHOST001`.

**Contract.** `disabled?: boolean` on the root, default `false`.

```vue
<GhostTooltip :disabled="!collapsed">
  <GhostTooltipTrigger :as="GhostButton" aria-label="Invoices">
    <InvoiceIcon aria-hidden="true" />
    <span v-if="!collapsed">Invoices</span>
  </GhostTooltipTrigger>
  <GhostTooltipContent>Invoices</GhostTooltipContent>
</GhostTooltip>
```

- **While it is `true`** pointer and focus do not open the tooltip. The trigger
  is not disabled: it keeps its focus, its clicks and its own listeners, and gets
  no `disabled` or `aria-disabled`. Its `data-state` is `closed`.
- **When it becomes `true`** a tooltip that is waiting to open does not open, and
  an open one asks to close at once, without `closeDelay`: one
  `update:open(false)`.
- **When it becomes `false`** nothing opens until the pointer enters a trigger
  or a trigger gets focus again.
- **`open` still belongs to the app.** `disabled` stops what the component does
  to open the tooltip by itself. One that the app opens shows, and `Escape` and
  leaving the trigger still ask to close it. `defaultOpen` has no effect when the
  root starts disabled.
- **Several triggers.** The root's `disabled` covers all of them. A trigger's
  own `disabled` keeps its meaning.
- **`GhostTooltipProvider`.** A disabled tooltip does not open by itself, so it
  does not shorten the delay of its neighbors or close them. One that the app
  opens counts like any other.

The description is gone while the tooltip is off, so the trigger needs a name of
its own, as it does today.

| Invariant                                                                                                                            | Violating example                                                | Evidence                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| With `disabled`, hover and `Tab` past the delay show nothing, and a click still reaches the button                                   | The prop is passed to the trigger, and the button stops working  | Unit test, and one browser test with a real pointer and key                         |
| Turning it on during `delayDuration` leaves no tooltip behind                                                                        | The timer still runs and the tooltip opens over an expanded rail | Unit test with fake timers                                                          |
| Turning it on while open emits `update:open(false)` once. Once closed, our id is gone from `aria-describedby` and the app's ids stay | The trigger points to an element that is gone                    | Unit test, uncontrolled, and with a parent that ignores the event and keeps it open |
| Turning it off under a resting pointer opens nothing until the next entry                                                            | A tooltip appears without any input                              | Unit test                                                                           |
| Disabled tooltips in a provider do not change the delay of others                                                                    | The next tooltip opens at once although none was shown           | Unit test                                                                           |

About 0.1 kB for each of the two roots. Additive: minor Changeset for both
packages. `useGhostTooltip` and the context type do not change.

### Not added in 0.9.0 {#not-added-0-9-0}

This list also applies to [GhostPopover](/specs/popover) and
[GhostHoverCard](/specs/hover-card).

- **Arrows.** They stay a [non-goal](#non-goals). An arrow only decorates, and
  keeping it on the anchor after `flip` and `shift` adds positioning code to
  every floating component. `data-placement` is there for apps that draw one.
- **Motion for tooltips.** A tooltip appears after its delay and hands over to a
  neighbor at once. An exit was [ruled out](#shared-tooltip-differences), and a
  fade on every handover would flicker along a toolbar.
- **`disabled` on `GhostTooltipProvider`.** It would turn off the tooltips of
  code that does not know about it. An app passes one ref to its tooltips.

## Related primitives

- `GhostTooltipProvider` (GHO-118) coordinates open-delay skipping between
  adjacent tooltips. See [GhostTooltipProvider
  specification](/specs/tooltip-provider).
