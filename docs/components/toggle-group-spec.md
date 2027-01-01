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
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the roving-focus family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1211: https://github.com/zprue743/ghostvue/pull/1211. Design approval only. On 2026-12-31 zprue743 approved the pressed item in forced colors amendment, as written in PR #1472: https://github.com/zprue743/ghostvue/pull/1472. Design approval only; not merge approval of any implementation.'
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
unresolvedQuestions: []
---

# GhostToggleGroup specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the roving-focus family, after an independent review of the reconciliation (2026-12-16) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890). The approved
amendment below was approved separately.

> **Amendment (approved 2026-12-03):** a `size` prop on the themed
> `GhostToggleGroup` is recorded in the
> [Control size amendment](#control-size-amendment). The maintainer
> @zprue743 approved the recommended [contract
> decision](#control-size-contract-decision) (Q1–Q4) on 2026-12-03.

> **Amendment (approved 2026-12-25, implemented):** a `v-model` that starts
> `undefined` no longer reports GHOST001 on the first selection. See the [shared
> rule](../architecture/component-state.md#empty-v-model).

> **Amendment (approved 2026-12-26, implemented):** the type of `v-model` follows `type` and
> the values in use. See [Model types](#toggle-group-model-types).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** a filled pressed item in forced colors. See
> [Pressed item in forced colors](#forced-pressed-amendment).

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
  `v-model` whose ref starts `undefined` therefore works: the group starts
  uncontrolled and becomes controlled on the first press, without a warning
  (see the [shared rule](../architecture/component-state.md#empty-v-model)). In
  multiple mode, start the ref at `[]`.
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
- **Orientation hook.** The root renders `data-orientation="horizontal"` or
  `data-orientation="vertical"`, always present, as `GhostToolbar` and
  `GhostRadioGroup` do. It renders no `aria-orientation`: ARIA does not allow
  that attribute on `role="group"` (axe `aria-allowed-attr`, critical), and a
  toggle-button group has no orientation to announce. The role stays `group`:
  `toolbar` allows `aria-orientation` but would nest toolbars when a group
  sits in one (as in `toggle-group/editor-toolbar`), and `radiogroup` or
  `listbox` would need `radio` / `option` children, which removes the
  toggle-button semantics (multiple mode, clearing in single mode).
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

Horizontal direction follows the shared
[text direction rule](../architecture/focus.md#text-direction):

1. The `dir` prop, when it is `ltr` or `rtl`.
2. Otherwise the computed CSS `direction` of the root, read at keydown. That covers
   a `dir` attribute on any ancestor, `dir="auto"`, and CSS `direction` alone.
   Because the `dir` prop is not rendered, set `dir` on a wrapper element to
   change layout and arrow keys together.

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
- The reset holds when the DOM inside the group changes while focus is
  outside it (an item added or removed, or a `disabled`, `aria-disabled`,
  `hidden`, `inert`, `aria-hidden`, or `style` change on a descendant):
  `useRovingFocus` keeps its remembered stop only while focus is inside the
  container or while that stop still holds `tabindex="0"`.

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
- `data-orientation="horizontal" | "vertical"` on the root (see
  [Semantics and relationships](#semantics-and-relationships)). The themed
  recipe keys the vertical layout on it.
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
  horizontal arrows, and unchanged `aria-pressed`) and an axe scan run on the
  registered `toggle-group/vertical` example.
- **Unit Tab stop after a DOM change:** reset the stop by moving focus out,
  change an observed attribute inside the group, and assert the primary stop
  keeps it.
- **Themed integration:** themed root ref reaches group element.
- **Type tests:** consumer fixtures for single vs multiple `v-model` when exports
  stabilize.

## Documentation plan

- `docs/components/toggle-group.md` with headless and themed examples.
- Registry entries for `toggle-group/basic`, `toggle-group/multiple`,
  `toggle-group/themed`, `toggle-group/vertical`.
- Playground `ToggleGroupReference` section with unique copy.
- Manifests via `pnpm manifests:write`.

## Compatibility and release impact

Additive `minor` Changeset for `@ghostvue/vue` and `@ghostvue/themes`.

The orientation hook moved from `aria-orientation="vertical"` (vertical roots
only) to `data-orientation` on every root. That is breaking for consumer CSS
that selected `[aria-orientation='vertical']` on this root; select
`[data-orientation='vertical']` instead. The component is `experimental`, so
the
[stability policy](../standards/component-stability.md#breaking-changes-before-1-0)
allows it with a Changeset for `@ghostvue/vue` and `@ghostvue/themes` that
names the replacement selector. Ship both packages in the same release,
because an older themed stylesheet does not lay out a vertical group rendered
by the newer headless component.

## Open architectural questions

None. Whether a single-mode `v-model` that starts empty should report GHOST001
is answered by the [shared
rule](../architecture/component-state.md#empty-v-model): it does not.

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

## Model types (approved) {#toggle-group-model-types}

> **Approved by zprue743 on 2026-12-26 for `0.9.0`** in
> [PR #1211](https://github.com/zprue743/ghostvue/pull/1211), and implemented. Where the
> text above differs, this section replaces it.

Types only. Nothing changes at runtime.

### Problem {#toggle-group-model-types-problem}

`update:modelValue` is typed `string | string[] | undefined` in both modes. Under
`strictTemplates` a `v-model` on a `ref<string[]>` with `type="multiple"` does not compile, and
neither does one on a `ref<string | undefined>` in single mode. These are the two ordinary uses.

### Contract {#toggle-group-model-types-contract}

As for [`GhostTree`](/specs/tree#tree-model-types), the emitted type follows the props:

```ts
/** Value emitted by `update:modelValue` for a GhostToggleGroup. */
export type GhostToggleGroupModelValue<
  Type extends GhostToggleGroupType = 'single',
  Value extends string = string,
> = Type extends 'multiple' ? Value[] : Value | undefined
```

| Template                                             | Emitted type                             |
| ---------------------------------------------------- | ---------------------------------------- |
| `<GhostToggleGroup v-model="align">`                 | `string \| undefined`                    |
| `<GhostToggleGroup v-model="marks" type="multiple">` | `string[]`                               |
| The same with refs of `'left' \| 'right'`            | `'left' \| 'right'` in place of `string` |
| A `type` that is only known at runtime               | The union of both                        |

- **Mode.** This is sound: single mode emits one string or `undefined`, and multiple mode
  always a new array.
- **Values.** `Value` is taken from the bound model, as
  [`GhostCheckboxGroup`](/specs/checkbox-group) does with `TValue`. An item's `value` is not
  checked against it, because an item cannot see the type of its group. An item with a value
  outside the union compiles and emits that value.
- A single model must allow `undefined`, because pressing the pressed item clears it. A
  `ref<string>` is still an error, now with a message about `undefined` alone.
- `modelValue` keeps accepting `GhostToggleGroupValue`, and readonly arrays in addition, so
  a wide ref still compiles. `defaultValue` accepts the same and takes no part in the
  inference: with `default-value="left"` alone the payload is a `string`, not `'left'`.
  `useGhostToggleGroup` keeps its wide types.
- `type` stays the only name for the mode. The [shared
  conventions](../standards/public-api.md#convention-selection) list it as an exception, and an
  alias would give one state two props.

A prototype of these types compiled the rows of the test table below with `vue-tsc`.

### Tests {#toggle-group-model-types-tests}

Rows in `ModelNarrowing.vue`, for the headless and the themed export:

| Must compile                                                                     | Must be an error                                        |
| -------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `ref<string \| undefined>` and a union of names with `undefined`, in single mode | `ref<'left' \| 'right'>` in single mode, no `undefined` |
| `ref<string[]>` and an array of a union, with `type="multiple"`                  | `ref<string \| undefined>` with `type="multiple"`       |
| `ref<GhostToggleGroupValue>` in every mode, also with `type` from a variable     | `ref<number>` in every mode                             |
| `default-value="left"` with a handler that compares the payload to `'right'`     |                                                         |

### Compatibility {#toggle-group-model-types-compatibility}

- A minor Changeset for both packages. Size: none.
- Code that casts the payload keeps compiling.
- A generic component is typed as a function, so `InstanceType<typeof GhostToggleGroup>`
  stops resolving for the headless export, as it did for `GhostSlider`.
  `GhostToggleGroupExposed` replaces it. The Changeset says so.

### Approved decisions {#toggle-group-model-types-decisions}

1. Narrow the emitted type by `type` and by the values of the bound model.
2. Add no alias for `type`.

## Pressed item in forced colors (approved) {#forced-pressed-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1472](https://github.com/zprue743/ghostvue/pull/1472), and
> implemented in PR [#PRNUM](https://github.com/zprue743/ghostvue/pull/PRNUM).
> Where the text above differs, this section replaces it.

In forced colors a pressed item differs from the others only by the color of its border.

- It has a `Highlight` fill with `HighlightText` for text and icon, as the chosen segment of
  [`GhostSegmentedControl`](/specs/segmented-control) has. A disabled pressed item is filled with `GrayText`.
- The focus ring stays visible beside the fill.
- Nothing changes without forced colors.

| Must hold                                                    | Would break it                | Evidence                                                                            |
| ------------------------------------------------------------ | ----------------------------- | ----------------------------------------------------------------------------------- |
| Pressed, not pressed, focused and disabled can be told apart | Only the border color changes | Forced colors screenshot of the four states, and the existing test for chosen items |

**Compatibility.** Minor for `@ghostvue/themes`.
