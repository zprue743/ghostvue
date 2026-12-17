---
schemaVersion: 1.0.0
component: GhostToggleGroup
components:
  - GhostToggleGroup
  - GhostToggleGroupItem
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the roving-focus family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-toggle-group.manifest.json
  - packages/vue/manifests/ghost-toggle-group-item.manifest.json
  - packages/themes/manifests/ghost-toggle-group.manifest.json
  - packages/themes/manifests/ghost-toggle-group-item.manifest.json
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
unresolvedQuestions:
  - question: 'A vertical root renders aria-orientation on role="group", which ARIA does not allow (axe aria-allowed-attr, critical). Approved 2026-12-17 as specified here: render data-orientation="horizontal" or "vertical" on the root, drop aria-orientation, and key the themed recipe on data-orientation. Open until the code ships; it is a breaking change to a rendered attribute, allowed at experimental with a Changeset.'
    blocking: false
    reviewer: zprue743
  - question: 'After focus leaves a group, a DOM change inside it (an added or removed item, or a disabled, aria-disabled, hidden, inert, aria-hidden or style change) moves the Tab stop back to the last focused item instead of the primary stop. The primary stop is the intended behavior; the fix belongs in useRovingFocus.'
    blocking: false
    reviewer: zprue743
  - question: 'A single-mode v-model that starts undefined works, but development builds report GHOST001 on the first press because undefined means uncontrolled until the model first holds a value. Keep the warning and document it (current text), or stop reporting the uncontrolled-to-controlled switch for this model?'
    blocking: false
    reviewer: zprue743
---

# GhostToggleGroup specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the roving-focus family, after an independent review of the reconciliation (2026-12-16) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890). The approved
amendment below was approved separately.

