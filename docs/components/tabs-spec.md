---
schemaVersion: 1.0.0
component: GhostTabs
components:
  - GhostTabs
  - GhostTabsList
  - GhostTabsTrigger
  - GhostTabsContent
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the roving-focus family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1212: https://github.com/zprue743/ghostvue/pull/1212. Design approval only. zprue743 approved the decision that a parent cannot clear the selection on 2026-12-27, as written in PR #1321: https://github.com/zprue743/ghostvue/pull/1321. Design approval only. On 2026-12-31 zprue743 approved the baseline amendment, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-tabs.manifest.json
  - packages/vue/manifests/ghost-tabs-list.manifest.json
  - packages/vue/manifests/ghost-tabs-trigger.manifest.json
  - packages/vue/manifests/ghost-tabs-content.manifest.json
  - packages/themes/manifests/ghost-tabs.manifest.json
  - packages/themes/manifests/ghost-tabs-content.manifest.json
  - packages/themes/manifests/ghost-tabs-list.manifest.json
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

# GhostTabs specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the roving-focus family, after an independent review of the reconciliation (2026-12-16) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890). The approved
amendments below were approved separately.

> **Amendment (approved 2026-12-03):** a `variant` prop on the themed
> `GhostTabsContent` is recorded in the
> [Content variant amendment](#content-variant-amendment). The maintainer
> @zprue743 approved it in PR review on 2026-12-03.

> **Amendment (approved 2026-12-03):** a `size` prop on the themed
> `GhostTabsList` is recorded in the
> [Control size amendment](#control-size-amendment). The maintainer
> @zprue743 approved the recommended [contract
> decision](#control-size-contract-decision) (Q1–Q4) on 2026-12-03.

> **Amendment (approved 2026-12-25, implemented):** a `v-model` that starts
> `undefined` no longer reports GHOST001 on the first selection. See the [shared
> rule](../architecture/component-state.md#empty-v-model).

> **Amendment (approved 2026-12-26, implemented):** an opt-in `lazy` prop on `GhostTabsContent`, and recipes for
> closable tabs and tabs in the address, are specified in the
> [Panel loading amendment](#panel-loading-amendment).

> **Decision (approved 2026-12-27):** a parent cannot clear the selection with
> `undefined`, on purpose. See [Clearing the selection](#always-selected).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** a baseline with a marker, vertical labels at the start, one scrolling row. See
> [Baseline and marker](#tabs-baseline-amendment).

## Purpose and user problems

`GhostTabs` groups related views behind a shared tab list so users can switch
panels without navigating away. Settings screens, record detail layouts, and
dashboard sections need one focusable tab strip, clear `tab` / `tabpanel`
semantics, and predictable arrow-key movement. The component composes
`useControllableState`, `useGhostId`, and `useRovingFocus` so applications get
APG-correct tabs with automatic or manual activation, horizontal or vertical
orientation, and controlled or uncontrolled selection without reimplementing
roving tabindex or SSR-safe IDs.

## Non-goals

- Accordion-style single-expand panels (`GhostAccordion` / `GhostCollapsible`).
- Toolbar or menubar composites (`GhostToolbar`, `GhostDropdownMenu`).
- Routed URL synchronization or deep-link tab state (consumer-owned, with a
  [recipe](#tabs-recipes)).
- Animated panel transitions, loading a panel's data, or showing its pending
  state. [`lazy`](#tabs-lazy) only decides when the content is created.
- Built-in tab close buttons (there is a [recipe](#tabs-recipes)), overflow
  menus, or drag-and-drop reordering.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostTabs` (root state and context provider; renderless)
- `GhostTabsList` (`role="tablist"` host with roving focus)
- `GhostTabsTrigger` (`role="tab"` control)
- `GhostTabsContent` (`role="tabpanel"` region)
- `useGhostTabs` (composable returning selection state, registries, and helpers)
- Types: `GhostTabsProps`, `GhostTabsSlotProps`, `GhostTabsListProps`,
  `GhostTabsTriggerProps`, `GhostTabsContentProps`, `GhostTabsListExposed`,
  `GhostTabsTriggerExposed`, `GhostTabsContentExposed`, `GhostTabsExposed`,
  `UseGhostTabsOptions`, `UseGhostTabsReturn`, `GhostTabsActivationMode`,
  `GhostTabsOrientation`

Themed exports from `@ghostvue/themes`:

- `GhostTabs`, `GhostTabsList`, `GhostTabsTrigger`, `GhostTabsContent` (plus
  re-exported types and styles via `default.css`)

### Props and configuration

#### `GhostTabs` (root)

| Prop             | Type                          | Default        | Contract                                                                                              |
| ---------------- | ----------------------------- | -------------- | ----------------------------------------------------------------------------------------------------- |
| `modelValue`     | `string \| undefined`         | `undefined`    | Controlled selected tab `value`. Omit for uncontrolled mode.                                          |
| `defaultValue`   | `string \| undefined`         | `undefined`    | Initial selection when `modelValue` is omitted. When omitted, the first mounted trigger is selected.  |
| `activationMode` | `'automatic' \| 'manual'`     | `'automatic'`  | `automatic` selects a tab when it receives focus; `manual` selects on click, Enter, or Space.         |
| `orientation`    | `'horizontal' \| 'vertical'`  | `'horizontal'` | Drives `aria-orientation` on the list and the roving arrow keys.                                      |
| `dir`            | `'ltr' \| 'rtl' \| undefined` | `undefined`    | Explicit text direction for the list's arrow keys. Sets no `dir` attribute (the root has no element). |

#### `GhostTabsList`

| Prop | Type                   | Default | Contract                               |
| ---- | ---------------------- | ------- | -------------------------------------- |
| `as` | `GhostTabsListElement` | `'div'` | Element tag or component for the list. |

#### `GhostTabsTrigger`

| Prop       | Type                      | Default    | Contract                                                                                                                                                        |
| ---------- | ------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`       | `GhostTabsTriggerElement` | `'button'` | Element tag or component (for example `GhostButton`).                                                                                                           |
| `value`    | `string`                  | required   | Stable id matching a `GhostTabsContent` `value`.                                                                                                                |
| `disabled` | `boolean`                 | `false`    | Skips roving focus and prevents selection. Native `disabled` on `<button>`, a `disabled` prop on a component host, and `aria-disabled="true"` on any other tag. |

#### `GhostTabsContent`

| Prop    | Type                      | Default  | Contract                                                               |
| ------- | ------------------------- | -------- | ---------------------------------------------------------------------- |
| `as`    | `GhostTabsContentElement` | `'div'`  | Element tag or component for the panel.                                |
| `lazy`  | `boolean`                 | `false`  | Creates the slot content on first selection. See [`lazy`](#tabs-lazy). |
| `value` | `string`                  | required | Must match a trigger `value`.                                          |

Native attributes and listeners fall through to each part’s rendered root.
`GhostTabs` renders no element, so attributes passed to it are dropped and
reported in development by [GHOST122](../warnings.md#ghost122); put them on
`GhostTabsList` or a wrapper element. `GhostTabsTrigger` always renders
`role="tab"`. Its consumer `click`, `focus`, and `keydown` listeners run before
the trigger's own handling, and calling `preventDefault()` in one cancels the
selection that event would have made (for `keydown`, on hosts other than a
native `<button>`).

### v-model contracts

`GhostTabs` owns `modelValue` via `useControllableState`:

- When `modelValue` is `undefined` (omitted), internal state starts at
  `defaultValue` when provided; otherwise the first registered trigger value.
- `update:modelValue` emits whenever a user action or a trigger `focus()` call
  changes the selection, in controlled and uncontrolled mode. A controlled
  root does not change until the parent applies the emitted value. A change
  the parent makes to `modelValue` is not emitted back.
- An uncontrolled root with no `defaultValue` also emits once when it selects
  the first registered trigger, including during server rendering.
- Bind `v-model` to a ref that already holds a trigger value. A ref that starts
  `undefined` is uncontrolled: the root selects and emits the first trigger, and
  the parent's write then makes the root controlled, without a warning (see the
  [shared rule](../architecture/component-state.md#empty-v-model)).
- `value` strings are opaque to the component; consumers must keep trigger/content
  pairs consistent. A selection request for a value with no registered trigger
  is ignored.

### Events, callbacks, slots, and exposed methods

- `GhostTabs` emits `update:modelValue` with `[value: string]`.
- `GhostTabs` default slot receives `{ modelValue: string | undefined }`.
- `GhostTabsList`, `GhostTabsTrigger`, and `GhostTabsContent` expose
  `{ element: HTMLElement | null, focus(), blur() }` matching other interactive
  parts. Renderless `GhostTabs` exposes `element: null`; the themed `GhostTabs`
  root exposes no members.
- Each part's `focus()` and `blur()` call the native methods on its own
  element. `GhostTabsList` renders no `tabindex`, so its `focus()` moves focus
  only when the consumer makes the list host focusable; use a
  `GhostTabsTrigger` ref to focus a tab. Focusing a trigger in `automatic` mode
  selects it, like any other focus.

## State model

- Selection is a single `modelValue` string matching one trigger/content pair.
- Inactive panels use the native `hidden` attribute and `tabindex="-1"`; the
  active panel uses `tabindex="0"` for APG panel focus entry.
- `data-state="active" | "inactive"` on triggers and panels mirrors selection.

### Loading, empty, disabled, read-only, and error states

Only per-tab `disabled` on `GhostTabsTrigger` is supported. Disabled tabs are
skipped by `useRovingFocus` and cannot be selected.

## Consumer data

`GhostTabs` does not mutate consumer collections. Tab labels and panel bodies are
slot content.

## Accessibility contract

Follows [WAI-ARIA APG Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/).

### Semantics and relationships

- `GhostTabsList`: `role="tablist"`, `aria-orientation="horizontal"` or
  `"vertical"` (always rendered; ARIA allows it on `tablist`, and it is the
  list's orientation styling hook), `data-part="list"`, class
  `ghost-tabs-list`, `data-ghost-tabs`. Consumers name the list with
  `aria-label` or `aria-labelledby`.
- `GhostTabsTrigger`: `role="tab"`, `aria-selected`, `aria-controls` → panel id
  when registered, deterministic `id` from `useGhostId` (overridable via `id`),
  `data-part="trigger"`, class `ghost-tabs-trigger`, `data-ghost-tabs`.
- `GhostTabsContent`: `role="tabpanel"`, `aria-labelledby` → trigger id when
  registered, panel `id` from `useGhostId`, `hidden` when inactive, `data-part="content"`,
  class `ghost-tabs-content`, `data-ghost-tabs`.

### Keyboard interaction

Roving among tabs (`useRovingFocus` on `GhostTabsList`):

| Key          | Orientation | Behavior                          |
| ------------ | ----------- | --------------------------------- |
| `ArrowRight` | horizontal  | Next enabled tab (RTL: previous). |
| `ArrowLeft`  | horizontal  | Previous enabled tab (RTL: next). |
| `ArrowDown`  | vertical    | Next enabled tab.                 |
| `ArrowUp`    | vertical    | Previous enabled tab.             |
| `Home`       | either      | First enabled tab.                |
| `End`        | either      | Last enabled tab.                 |

Arrows wrap from the last tab to the first and back. The arrow keys for the
other orientation are ignored. Arrow, Home, and End combined with Alt, Ctrl, or
Meta, and keys that belong to an IME composition, are not handled so platform
shortcuts keep working. Shift is not treated as a modifier here: Shift+Arrow
moves like the plain arrow.

Horizontal direction follows the shared
[text direction rule](../architecture/focus.md#text-direction):

1. The `dir` prop on `GhostTabs`, when it is `ltr` or `rtl`.
2. Otherwise the computed CSS `direction` of the list, read at keydown. That covers
   a `dir` attribute on the list (one passed to `GhostTabsList` falls through
   to it) or on any ancestor, `dir="auto"`, and CSS `direction` alone.

Activation (`GhostTabsTrigger`):

| Key             | `activationMode` | Behavior                                                                                                                                  |
| --------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Focus           | `automatic`      | Selects the focused tab.                                                                                                                  |
| Click           | either           | Selects the tab.                                                                                                                          |
| `Enter`/`Space` | `manual`         | Selects the focused tab. A native `<button>` (and Enter on an `<a href>`) selects through its own click; the trigger handles other hosts. |

Disabled tabs are skipped by roving focus and cannot be activated.

Tab order:

| Key         | Behavior                                                                                                                                       |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `Tab`       | Enters the list at the selected enabled tab (else the first enabled tab); the next `Tab` moves to the visible panel, which has `tabindex="0"`. |
| `Shift+Tab` | From the panel, returns to the selected tab, even after arrowing to another tab in `manual` mode.                                              |

### Focus behavior

- The **selected** enabled tab is the sequential tab stop (`tabindex="0"`); other
  enabled tabs use `tabindex="-1"`, including native `<button>` hosts (so the
  initial stop is not always the first tab).
- Arrow keys move focus among tabs via `useRovingFocus`; in **automatic** mode,
  focus activation also updates selection. When focus leaves the tab list, tab
  stops reset to the selected tab so a later `Tab` into the list focuses the
  active tab, not the last arrow-focused tab in manual mode.
- If the selected value is missing or its trigger is disabled, the tab stop
  falls back to the first enabled trigger **without** changing `modelValue`.
- Tab out of the list moves to the next document tab stop; the visible
  `tabpanel` uses `tabindex="0"`. Focus does not trap inside panels.
- The reset holds when the DOM inside the list changes while focus is
  outside it (a tab added or removed, or a `disabled`, `aria-disabled`,
  `hidden`, `inert`, `aria-hidden`, or `style` change on a descendant):
  `useRovingFocus` keeps its remembered stop only while focus is inside the
  container or while that stop still holds `tabindex="0"`, so an unselected
  tab focused last in `manual` mode does not become the stop again.

### Assistive technology expectations

Screen readers announce the tab list, selected tab, and associated panel via
`aria-selected`, `aria-controls`, and `aria-labelledby`.

## Rendering and customization

Stable hooks, following the
[styling hooks contract](../architecture/styling.md#styling-hooks):

- `ghost-tabs-list`, `ghost-tabs-trigger`, `ghost-tabs-content` classes
- `data-part`, `data-state`, `data-ghost-tabs`
- `aria-orientation` on the list (the themed recipe selects the vertical
  layout on `[aria-orientation='vertical']`)
- Consumer `class` and `style` on the list, trigger, and content parts merge
  with the part class and never replace it
- Themed CSS under `.ghost-theme` / `.ghost-themed-scope` using existing
  `--ghost-*` semantic tokens

## Environment behavior

### SSR and hydration

- `useGhostId` supplies deterministic SSR-safe ids.
- `useRovingFocus` attaches listeners only in `onMounted` (no `document` access
  during SSR setup).
- Triggers render their `tabindex` on the server, so the list is a single Tab
  stop before hydration.
- Panels remain in the DOM with `hidden` when inactive so relationships hydrate.

### Mobile and touch

Pointer activation on triggers selects tabs; no separate gesture model.

## Performance

No document-level listeners. While mounted, each list has `keydown`,
`focusin`, and `focusout` listeners and one `MutationObserver` on the list
element. The themed list has a second `MutationObserver`, a `ResizeObserver` and a
`scroll` listener, which keep the active tab [in view](#tabs-baseline-amendment).

## Composition

- `useGhostTabs` + `useControllableState` for selection.
- `useGhostId` per trigger and panel.
- `useRovingFocus` on `GhostTabsList`.

## Test plan

- **Unit (`GhostTabs.test.ts`):** horizontal/vertical arrows, RTL horizontal,
  Home/End, manual Enter/Space, disabled skip, `aria-controls` / `aria-labelledby`,
  SSR without roving listeners, controlled/uncontrolled selection, and the
  selected tab keeping the stop after focus leaves and the list DOM changes.
- **Browser (`ghost-tabs.spec.ts`):** example gallery keyboard/pointer, Axe zero
  violations, `@component:GhostTabs`.
- **Keyboard (`ghost-tabs-keyboard.spec.ts`, `@cross-browser`):** horizontal
  arrows with wrapping, vertical arrows, Home/End, ignored cross-axis arrows,
  `manual` Enter/Space activation, and the single Tab stop with Shift+Tab back
  to the selected tab, asserting real focus and `aria-selected`. The `GhostTabs`,
  `GhostTabsList`, and `GhostTabsTrigger` manifests map every declared key to
  these tests and the RTL case below.
- **Cross-browser (`rtl-roving.spec.ts`, `@cross-browser`):** RTL layout order,
  mirrored arrows with real focus and `aria-selected`, Home/End, in Chromium,
  Firefox, and WebKit. No engine differences found; focus and ARIA assertions are shared.
- **Themed integration:** themed list, trigger, and content refs reach their
  elements; the themed root forwards `v-model` and `orientation`.
- **Type tests:** optional consumer fixtures when exports stabilize.

## Documentation plan

- `docs/components/tabs.md` with headless and themed examples.
- Registry entries for `tabs/basic`, `tabs/manual`, `tabs/vertical`, `tabs/themed`.
- Playground `TabsReference` section with unique copy.
- Manifests via `pnpm manifests:write`.

## Compatibility and release impact

Additive `minor` Changeset for `@ghostvue/vue` and `@ghostvue/themes`.

## Open architectural questions

None open.

## Control size amendment {#control-size-amendment}

> [!IMPORTANT]
> **Approved 2026-12-03 by @zprue743.** This amendment adds a `size` prop to
> the themed `GhostTabsList`. The [contract
> decision](#control-size-contract-decision) records the chosen options.
> **Target release:** `0.4.0`.

### Why a size option

Themed triggers are one medium control tall (`control.size.md.min`). A tab strip
in a toolbar or compact header beside `size="sm"` buttons and inputs is taller
than its neighbours, and there is no supported way to match them.

The same gap exists on
[`GhostSegmentedControl`](/specs/segmented-control#control-size-amendment),
[`GhostToggleGroup`](/specs/toggle-group#control-size-amendment) and
[`GhostSelectTrigger`](/specs/select#control-size-amendment). Each spec
carries a matching amendment, so all four follow `GhostButton` and `GhostInput`,
which already take `size: 'sm' | 'md' | 'lg'`.

### Public API

Themed `GhostTabsList` in `@ghostvue/themes` only:

| Prop   | Type                   | Default | Contract                                                                                                                                              |
| ------ | ---------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'`  | Every trigger in the list takes height, label size and padding from `control.size.<size>`, matching a `GhostButton` or `GhostInput` of the same size. |

- The union is exported as `GhostTabsListSize`, following `GhostButtonSize` and
  `GhostInputSize`.
- The wrapper renders `data-size="sm"` or `data-size="lg"` on the list and omits
  it for `md`, as `GhostButton` and `GhostInput` do. The wrapper consumes
  `size`, so it never reaches the DOM as a `size` attribute.
- `data-size` on the list is the styling hook. A headless `GhostTabsList` inside
  `.ghost-theme` that sets `data-size` itself gets the same sizing, as with
  `GhostButton`.
- `GhostTabsTrigger` and `GhostTabsContent` take no `size`. Panels keep their
  current padding at every size.
- Headless `@ghostvue/vue` does not change: no prop, type or manifest change.

`GhostTabs` is renderless, so it has no element for `data-size`. Putting `size`
on the list keeps the hook on a real element and needs no new provide/inject.

### Sizing contract

For each size, `S` below means `control.size.<size>`.

- **Height.** Each trigger has `min-block-size: S.min`, so it matches a
  `GhostInput` or `GhostButton` with the same `size` in the same density. The
  [baseline and marker](#tabs-baseline-amendment) are painted inside the
  triggers, so the trigger height is the strip height.
- **Label and padding.** Font size is `S.font`; block and inline padding are
  `S.padding.block` and `S.padding.inline`. The gap between triggers does not
  change.
- **Tokens only.** No recipe sets its own height, padding or pixel value.
  Densities change `S.*` and the control follows.
- **Coarse pointers.** The generated tokens set `sm`, `md` and `lg` to the same
  44px minimum under `(pointer: coarse)` in every density, so `sm` never shrinks
  a touch target.
- **Device scale factor 2.** Triggers have no subtracted minimum, so the
  hairline rounding seen on the segmented control does not apply. The parity
  case still runs at 2x.

### Accessibility

Roles, names, states, keyboard and focus do not change. The trigger is the
activation target and carries the full control height, so `sm` in compact
density (28px) stays above the 24px WCAG 2.2 target-size minimum (2.5.8). Coarse
pointers keep the 44px minimum.

### Implementation acceptance cases {#control-size-acceptance-cases}

1. **Size parity (browser).** A playground fixture renders one row per density
   (`compact`, `comfortable`, `spacious`). Each row holds `GhostButton`,
   `GhostInput` and a horizontal `GhostTabsList` at `sm`, `md` and `lg`. At
   every size and density, each trigger's border-box block size equals the
   `GhostInput` of the same size (difference under 0.5px). One fixture serves
   all four amended components.
2. **Device scale factor 2.** The parity comparison also runs in Chromium at
   `deviceScaleFactor: 2`.
3. **Vertical.** A vertical list at `sm` gives every trigger the `sm` minimum
   height.
4. **Default unchanged.** Omitting `size` renders no `data-size`. (The look of
   `tabs/themed` changed later, with the
   [baseline](#tabs-baseline-amendment).)
5. **Coarse pointer.** With `isMobile` and `hasTouch`, every activation target
   is at least 44px tall at every size.
6. **Wrapper (unit).** `size="sm"` and `size="lg"` render the matching
   `data-size`; `md` and an omitted `size` render none. No `size` attribute
   reaches the DOM. A type test rejects `size="xl"` on `GhostTabsList`.
7. **Manifests and API tables.** A themed `GhostTabsList` manifest,
   `packages/themes/manifests/ghost-tabs-list.manifest.json`, records the prop
   (as `ghost-tabs-content.manifest.json` does for the panel variant), and
   `pnpm docs:api:write` updates the generated API table.

### Documentation plan

- A **Size** section in `docs/components/tabs.md` with one runnable example
  showing a tab strip at `size="sm"` beside a small `GhostButton` and
  `GhostInput`.
- Generated API tables and the themed manifest list the prop.
- A `@ghostvue/themes` Changeset.

### Compatibility

Additive. The default stays `md`. A `size` attribute passed to the themed list
today falls through to its root element and has no effect; after the change it
is a typed prop. Minor Changeset for `@ghostvue/themes`.

### Contract decision {#control-size-contract-decision}

Recorded 2026-12-03. @zprue743 took the recommended option for each question,
and Q1, Q2 and Q4 have the same answer in all four amended specs. Each
question lists the chosen option first and the rejected alternative after it.

1. **Q1 — Where `size` lives.** Chosen: on `GhostTabsList`, since
   `GhostTabs` is renderless and the list is the strip that sits in a toolbar.
   Rejected: on `GhostTabs`, passed to the list and triggers through
   injection.
2. **Q2 — Themed only.** Chosen: `size` belongs to the themed wrappers, as
   for `GhostButton` and `GhostInput`. Headless components stay unstyled and
   `data-size` is the styling hook. Rejected: add `size` to the headless
   props as a data attribute only.
3. **Q3 — Panels.** Chosen: `size` changes triggers only and leaves
   `GhostTabsContent` padding alone. Rejected: scale panel padding with the
   list size.
4. **Q4 — Release and delivery.** Chosen: `0.4.0`, with all four components
   in one implementation change so they share the parity fixture. Rejected:
   one change per component, in the order segmented control, toggle group,
   select trigger, tabs.

## Content variant amendment {#content-variant-amendment}

> [!IMPORTANT]
> **Maintainer decision recorded 2026-12-01; spec amendment approved by
> @zprue743 on 2026-12-03.** Themed `GhostCollapsibleContent` and `GhostTabsContent` take the
> same `variant` prop with the same values. This section records it for
> `GhostTabsContent`; the [collapsible spec](/specs/collapsible#content-variant-amendment) carries the
> matching amendment.

### Why a variant

The themed panel draws an elevation-1 background, a hairline border, a large corner radius, and inset padding. Placed inside another framed surface, such as a `GhostCard` or a code
block, the panel draws a second border and inset padding inside the first.
There is no supported way to turn that frame off.

### Public API

Themed `GhostTabsContent` in `@ghostvue/themes` only:

| Prop      | Type                  | Default    | Contract                                                                                              |
| --------- | --------------------- | ---------- | ----------------------------------------------------------------------------------------------------- |
| `variant` | `'framed' \| 'plain'` | `'framed'` | `framed` is today's panel. `plain` removes the panel's border, corner radius, background and padding. |

- The union is exported as `GhostTabsContentVariant`, following `GhostInlineAlertVariant`
  and `GhostBadgeVariant`.
- The wrapper renders `data-variant="plain"` on the panel and omits
  `data-variant` for `framed`, as `GhostInlineAlert` and `GhostBadge` omit
  their default. The wrapper consumes `variant`, so it never reaches the DOM
  as a `variant` attribute.
- `data-variant="plain"` on the `ghost-tabs-content` panel is the styling hook, under the same
  `.ghost-theme`, `.ghost-themed-scope`, or `[data-themed]` scopes as the
  framed recipe.
- Headless `@ghostvue/vue` does not change: no prop, type, or manifest change.
  `GhostTabs`, `GhostTabsList`, and `GhostTabsTrigger` take no `variant`. Accordion content is out of scope.

### Styling contract

- **Removed by `plain`:** border, border radius, background, and padding on
  the panel.
- **Kept:** text color and type, the top margin that separates the panel from the tab strip, and the `:focus-visible` outline ring. Tabs, the strip, and `data-state` are unchanged.
- **Tokens only.** The plain rules reset properties to `0` or `transparent`
  and add no literal sizes or colors.

### Accessibility and motion

Roles, names, states, keyboard, and focus order do not change. The active panel stays a tab stop (`tabindex="0"`) and draws the same `:focus-visible` ring as the framed panel. Tabs have no panel motion, so there is no motion change.

### Implementation acceptance cases

1. **Wrapper (integration).** Omitting `variant` and `variant="framed"`
   render no `data-variant`; `variant="plain"` renders `data-variant="plain"`;
   no `variant` attribute reaches the DOM.
2. **Computed styles (browser).** In a themed host, the active plain panel has zero border width, zero radius, a transparent background, and zero padding, and draws the focus ring when reached with `Tab`; a framed panel keeps its frame.
3. **Example and baseline.** `tabs/install-commands` shows the plain panel inside a
   `GhostCard` and has visual baselines in light and dark.
4. **Manifests and API tables.** The themed manifest `packages/themes/manifests/ghost-tabs-content.manifest.json` records the
   prop, and `pnpm docs:api:write` updates the table on `docs/components/tabs.md`.

### Compatibility

Additive. The default stays `framed`, so existing panels render as before. A
`variant` attribute passed to the themed panel today falls through to the DOM
and has no effect; after the change it is a typed prop. Minor Changeset for
`@ghostvue/themes`.

## Panel loading amendment {#panel-loading-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in [PR #1212](https://github.com/zprue743/ghostvue/pull/1212). Design approval only. Implemented. One opt-in prop and two guide recipes.

### Why {#panel-loading-why}

Every panel is mounted from the start and hidden while its tab is not selected. That keeps
drafts and scroll positions, but a dashboard with a chart on each tab builds every chart
before the user opens one. A `v-if` on the slot content fixes that and then destroys the
content on the next switch, so each app writes its own "was it opened before" list.

### `lazy` {#tabs-lazy}

| Part               | Prop   | Type      | Default | Contract                                                                              |
| ------------------ | ------ | --------- | ------- | ------------------------------------------------------------------------------------- |
| `GhostTabsContent` | `lazy` | `boolean` | `false` | Creates the panel's slot content when the panel is first selected, and then keeps it. |

```vue
<GhostTabsContent value="usage" lazy>
  <UsageChart />
</GhostTabsContent>
```

- **The panel element is always rendered,** with its `id`, `role`, `aria-labelledby` and
  `hidden`. Only the slot content waits, so `aria-controls` on the tab always has a target.
- **Content appears in the same update as the selection.** There is no empty frame.
- **It is created once.** Later switches only hide and show it, as today. Content is
  destroyed only with the panel itself. Turning `lazy` on later destroys nothing, and
  turning it off creates the content at once.
- **Server rendering** includes the content of the selected panel only.
- **Every selected panel counts,** however it was selected. With automatic activation, arrow
  keys select each tab they pass and create its panel. The guide recommends
  `activation-mode="manual"` for panels that are slow to create or that load data.
- **A form sees only created fields.** A field in a panel that was never opened does not
  exist: a native submit does not send it, and `GhostForm` cannot focus it. Its schema
  still checks the values. Keep `lazy` off for a form split over tabs, or select the tab
  with the first error before focusing.

To destroy the content on every switch, keep `v-if` with the root's slot prop. No prop is
added for it:

```vue
<GhostTabs v-slot="{ modelValue }" default-value="preview">
  <!-- list -->
  <GhostTabsContent value="live">
    <LiveFeed v-if="modelValue === 'live'" />
  </GhostTabsContent>
</GhostTabs>
```

### Guide recipes {#tabs-recipes}

Both were tried in Chromium, Firefox and WebKit with the shipped parts.

**Tabs that open and close.** An editor or terminal strip, built from a `v-for` over ids.

- `Delete` on a focused tab closes it, as the
  [APG tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) describes, and the tab
  has `aria-keyshortcuts="Delete"`. The visible × is a pointer shortcut inside the tab with
  `aria-hidden="true"`, because a button inside a tab is not reachable or valid there. It
  needs `@mousedown.prevent` and `@click.stop`. Without them a press on × first selects the tab
  it is about to close.
- On touch, where a screen reader user has neither the key nor the hidden ×, the panel
  offers an ordinary "Close" button too.
- Closing the selected tab selects the tab that takes its place, or the last one. Closing
  another tab leaves the selection alone.
- Focus moves to the selected tab only if it was in the list or in the closed panel.
- Closing the only tab sets the model to `''` and moves focus to "New tab".
- The "New tab" button sits after the list, not in it.
- The strip stays on one row and scrolls. The themed list brings a tab that was added or
  selected by code into view itself, since the [baseline amendment](#tabs-baseline-amendment).

**Tabs in the address.** A computed model over the route query:

```ts
const tab = computed({
  get: (): string => known(route.query.tab) ?? 'overview',
  set: (value: string) =>
    router.push({ query: { ...route.query, tab: value } }),
})
```

- `known()` returns the value only if it names an enabled tab, so an old link opens the
  default tab instead of no panel.
- The example uses manual activation with `push`: one entry in the history for each tab the
  user opens, and none for tabs passed with the arrow keys. With automatic activation use
  `replace`.
- Selecting the current tab emits nothing, so it adds no entry.

### Not now {#tabs-not-now}

| Request                                   | Why not, and what to use                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A sliding selected indicator              | Tried with CSS anchor positioning and no JavaScript. The indicator lands on the right tab in all three engines, but only Chromium animated a switch in the pinned builds. Measuring the tabs in JavaScript would work everywhere and costs more than the effect is worth. Look again when Firefox and Safari animate it. |
| Turning the arrow-key loop off            | The APG pattern wraps, and nobody has reported a need. A prop named `loop`, as on `GhostToolbar`, can be added later without a break.                                                                                                                                                                                    |
| An `items` shorthand                      | A `v-for` over the parts is as short, keeps slots and types, and needs no second API.                                                                                                                                                                                                                                    |
| Drag to reorder                           | It needs a keyboard alternative, announcements and a drop indicator. The app can already reorder its `v-for` list from a menu on the tab strip, because tabs are tracked by `value`.                                                                                                                                     |
| An overflow menu                          | Tabs moved into a menu stop being tabs for a screen reader. A strip that scrolls keeps them all.                                                                                                                                                                                                                         |
| Focus when a panel's button switches tabs | Hiding a panel that holds focus drops the focus. The app knows whether the new tab, a heading or a field should get it, so it moves focus. The guide says so.                                                                                                                                                            |

The [non-goal](#non-goals) about lazy loading is narrowed: loading data and showing
its pending state stay with the app.

### Tests {#panel-loading-tests}

| Must hold                                            | Broken if                                                        | Evidence                                                                                                            |
| ---------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Without `lazy` nothing changes                       | A panel's child is not mounted at start                          | Vue test that counts mounts; existing tests unchanged                                                               |
| Lazy content is created on first selection and kept  | A second visit mounts again, or typed text is lost               | Vue test: mounts and unmounts over a full cycle, for click, key, `modelValue` and first default                     |
| The panel element and its relationships always exist | `aria-controls` names no element while the panel is unopened     | Vue test and axe on the first render                                                                                |
| The server renders only the selected panel's content | Hydration mismatch, or two contents in the HTML                  | SSR test with `defaultValue`, `modelValue` and neither                                                              |
| Changing `lazy` destroys nothing                     | Opened content remounts                                          | Vue test                                                                                                            |
| Closing tabs keeps a selected tab and focus          | The model names a removed tab, or focus falls to the page        | Browser test of the example: first, middle, last and only tab, selected and not; key, × and the panel's button; axe |
| A tab in the address survives Back and Forward       | The panel and the address differ, or one switch adds two entries | Browser test of the example, with an unknown and a disabled value                                                   |

### Compatibility and size {#panel-loading-compatibility}

A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`. The default keeps today's
behavior. Estimate: about 50 B gzip for `GhostTabsContent`.

## Clearing the selection {#always-selected}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1321](https://github.com/zprue743/ghostvue/pull/1321). Design approval only. It changes no code.

`GhostTabs` does not treat `undefined` as "nothing selected", and this is an
exception to the [shared conventions](../standards/public-api.md#convention-models),
not a gap. Tabs show one of several panels. With none selected the page has an
empty area and no tab that says so. A root without a value therefore selects its
first tab, and a parent that sets `undefined` after a value keeps the last tab and
gets GHOST001, as today.

For sections that can all be closed, use `GhostAccordion` or `GhostCollapsible`.
When there is no tab left to select, set `''`, as the
[closable tabs recipe](#tabs-recipes) does.

## Baseline and marker (approved) {#tabs-baseline-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1457](https://github.com/zprue743/ghostvue/pull/1457). Implemented.
> Where the text above differs, this section replaces it.

The active tab is a raised card and the others are plain text, so the strip has no start and no end.
Vertical labels are centered and start at three different places. At 375px the fourth tab drops to a second
row. This changes the themed recipe.

- **Baseline.** The list has a hairline along its end edge, over its full width. The active tab has a thicker marker on that line
  and medium weight, without a card, border or shadow. Other tabs are muted text with a hover fill.
- **Vertical.** Labels start at one edge. The hairline is on the side of the panel, and the marker sits on it.
- **Height.** Line and marker are painted inside the triggers' height. The [sizing contract](#control-size-amendment) stays true: a trigger is as tall as a
  `GhostInput` and the strip as tall as its triggers. This replaces the sentence "The list has no track or
  border of its own". Acceptance case 4 of that amendment, "Default unchanged", no longer applies to the look of `tabs/themed`.
- **One row.** A horizontal list never wraps. A list that is too long scrolls sideways inside its container, and the page does not. After mounting, and after a change of the active tab,
  that tab is in view. Only the list scrolls for it, never the page. Focus with an arrow key brings a tab into view.
- Weight must not change the width of a tab, so that the strip does not move when the active tab changes.
- The panel variants `plain` and `framed` stay. The marker does not slide.

| Must hold                                                                                      | Would break it                                          | Evidence                                           |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------- |
| Active, hover, focus and disabled can be told apart in light, dark and forced colors           | The marker is a background and is gone in forced colors | Screenshots of the four states                     |
| The size parity test passes unchanged                                                          | The line adds 1px                                       | The existing test                                  |
| At 320px and 375px there is one row, and `End` brings the last tab into view, in LTR and RTL   | The last tab has focus outside the view                 | Browser test                                       |
| With the last of ten tabs active, it is in view after loading and the page is still at the top | `scrollIntoView` moves the page                         | Browser test with the strip below the first screen |
| The focus ring of the first and last tab is not cut off                                        | Half a ring                                             | Screenshot                                         |
| Other tabs keep their place when the active one changes                                        | Medium weight widens the tab                            | Browser test of the boxes                          |

**Compatibility.** Minor for `@ghostvue/themes`. All themed tabs look different. An app that lets tabs
wrap on purpose sets `flex-wrap: wrap` itself.

**Alternative:** a track like the segmented control has. The two would look the same and mean different
things: tabs change a panel, a segmented control changes a value.