> **Amendment (approved 2026-12-03):** a `size` prop on the themed
> `GhostToggleGroup` is recorded in the
> [Control size amendment](#control-size-amendment). The maintainer
> @zprue743 approved the recommended [contract
> decision](#control-size-contract-decision) (Q1–Q4) on 2026-12-03.

## Purpose and user problems

`GhostToggleGroup` groups related on/off toggle buttons so users can choose one
or several options from a small set—table density controls, layout switches,
segmented filters, and formatting toolbars. Applications need **toggle-button**
semantics (`aria-pressed`), not radio-group semantics, so a pressed option can
be toggled off and multiple options can stay on independently when configured.
The component composes `useControllableState`, `useGhostId`, and
`useRovingFocus` for APG-correct keyboard movement, controlled Vue models, and
SSR-safe ids without reimplementing roving tabindex.

## Non-goals

- Exclusive single-choice form controls with radio semantics (`GhostRadioGroup`).
- Arbitrary toolbar composites with menu buttons (`GhostToolbar`,
  `GhostDropdownMenu`).
- Form submission values for the group (toggle buttons are not submitted as a
  group; consumers own form wiring if needed).
- Animated segmented indicators, overflow “more” menus, or drag reordering.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostToggleGroup` (root `role="group"` host with roving focus)
- `GhostToggleGroupItem` (`aria-pressed` toggle control)
- `useGhostToggleGroup` (selection state, registries, toggle helpers)
- Types: `GhostToggleGroupProps`, `GhostToggleGroupItemProps`,
  `GhostToggleGroupExposed`, `GhostToggleGroupItemExposed`,
  `UseGhostToggleGroupOptions`, `UseGhostToggleGroupReturn`,
  `GhostToggleGroupType`, `GhostToggleGroupOrientation`,
  `GhostToggleGroupValue`

Themed exports from `@ghostvue/themes`:

- `GhostToggleGroup`, `GhostToggleGroupItem` (plus re-exported types and styles
  via `default.css`)

### Props and configuration

#### `GhostToggleGroup` (root)

| Prop           | Type                              | Default        | Contract                                                                                                                          |
| -------------- | --------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `type`         | `'single' \| 'multiple'`          | `'single'`     | Single allows zero or one pressed item; multiple allows any subset.                                                               |
| `modelValue`   | `string \| string[] \| undefined` | `undefined`    | Controlled selection. Omit for uncontrolled. Type must match `type`.                                                              |
| `defaultValue` | `string \| string[] \| undefined` | `undefined`    | Initial selection when uncontrolled. Multiple defaults to `[]` when omitted.                                                      |
| `orientation`  | `'horizontal' \| 'vertical'`      | `'horizontal'` | Drives roving arrow keys and the root's orientation hook (see [Semantics and relationships](#semantics-and-relationships)).       |
| `dir`          | `'ltr' \| 'rtl' \| undefined`     | `undefined`    | Explicit text direction for horizontal arrow keys. Consumed as a prop: no `dir` attribute is rendered and layout does not change. |
| `as`           | `string \| Component`             | `'div'`        | Root element hosting items. Must not be interactive itself (not `button`); the root is never focusable.                           |
| `disabled`     | `boolean`                         | `false`        | Disables every item (items still render; items’ own `disabled` also applies). A disabled group has no Tab stop.                   |

#### `GhostToggleGroupItem`

| Prop       | Type                  | Default    | Contract                                                                                                                                                    |
| ---------- | --------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`       | `string \| Component` | `'button'` | Element or component for the control.                                                                                                                       |
| `value`    | `string`              | required   | Stable id for selection and `v-model`.                                                                                                                      |
| `disabled` | `boolean`             | `false`    | Skips roving focus and ignores toggle. Native `disabled` on `<button>`, a `disabled` prop on a component host, and `aria-disabled="true"` on any other tag. |

Native attributes and listeners fall through to each part’s rendered root. The
root always renders `role="group"`. An item's consumer `click` and `keydown`
listeners run before the item's own handling, and calling `preventDefault()` in
one cancels the toggle that event would have made (for `keydown`, on hosts
other than a native `<button>`).

### v-model contracts

`GhostToggleGroup` owns `modelValue` via `useControllableState`:

- When `modelValue` is `undefined` (omitted), internal state starts at
  `defaultValue` when provided.
- In `type="single"` uncontrolled mode without `defaultValue`, no item is
  pressed initially.
- In `type="multiple"` uncontrolled mode without `defaultValue`, internal state
  is `[]`.
- `update:modelValue` emits on every user-driven toggle, in controlled and
  uncontrolled mode. A controlled group does not change until the parent
  applies the emitted value.
- `undefined` means uncontrolled only until `modelValue` first holds a value.
  After that, `undefined` is the controlled empty selection, which is what
  single mode emits when the pressed item is pressed again. A single-mode
  `v-model` whose ref starts `undefined` therefore works, but the group starts
  uncontrolled and development builds report
  [GHOST001](../warnings.md#ghost001) on the first press (see
  [Open architectural questions](#open-architectural-questions)). In multiple
  mode, start the ref at `[]`.
- **Single:** emitted value is `string | undefined` (pressing the active item
  clears selection).
- **Multiple:** emitted value is a new `string[]`. Values already pressed keep
  their order and a newly pressed value is appended, so the order follows
  press order, not registration (DOM) order.
- `value` strings are opaque; duplicates among items are unsupported (last
  registration wins for roving maps).

### Events, callbacks, slots, and exposed methods

- `GhostToggleGroup` emits `update:modelValue` with
  `[value: string | string[] | undefined]`.
- `GhostToggleGroup` default slot holds items (no slot props).
- `GhostToggleGroup` and `GhostToggleGroupItem` expose
  `{ element: HTMLElement | null, focus(), blur() }`. The root's `focus()`
  focuses the primary tab stop (see [Focus behavior](#focus-behavior)) and its
  `blur()` blurs the focused element only when focus is inside the group. Item
  `focus()` does not toggle.

## State model

- **Single:** at most one pressed item; pressing the pressed item clears
  selection (`undefined`).
- **Multiple:** any subset; pressing toggles membership.
- `data-state="on" | "off"` on items mirrors pressed state.
- Group `disabled` prevents all toggles without removing items from the DOM.
- The root renders no `data-state`; group-level disabled is
  `aria-disabled="true"` on the root.

### Loading, empty, disabled, read-only, and error states

Per-item `disabled` and group `disabled` only. No loading or read-only mode.

## Consumer data

The component does not mutate consumer collections. Item labels are slot
content.

## Accessibility contract

Uses [WAI-ARIA toggle button](https://www.w3.org/WAI/ARIA/apg/patterns/button/)
semantics inside a **group**, not `radiogroup` / `radio`.

### Semantics and relationships

- `GhostToggleGroup`: `role="group"`, `aria-disabled="true"` when group
  disabled, `data-part="root"`, class `ghost-toggle-group`,
  `data-ghost-toggle-group`.
- **Orientation hook (intended contract).** The root renders
  `data-orientation="horizontal"` or `data-orientation="vertical"`, always
  present, as `GhostToolbar` and `GhostRadioGroup` do. It renders no
  `aria-orientation`: ARIA does not allow that attribute on `role="group"`, and
  a toggle-button group has no orientation to announce.
- **Orientation hook (shipped today).** The code has not changed yet: a
  vertical root renders `aria-orientation="vertical"`, a horizontal root
  renders neither attribute, and the themed recipe selects the vertical layout
  on `[aria-orientation='vertical']`. See
  [Open architectural questions](#open-architectural-questions).
- `GhostToggleGroupItem`: native `button` (default) with `type="button"`,
  `aria-pressed="true" | "false"`, deterministic `id` from `useGhostId`
  (overridable via `id`), `data-part="item"`, class `ghost-toggle-group-item`,
  `data-ghost-toggle-group`, `data-ghost-toggle-group-value`. An item rendered
  as another tag gets `role="button"`, a managed `tabindex`, and
  `aria-disabled="true"` when disabled.
- Consumers must label the group via `aria-label`, `aria-labelledby`, or visible
  text plus `aria-labelledby`. Each item is named by its visible content or
  `aria-label`.

### Keyboard interaction

Roving among items (`useRovingFocus` on the group root):

| Key          | Orientation | Behavior                           |
| ------------ | ----------- | ---------------------------------- |
| `ArrowRight` | horizontal  | Next enabled item (RTL: previous). |
| `ArrowLeft`  | horizontal  | Previous enabled item (RTL: next). |
| `ArrowDown`  | vertical    | Next enabled item.                 |
| `ArrowUp`    | vertical    | Previous enabled item.             |
| `Home`       | either      | First enabled item.                |
| `End`        | either      | Last enabled item.                 |

Arrows wrap from the last item to the first and back; cross-axis arrows are
ignored. Moving focus never changes pressed state. Arrow, Home, and End
combined with Alt, Ctrl, or Meta, and keys that belong to an IME composition,
are not handled so platform shortcuts keep working. Shift is not treated as a
modifier here: Shift+Arrow moves like the plain arrow.

Horizontal direction is resolved at keydown from attributes only, in this
order:

1. The `dir` prop, when it is `ltr` or `rtl`.
2. The `dir` attribute of the nearest element that has one, starting at the
   root, when that value is `ltr` or `rtl`. Because the `dir` prop is not
   rendered, set `dir` on a wrapper element to change layout and arrow keys
   together.
3. The document element: `rtl` when it has `dir="rtl"`, otherwise `ltr`.

Only the nearest `dir` attribute is consulted. When it is `auto` or invalid,
resolution goes straight to the document element and skips any `rtl` ancestor
further up. CSS `direction` without a `dir` attribute is not read either.
Reading the computed direction is tracked in
[#743](https://github.com/zprue743/ghostvue/issues/743) and is not part of
this contract.

Activation (`GhostToggleGroupItem`):

| Key             | Behavior                                      |
| --------------- | --------------------------------------------- |
| `Space`/`Enter` | Toggles pressed state (native on `<button>`). |
| Click           | Toggles pressed state.                        |

Disabled items are skipped by roving focus and cannot be toggled.

### Focus behavior

- The **primary tab stop** is the first pressed enabled item in registration
  order; if none are pressed, the first enabled item. Other enabled items use
  `tabindex="-1"` (including native `<button>` hosts).
- Arrow keys move focus via `useRovingFocus`. When focus leaves the group, tab
  stops reset to the primary stop so a later `Tab` into the group focuses the
  expected pressed (or first) item, not the last arrow-focused item.
- Tab moves into and out of the group at the primary stop only.
- **Known defect.** After focus leaves the group, a DOM change inside it that
  roving focus observes (an item added or removed, or a `disabled`,
  `aria-disabled`, `hidden`, `inert`, `aria-hidden`, or `style` change on a
  descendant) moves the tab stop back to the last focused item, so the reset
  above does not hold until the next selection change or the next time focus
  leaves the group. The reset is the intended behavior; see
  [Open architectural questions](#open-architectural-questions).

### Assistive technology expectations

Screen readers announce the group label and each item as a toggle button with
pressed state via `aria-pressed`, distinguishing this widget from radio groups
where deselecting the checked option is not allowed.

## Rendering and customization

Stable hooks, following the
[styling hooks contract](../architecture/styling.md#styling-hooks):

- `ghost-toggle-group`, `ghost-toggle-group-item` classes
- `data-part`, `data-state`, `data-ghost-toggle-group`,
  `data-ghost-toggle-group-value`
- `data-orientation` on the root once the orientation change ships (see
  [Semantics and relationships](#semantics-and-relationships)). Until then the
  themed recipe reads `aria-orientation="vertical"`, which is not a supported
  hook for consumer CSS.
- Themed CSS under `.ghost-theme` / `.ghost-themed-scope` using existing
  `--ghost-*` semantic tokens (segmented control appearance)

## Environment behavior

### SSR and hydration

- `useGhostId` supplies deterministic SSR-safe ids.
- `useRovingFocus` attaches listeners only in `onMounted` (no `document` access
  during SSR setup).
- Native `<button>` and component-host items get their `tabindex` when the
  group mounts, so in server HTML every enabled item is a Tab stop until
  hydration. Items rendered as another tag render `tabindex` on the server.

### Mobile and touch

Pointer activation toggles items; no separate gesture model.

## Performance

No document-level listeners. While mounted, each group has `keydown`,
`focusin`, and `focusout` listeners and one `MutationObserver` on the root.

## Composition

- `useGhostToggleGroup` + `useControllableState` for selection.
- `useGhostId` per item (when needed for labeling wiring).
- `useRovingFocus` on `GhostToggleGroup` root.
- Shared tab-stop sync helper modeled on tabs selection tab stops.

## Test plan

- **Unit (`GhostToggleGroup.test.ts`):** single/multiple toggle, deselect in
  single mode, group disabled, item disabled, horizontal/vertical arrows, RTL,
  Home/End, controlled/uncontrolled, `aria-pressed`, SSR without roving listeners.
- **Browser (`ghost-toggle-group.spec.ts`):** example gallery keyboard/pointer,
  Axe zero violations, `@component:GhostToggleGroup`.
- **Cross-browser (`rtl-roving.spec.ts`, `@cross-browser`):** RTL layout order,
  mirrored arrows with real focus while `aria-pressed` only changes on Space, in
  Chromium, Firefox, and WebKit. No engine differences found; focus and ARIA assertions are shared.
- **Keyboard (`ghost-toggle-group-keyboard.spec.ts`, `@cross-browser`):**
  arrows with wrapping, Home/End, Enter/Space in single mode (including
  clearing) and multiple mode, ignored vertical arrows on a horizontal group,
  and the single Tab stop, asserting real focus and `aria-pressed`. The root
  and item manifests map every declared key to these tests and the RTL case.
  Vertical ArrowDown/ArrowUp movement (with wrapping, ignored
  horizontal arrows, and unchanged `aria-pressed`) runs against the test-only
  `/vertical-roving.html` playground fixture, because a registered vertical
  example would fail the example axe scan until the orientation change below
  ships. That change adds a registered vertical example, moves these presses
  to it, and adds axe coverage of a vertical group.
- **Themed integration:** themed root ref reaches group element.
- **Type tests:** consumer fixtures for single vs multiple `v-model` when exports
  stabilize.

## Documentation plan

- `docs/components/toggle-group.md` with headless and themed examples.
- Registry entries for `toggle-group/basic`, `toggle-group/multiple`,
  `toggle-group/themed`.
- Playground `ToggleGroupReference` section with unique copy.
- Manifests via `pnpm manifests:write`.

## Compatibility and release impact

Additive `minor` Changeset for `@ghostvue/vue` and `@ghostvue/themes`.

## Open architectural questions

- **`aria-orientation` on `role="group"` (recommendation recorded, code
  pending).** A vertical root renders `aria-orientation="vertical"`, which
  ARIA 1.2 does not allow on `role="group"` (axe `aria-allowed-attr`,
  critical). The same applies to `GhostSegmentedControl`. Options compared:
  1. **Recommended: `data-orientation`.** Render
     `data-orientation="horizontal" | "vertical"` on the root, always present,
     and stop rendering `aria-orientation`. This is the hook `GhostToolbar`,
     `GhostRadioGroup`, `GhostSeparator`, `GhostSlider`, and `GhostStepper`
     already use, and the one the
     [styling hooks contract](../architecture/styling.md#attribute-contract)
     names for layout axes. Roles, names, pressed state, and keyboard behavior
     do not change, and assistive technology loses nothing because the
     attribute was never valid on a group.
  2. **Rejected: change the role.** `toolbar` allows `aria-orientation` but
     announces a toolbar, and a toggle group placed inside a toolbar (the
     `toggle-group/editor-toolbar` example puts two groups in a
     `role="toolbar"` element) would nest toolbars.
     `radiogroup` and `listbox` need `radio` / `option` children with
     `aria-checked` / `aria-selected`, which removes the toggle-button
     semantics this component exists for (multiple mode, clearing in single
     mode).
  3. **Rejected: leave as is.** Every vertical group fails axe in consumer
     applications, and no registered example can show the vertical layout.

  The change removes a rendered attribute and changes the selector the themed
  recipe uses, so it is breaking for consumer CSS that selects
  `[aria-orientation='vertical']` on this root. The component is
  `experimental`, so the
  [stability policy](../standards/component-stability.md#breaking-changes-before-1-0)
  allows it in any release with a Changeset for `@ghostvue/vue` and
  `@ghostvue/themes` that names the replacement selector. Ship both packages
  in the same release, because an older themed stylesheet would not lay out a
  vertical group rendered by the newer headless component. The attribute was
  never listed in the manifest's `styling` hooks or on the usage page. Until
  the code changes, the shipped behavior under
  [Semantics and relationships](#semantics-and-relationships) applies.
  Non-blocking; recorded in `unresolvedQuestions`.

- **Tab stop after a DOM change (code defect, non-blocking).** The primary
  stop is the intended Tab stop whenever focus is outside the group. Today
  `useRovingFocus` remembers the last focused item and restores it as the stop
  on the next observed DOM change (see [Focus behavior](#focus-behavior)).
  `GhostTabs` and `GhostSegmentedControl` share the defect. The fix is in
  `useRovingFocus`: keep the remembered stop only while focus is inside the
  container. No public API changes.
- **GHOST001 for a single-mode `v-model` that starts empty (non-blocking).**
  See [v-model contracts](#v-model-contracts). The model works; only the
  development warning is in question. Either keep the warning as documented,
  or stop reporting the uncontrolled-to-controlled switch for this model,
  since `undefined` is also its controlled empty value.

## Control size amendment {#control-size-amendment}

> [!IMPORTANT]
> **Approved 2026-12-03 by @zprue743.** This amendment adds a `size` prop to
> the themed `GhostToggleGroup`. The [contract
> decision](#control-size-contract-decision) records the chosen options.
> **Target release:** `0.4.0`.

### Why a size option

The themed track is one medium control tall (`control.size.md.min`). In a
toolbar of `size="sm"` buttons and inputs it is taller than its neighbours, and
there is no supported way to match them. App builders hit this with reaction
toggles under chat messages and with formatting toggles in a compact toolbar.

The same gap exists on
[`GhostSegmentedControl`](/specs/segmented-control#control-size-amendment),
[`GhostTabsList`](/specs/tabs#control-size-amendment) and
[`GhostSelectTrigger`](/specs/select#control-size-amendment). Each spec
carries a matching amendment, so all four follow `GhostButton` and `GhostInput`,
which already take `size: 'sm' | 'md' | 'lg'`.

### Public API

Themed `GhostToggleGroup` in `@ghostvue/themes` only:

| Prop   | Type                   | Default | Contract                                                                                                                           |
| ------ | ---------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'`  | Track height, label size and item padding follow `control.size.<size>`, matching a `GhostButton` or `GhostInput` of the same size. |

- The union is exported as `GhostToggleGroupSize`, following `GhostButtonSize`
  and `GhostInputSize`.
- The wrapper renders `data-size="sm"` or `data-size="lg"` on the root and omits
  it for `md`, as `GhostButton` and `GhostInput` do. The wrapper consumes
  `size`, so it never reaches the DOM as a `size` attribute.
- `data-size` on the root is the styling hook. A headless `GhostToggleGroup`
  inside `.ghost-theme` that sets `data-size` itself gets the same sizing, as
  with `GhostButton`.
- `GhostToggleGroupItem` takes no `size`. Every item in a track uses the root
  size.
- Headless `@ghostvue/vue` does not change: no prop, type or manifest change.

### Sizing contract

For each size, `S` below means `control.size.<size>`.

- **Height (fine pointers, horizontal).** The root's border-box block size
  equals `S.min`, the same as a `GhostInput` with the same `size` in the same
  density. This holds at device scale factor 1 and 2. Labels that wrap may still
  grow the track, as today.
- **Label and padding.** Label font size is `S.font`. Item inline padding is
  `S.padding.inline`. The track's inset and border do not change with size.
- **Tokens only.** No recipe sets its own height, padding or pixel value.
  Densities change `S.*` and the control follows.
- **Vertical.** Each item keeps the current per-item minimum rule, computed from
  `S.min` instead of `control.size.md.min`.
- **Coarse pointers.** Each item still takes the whole control height as its
  minimum, read from `S.min`. The generated tokens set `sm`, `md` and `lg` to
  the same 44px minimum under `(pointer: coarse)` in every density, so `sm`
  never shrinks a touch target.
- **Device scale factor 2.** The current item minimum is the control size less
  twice the track inset and twice `--ghost-border-hairline-width`. At device
  scale factor 2 that token resolves to `0.5px`, but Chromium computes the
  track's `border-top-width` as `1px`. Measured on the playground example
  `toggle-group/themed`: the track is 36px at 1x and 37px at 2x, beside a 36px
  `control.size.md.min`. The size guarantee above must hold at 2x, so it cannot
  depend on that subtraction for the horizontal track. One way is to give the
  track `min-block-size: S.min` with `box-sizing: border-box` and let items
  stretch to fill it. The implementation chooses the mechanism; the
  [acceptance cases](#control-size-acceptance-cases) fix the outcome.

### Accessibility

Roles, names, states, keyboard and focus do not change. The item is the
activation target and is shorter than the track by the inset and border. At `sm`
in compact density (28px control, 4px inset) a horizontal item is about 18px
tall. This is the same situation as `md` in compact density today (about 22px).
WCAG 2.2 target size (2.5.8) is met through its spacing exception: only the
track's own inset lies above and below a horizontal item, and items are wider
than 24px. An acceptance case checks this geometry. Coarse pointers keep the
44px minimum.

### Implementation acceptance cases {#control-size-acceptance-cases}

1. **Size parity (browser).** A playground fixture renders one row per density
   (`compact`, `comfortable`, `spacious`). Each row holds `GhostButton`,
   `GhostInput` and `GhostToggleGroup` at `sm`, `md` and `lg`. At every size and
   density, the root's border-box block size equals the `GhostInput` of the same
   size (difference under 0.5px). One fixture serves all four amended
   components.
2. **Device scale factor 2.** The parity comparison also runs in Chromium at
   `deviceScaleFactor: 2` for the horizontal track at every size.
3. **Target geometry.** At `sm` in compact density, a horizontal item is wider
   than 24px and only the track's inset lies above and below it.
4. **Default unchanged.** Omitting `size` renders no `data-size`. At device
   scale factor 1 the `toggle-group/themed` example renders as it does today.
5. **Coarse pointer.** With `isMobile` and `hasTouch`, every activation target
   is at least 44px tall at every size.
6. **Wrapper (unit).** `size="sm"` and `size="lg"` render the matching
   `data-size`; `md` and an omitted `size` render none. No `size` attribute
   reaches the DOM. A type test rejects `size="xl"` on `GhostToggleGroup`.
7. **Manifests and API tables.** `pnpm manifests:write` records the prop in
   `packages/themes/manifests/ghost-toggle-group.manifest.json`, and
   `pnpm docs:api:write` updates the generated API table.

### Documentation plan

- A **Size** section in `docs/components/toggle-group.md` with one runnable
  example showing a toggle group at `size="sm"` beside a small `GhostButton` and
  `GhostInput`.
- Generated API tables and the themed manifest list the prop.
- A `@ghostvue/themes` Changeset.

### Compatibility

Additive. The default stays `md`. A `size` attribute passed today falls through
to the root `div` and has no effect; after the change it is a typed prop. At
device scale factor 2 in Chromium, a default `md` track becomes 1px shorter
(37px to 36px), which is the fix the size guarantee requires. Minor Changeset
for `@ghostvue/themes`.

### Contract decision {#control-size-contract-decision}

Recorded 2026-12-03. @zprue743 took the recommended option for each question,
and Q1, Q2 and Q4 have the same answer in all four amended specs. Each
question lists the chosen option first and the rejected alternative after it.

1. **Q1 — Where `size` lives.** Chosen: on the root only. Items take no
   `size`, so one track never mixes heights.
2. **Q2 — Themed only.** Chosen: `size` belongs to the themed wrappers, as
   for `GhostButton` and `GhostInput`. Headless components stay unstyled and
   `data-size` is the styling hook. Rejected: add `size` to the headless
   props as a data attribute only.
3. **Q3 — The 2x guarantee.** Chosen: guarantee equal heights with
   `GhostInput` at device scale factor 1 and 2, and accept the 1px change to the
   default `md` track at 2x in Chromium. Rejected: guarantee 1x only and
   track the 2x difference separately.
4. **Q4 — Release and delivery.** Chosen: `0.4.0`, with all four components
   in one implementation change so they share the parity fixture. Rejected:
   one change per component, in the order segmented control, toggle group,
   select trigger, tabs.
