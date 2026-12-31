---
schemaVersion: 1.0.0
component: GhostSegmentedControl
components:
  - GhostSegmentedControl
  - GhostSegmentedControlItem
  - GhostSegmentedControlIndicator
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the roving-focus family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1211: https://github.com/zprue743/ghostvue/pull/1211. Design approval only. On 2026-12-31 zprue743 approved the amendment for whole words, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-segmented-control.manifest.json
  - packages/vue/manifests/ghost-segmented-control-item.manifest.json
  - packages/vue/manifests/ghost-segmented-control-indicator.manifest.json
  - packages/themes/manifests/ghost-segmented-control.manifest.json
  - packages/themes/manifests/ghost-segmented-control-item.manifest.json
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

# GhostSegmentedControl specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the roving-focus family, after an independent review of the reconciliation (2026-12-16) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890). The approved
amendment below was approved separately.

> **Amendment (approved 2026-12-03):** a `size` prop on the themed
> `GhostSegmentedControl` is recorded in the
> [Control size amendment](#control-size-amendment). The maintainer
> @zprue743 approved the recommended [contract
> decision](#control-size-contract-decision) (Q1–Q4) on 2026-12-03.

> **Amendment (approved 2026-12-25, implemented):** a `v-model` that starts
> `undefined` no longer reports GHOST001 on the first selection. See the [shared
> rule](../architecture/component-state.md#empty-v-model).

> **Amendment (approved 2026-12-26, implemented):** the type of `v-model` follows the values
> in use, and the highlight slides on a spring. See [Model types and
> motion](#segmented-control-amendment), which wins where it differs.

> **Amendment (approved 2026-12-31 for 0.12.0, implemented in
> [PR #1466](https://github.com/zprue743/ghostvue/pull/1466)):** labels break between words only. See
> [Whole words in a narrow control](#whole-words-amendment).

## Purpose and user problems

`GhostSegmentedControl` is a **styled single-select** control for switching
views, layout modes, or filters where one segment is visually active—a
segmented bar with a sliding selection indicator. It reuses
`GhostToggleGroup` / `useGhostToggleGroup` toggle-button semantics
(`aria-pressed`, roving focus) rather than radio semantics, because the same
headless model already powers toolbar toggles and only needs a different chrome.

Consumers get equal-width segments, a theme token–driven sliding thumb, and
`prefers-reduced-motion` support without wiring layout measurements.

## Non-goals

- Multiple independent selections (`type="multiple"`). Use `GhostToggleGroup`.
- Radio / form submission semantics (`GhostRadioGroup`).
- Per-segment unequal widths driven by `getBoundingClientRect` or other
  post-layout reads (equal `1/n` segments only; see
  [Sizing](#sizing)).
- Overflow menus, drag reorder, or icons-only segments without visible labels.
- Changing `GhostToggleGroup` public props or behavior.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostSegmentedControl` (root `role="group"` with sliding `data-part="indicator"`)
- `GhostSegmentedControlItem` (`aria-pressed` segment)
- `GhostSegmentedControlIndicator` is internal: the root renders it as the
  sliding `data-part="indicator"`. It has a manifest but is not exported, so
  consumers never render it directly.
- `useGhostSegmentedControl` (single-mode toggle group + indicator indices)
- Types: `GhostSegmentedControlProps`, `GhostSegmentedControlItemProps`,
  `GhostSegmentedControlExposed`, `GhostSegmentedControlItemExposed`,
  `GhostSegmentedControlValue`, `GhostSegmentedControlOrientation`,
  `UseGhostSegmentedControlOptions`, `UseGhostSegmentedControlReturn`

Themed exports from `@ghostvue/themes`:

- `GhostSegmentedControl`, `GhostSegmentedControlItem` (plus types and styles
  via `default.css`)

### Props and configuration

#### `GhostSegmentedControl` (root)

| Prop           | Type                          | Default        | Contract                                                                                                                                             |
| -------------- | ----------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`   | `string \| undefined`         | `undefined`    | Controlled selection. Omit for uncontrolled. Nothing is selected until a value is supplied.                                                          |
| `defaultValue` | `string \| undefined`         | `undefined`    | Initial selection when uncontrolled.                                                                                                                 |
| `orientation`  | `'horizontal' \| 'vertical'`  | `'horizontal'` | Roving arrows, the root's orientation hook (see [Semantics and relationships](#semantics-and-relationships)), and the themed indicator's slide axis. |
| `dir`          | `'ltr' \| 'rtl' \| undefined` | `undefined`    | Explicit text direction for horizontal arrow keys. Consumed as a prop: no `dir` attribute is rendered and layout does not change.                    |
| `as`           | `string \| Component`         | `'div'`        | Root host; must not be interactive.                                                                                                                  |
| `disabled`     | `boolean`                     | `false`        | Disables every item. A disabled control has no Tab stop, unless it [scrolls](#whole-words-amendment).                                                |
| `deselectable` | `boolean`                     | `false`        | When false, pressing the active segment keeps it pressed (typical view switching).                                                                   |

#### `GhostSegmentedControlItem`

Same contract as `GhostToggleGroupItem`: `as` (default `'button'`), required
`value`, optional `disabled`.

Native attributes fall through to each part’s rendered root.

### v-model contracts

`modelValue` is `string | undefined`. Behavior follows single-mode
`useGhostToggleGroup` except when `deselectable` is `false`: activating the
selected segment emits nothing and keeps it selected.

- `update:modelValue` emits on every user-driven selection change, in
  controlled and uncontrolled mode. A controlled control does not change until
  the parent applies the emitted value.
- The control never selects a segment on its own. Without `modelValue` or
  `defaultValue` no segment is pressed and the indicator is hidden
  (`data-indicator-visible="false"`), so supply an initial value for a view
  switcher.
- As in `GhostToggleGroup`, `undefined` means uncontrolled only until
  `modelValue` first holds a value. A `v-model` whose ref starts `undefined`
  works, and the first selection makes the control controlled without a warning
  (see the [shared rule](../architecture/component-state.md#empty-v-model)).

### Events, callbacks, slots, and exposed methods

- Emits `update:modelValue` with `[value: string | undefined]`.
- Default slot holds items (no slot props).
- Root and items expose `{ element, focus(), blur() }`. The root's `focus()`
  focuses the Tab-stop segment (the selected enabled segment, else the first
  enabled one) and its `blur()` blurs the focused element only when focus is
  inside the control. Item `focus()` does not select.

## State model

- At most one pressed item (`aria-pressed="true"`).
- `data-state="on" | "off"` on items.
- The indicator element carries two CSS variables as inline style, computed
  from item order and the model value (never from layout):
  `--ghost-segmented-item-count` (at least `1`) and
  `--ghost-segmented-selected-index` (zero-based; `-1` when none selected).
  They are set on the indicator, not on the root, so only the indicator and
  its descendants can read them.
- Item order is registration order during server rendering and is reconciled
  to DOM order after mount and after each update, so inserting or reordering
  segments keeps the index correct.
- Sliding `data-part="indicator"` is present in SSR markup; position uses those
  variables only. `data-indicator-visible="true" | "false"` on the indicator
  says whether a segment is selected.
- The root renders no `data-state`; group-level disabled is
  `aria-disabled="true"` on the root.

### Loading, empty, disabled, read-only, and error states

Group and per-item `disabled` only.

## Consumer data

The component does not mutate consumer collections. Labels are slot content.

## Accessibility contract

[WAI-ARIA toggle button](https://www.w3.org/WAI/ARIA/apg/patterns/button/) in a
**group**, matching `GhostToggleGroup` single mode.

### Semantics and relationships

- Root: `role="group"`, `aria-disabled="true"` when disabled,
  `data-part="root"`, class `ghost-segmented-control`,
  `data-ghost-segmented-control`.
- **Orientation hook.** The root renders `data-orientation="horizontal"` or
  `data-orientation="vertical"`, always present, as `GhostToolbar` and
  `GhostRadioGroup` do. It renders no `aria-orientation`: ARIA does not allow
  that attribute on `role="group"` (axe `aria-allowed-attr`, critical). The
  [toggle group spec](/specs/toggle-group#semantics-and-relationships)
  records why the role stays `group`; the same reasoning applies here.
- Indicator: `data-part="indicator"`, `aria-hidden="true"`, not focusable. The
  root renders it after the items; it is not a separate public component.
- Item: native `button` default, `type="button"`, `aria-pressed`, `useGhostId`,
  `data-part="item"`, class `ghost-segmented-control-item`,
  `data-ghost-segmented-control`, `data-ghost-segmented-control-value`.
- Group label via `aria-label` or `aria-labelledby`.

### Keyboard interaction

Roving (`useRovingFocus` on the root) follows the `GhostToggleGroup` table:
ArrowRight / ArrowLeft move to the next / previous enabled segment in a
horizontal control (mirrored in RTL), ArrowDown / ArrowUp do so in a vertical
control, arrows wrap at both ends, Home / End move to the first / last enabled
segment, and cross-axis arrows are ignored. Moving focus never changes the
selection. Disabled segments are skipped. Direction follows the shared
[text direction rule](../architecture/focus.md#text-direction), as in
[`GhostToggleGroup`](/specs/toggle-group#keyboard-interaction): the `dir` prop
when it is `ltr` or `rtl`, else the computed CSS `direction` of the root, read
at keydown.

Activation (`GhostSegmentedControlItem`):

| Key             | Behavior                                                                                                                            |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `Enter`/`Space` | Selects the focused segment (native on `<button>`). Without `deselectable` the selected segment stays selected; with it, it clears. |
| Click           | Same as Enter/Space.                                                                                                                |
| `Tab`           | Enters at the selected enabled segment (else the first enabled one) and leaves in one press.                                        |

### Focus behavior

Same primary tab stop rules as `GhostToggleGroup` via
`applyToggleGroupSelectionTabStops`: the selected enabled segment is the Tab
stop, else the first enabled one, and the stop returns there when focus leaves
the control. The reset holds when the DOM inside the control changes while
focus is outside it (a segment added or removed, or a `disabled`,
`aria-disabled`, `hidden`, `inert`, `aria-hidden`, or `style` change on a
descendant): `useRovingFocus` keeps its remembered stop only while focus is
inside the container or while that stop still holds `tabindex="0"`.

### Assistive technology expectations

Toggle buttons with pressed state—not radios.

## Rendering and customization

- Classes: `ghost-segmented-control`, `ghost-segmented-control-item`,
  `ghost-segmented-control-indicator`
- Attributes: `data-ghost-segmented-control`, `data-ghost-segmented-control-value`,
  `data-part`, `data-state`, `data-indicator-visible` on the indicator
- `data-orientation="horizontal" | "vertical"` on the root (see
  [Semantics and relationships](#semantics-and-relationships)). The themed
  recipe keys the vertical layout, the horizontal item minimum, and both
  indicator axes on it.
- Themed CSS under `.ghost-theme` using `--ghost-*` tokens; indicator motion uses
  `--ghost-motion-*` with `@media (prefers-reduced-motion: reduce)` snapping
  position without transition.

### Sizing

The indicator is positioned as an equal `1/n` fraction of the padded track, so
the themed layout must give every segment exactly `1/n` of the track width (or
height when vertical). The supported sizing contract:

- **Default:** the root is an `inline-grid` of `minmax(0, 1fr)` columns. It
  sizes to content, and every column takes the widest label's width.
- **Full width:** set `display: grid` (or a definite `width`) on the root; the
  columns stay equal across the container.
- **Constrained width:** label text wraps inside each segment so the indicator
  covers the text while the tracks stay equal.
- **Flex override (compatibility):** a root overridden to block-level `display: flex`
  (which fills its container) or given an explicit width keeps equal segments
  through the items' `flex: 1 1 0` and `min-width: 0` fallback. A shrink-to-fit
  `inline-flex` root can make long labels wrap even when the container has
  space for a wider control.
- **Vertical:** controls stack equal `minmax(0, 1fr)` rows at `max-content`
  width. Every row takes the tallest label's height, so rows stay equal when a
  constrained width makes one label wrap. A vertical root overridden to
  `display: flex` uses `flex-direction: column`, and its rows stay equal only
  while every label has the same height (for example, single-line labels). A
  column flex root has no definite height to split, so each row takes its own
  label's height. A `min-height: 0` reset would collapse auto-height roots
  instead, so it is not applied. Keep the default grid when vertical labels can
  wrap.

## Environment behavior

### SSR and hydration

- Item count and selected index come from registration order and model value only.
- No `window` / `document` layout reads during SSR setup for indicator position.
- Indicator markup is identical server and client for the same props/state.
- `useRovingFocus` attaches listeners in `onMounted` only (inherited pattern).
- Native `<button>` and component-host segments get their `tabindex` when the
  control mounts, so in server HTML every enabled segment is a Tab stop until
  hydration.

### Mobile and touch

Pointer toggles segments; equal-width `1/n` targets per [Sizing](#sizing).

## Performance

One passive indicator element; roving listeners on the group root while mounted.

## Composition

- `useGhostSegmentedControl` delegates to `useGhostToggleGroup` with
  `type: 'single'`.
- `useGhostId`, `useRovingFocus`, `applyToggleGroupSelectionTabStops`.
- No changes to `GhostToggleGroup.vue` or its exported props.

## Test plan

- **Unit (`GhostSegmentedControl.test.ts`):** selection, `deselectable`,
  disabled, roving keys, controlled/uncontrolled, indicator CSS variables,
  `aria-pressed`, SSR HTML includes indicator variables.
- **SSR hydration:** `expectSsrHydration` with default selection and ids.
- **Browser (`ghost-segmented-control.spec.ts`):** pointer/keyboard, Axe,
  `@component:GhostSegmentedControl`. Geometry checks assert the indicator
  matches the selected segment for unequal labels (docs home) and that a
  full-width `display: flex` override (`popover/share-settings`, in
  `docs-popover-showcase.spec.ts`) keeps every segment at `1/n` of the track.
  A vertical sizing check keeps rows equal under the indicator for a
  narrow-width grid with one wrapping label, and for a `display: flex`
  override with single-line labels.
  The RTL indicator alignment and mirrored
  roving case is tagged `@cross-browser` and also runs in Firefox and WebKit.
- **Keyboard (`ghost-segmented-control-keyboard.spec.ts`, `@cross-browser`):**
  horizontal arrows with wrapping, Home/End, Enter/Space selection (the
  selected segment stays selected without `deselectable`), ignored vertical
  arrows on a horizontal control, and the single Tab stop, asserting real
  focus and `aria-pressed`. The root manifest maps every declared key to these
  tests and the RTL case. Vertical ArrowDown/ArrowUp movement (with
  wrapping, ignored horizontal arrows, and unchanged `aria-pressed`) and an
  axe scan run on the registered `segmented-control/vertical` example, which
  the vertical sizing check above also uses.
- **Unit Tab stop after a DOM change:** reset the stop by moving focus out,
  change an observed attribute inside the control, and assert the selected
  segment keeps the stop.
- **Themed integration:** themed wrapper ref reaches root.
- **Visual:** `segmented-control/themed` and `segmented-control/vertical` in
  `examples-visual` via `pnpm test:visual:docker`.

## Documentation plan

- `docs/components/segmented-control.md` with examples.
- Registry: `segmented-control/basic`, `segmented-control/themed`,
  `segmented-control/vertical`.
- Playground `SegmentedControlReference`.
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
because an older themed stylesheet does not lay out a vertical control
rendered by the newer headless component.

## Open architectural questions

None open.

## Control size amendment {#control-size-amendment}

> [!IMPORTANT]
> **Approved 2026-12-03 by @zprue743.** This amendment adds a `size` prop to
> the themed `GhostSegmentedControl`. The [contract
> decision](#control-size-contract-decision) records the chosen options.
> **Target release:** `0.4.0`.

### Why a size option

The themed track is one medium control tall (`control.size.md.min`). In a
toolbar of `size="sm"` buttons and inputs it is taller than its neighbours, and
there is no supported way to match them. App builders hit this in a toolbar, in
reaction toggles under chat messages, and in a compact Light/Dark switch in a
header.

The same gap exists on
[`GhostToggleGroup`](/specs/toggle-group#control-size-amendment),
[`GhostTabsList`](/specs/tabs#control-size-amendment) and
[`GhostSelectTrigger`](/specs/select#control-size-amendment). Each spec
carries a matching amendment, so all four follow `GhostButton` and `GhostInput`,
which already take `size: 'sm' | 'md' | 'lg'`.

### Public API

Themed `GhostSegmentedControl` in `@ghostvue/themes` only:

| Prop   | Type                   | Default | Contract                                                                                                                              |
| ------ | ---------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'`  | Track height, label size and segment padding follow `control.size.<size>`, matching a `GhostButton` or `GhostInput` of the same size. |

- The union is exported as `GhostSegmentedControlSize`, following
  `GhostButtonSize` and `GhostInputSize`.
- The wrapper renders `data-size="sm"` or `data-size="lg"` on the root and omits
  it for `md`, as `GhostButton` and `GhostInput` do. The wrapper consumes
  `size`, so it never reaches the DOM as a `size` attribute.
- `data-size` on the root is the styling hook. A headless
  `GhostSegmentedControl` inside `.ghost-theme` that sets `data-size` itself
  gets the same sizing, as with `GhostButton`.
- `GhostSegmentedControlItem` takes no `size`. Every segment in a track uses the
  root size.
- Headless `@ghostvue/vue` does not change: no prop, type or manifest change.

### Sizing contract

For each size, `S` below means `control.size.<size>`.

- **Height (fine pointers, horizontal).** The root's border-box block size
  equals `S.min`, the same as a `GhostInput` with the same `size` in the same
  density. This holds at device scale factor 1 and 2. Labels that wrap may still
  grow the track, as today.
- **Label and padding.** Label font size is `S.font`. Segment inline padding is
  `S.padding.inline`. The track's inset and border do not change with size, so
  the indicator geometry does not change.
- **Tokens only.** No recipe sets its own height, padding or pixel value.
  Densities change `S.*` and the control follows.
- **Vertical.** Each segment keeps the current per-segment minimum rule,
  computed from `S.min` instead of `control.size.md.min`.
- **Coarse pointers.** Each segment still takes the whole control height as its
  minimum, read from `S.min`. The generated tokens set `sm`, `md` and `lg` to
  the same 44px minimum under `(pointer: coarse)` in every density, so `sm`
  never shrinks a touch target.
- **Device scale factor 2.** The current segment minimum is the control size
  less twice the track inset and twice `--ghost-border-hairline-width`. At
  device scale factor 2 that token resolves to `0.5px`, but Chromium computes
  the track's `border-top-width` as `1px`. Measured on the playground example
  `segmented-control/themed`: the track is 36px at 1x and 37px at 2x, beside a
  36px `control.size.md.min`. The size guarantee above must hold at 2x, so it
  cannot depend on that subtraction for the horizontal track. One way is to give
  the track `min-block-size: S.min` with `box-sizing: border-box` and let
  segments stretch to fill it. The implementation chooses the mechanism; the
  [acceptance cases](#control-size-acceptance-cases) fix the outcome.

### Accessibility

Roles, names, states, keyboard and focus do not change. The segment is the
activation target and is shorter than the track by the inset and border. At `sm`
in compact density (28px control, 4px inset) a horizontal segment is about 18px
tall. This is the same situation as `md` in compact density today (about 22px).
WCAG 2.2 target size (2.5.8) is met through its spacing exception: only the
track's own inset lies above and below a horizontal segment, and segments are
wider than 24px. An acceptance case checks this geometry. Coarse pointers keep
the 44px minimum.

### Implementation acceptance cases {#control-size-acceptance-cases}

1. **Size parity (browser).** A playground fixture renders one row per density
   (`compact`, `comfortable`, `spacious`). Each row holds `GhostButton`,
   `GhostInput` and `GhostSegmentedControl` at `sm`, `md` and `lg`. At every
   size and density, the root's border-box block size equals the `GhostInput` of
   the same size (difference under 0.5px). One fixture serves all four amended
   components.
2. **Device scale factor 2.** The parity comparison also runs in Chromium at
   `deviceScaleFactor: 2` for the horizontal track at every size.
3. **Target geometry.** At `sm` in compact density, a horizontal segment is
   wider than 24px and only the track's inset lies above and below it.
4. **Indicator.** At `sm` and `lg` the indicator still matches the selected
   segment, using the existing geometry check for unequal labels.
5. **Default unchanged.** Omitting `size` renders no `data-size`. At device
   scale factor 1 the `segmented-control/themed` visual snapshot does not
   change.
6. **Coarse pointer.** With `isMobile` and `hasTouch`, every activation target
   is at least 44px tall at every size.
7. **Wrapper (unit).** `size="sm"` and `size="lg"` render the matching
   `data-size`; `md` and an omitted `size` render none. No `size` attribute
   reaches the DOM. A type test rejects `size="xl"` on `GhostSegmentedControl`.
8. **Manifests and API tables.** `pnpm manifests:write` records the prop in
   `packages/themes/manifests/ghost-segmented-control.manifest.json`, and
   `pnpm docs:api:write` updates the generated API table.

### Documentation plan

- A **Size** section in `docs/components/segmented-control.md` with one runnable
  example showing a segmented control at `size="sm"` beside a small
  `GhostButton` and `GhostInput`.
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

1. **Q1 — Where `size` lives.** Chosen: on the root only. Segments take no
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

## Model types and motion (approved) {#segmented-control-amendment}

> **Approved by zprue743 on 2026-12-26 for `0.9.0`** in
> [PR #1211](https://github.com/zprue743/ghostvue/pull/1211), and implemented. Where the
> text above differs, this section replaces it.

### Model types {#segmented-control-model-types}

`update:modelValue` is typed `string | undefined`, although `undefined` is only sent with
`deselectable`. Under `strictTemplates` the most ordinary use does not compile: a `v-model` on
`ref<string>('week')`, or on `ref<'day' | 'week'>('day')`.

```ts
/** Value emitted by `update:modelValue` for a GhostSegmentedControl. */
export type GhostSegmentedControlModelValue<
  Value extends string = string,
  Deselect extends boolean = false,
> = Deselect extends true ? Value | undefined : Value
```

| Template                                       | Emitted type                              |
| ---------------------------------------------- | ----------------------------------------- |
| `<GhostSegmentedControl v-model="period">`     | The type of `period`, without `undefined` |
| The same with `deselectable`                   | The same type or `undefined`              |
| A `deselectable` that is only known at runtime | The same type or `undefined`              |

- `Value` is taken from the bound model, as in
  [`GhostToggleGroup`](/specs/toggle-group#toggle-group-model-types-contract), with the same
  limit: an item's `value` is not checked against it.
- `modelValue` still accepts `undefined`, so a ref that starts empty compiles.
  `defaultValue` stays `string | undefined` and takes no part in the inference: with
  `default-value="day"` alone the payload is a `string`, not `'day'`.
  `useGhostSegmentedControl` keeps its wide types.
- Nothing changes at runtime. A prototype of these types compiled the cases below with
  `vue-tsc`.

### The highlight {#segmented-control-spring}

The highlight already slides between segments, with a fixed fast curve. Switch, checkbox, dialog
and drawer move on the theme's springs since the [spring motion
work](../themes/motion.md).

- The themed highlight moves on `--ghost-motion-spring-gentle` for its settle duration, on
  both axes. Everything else about it stays: the position from the two CSS variables, no
  layout reads, no movement on first render, and an immediate change with reduced motion.
- It is the gentle spring because the others overshoot. Measured in Chromium on a 400px control
  with four segments, from the first to the last: the snappy spring carries the highlight 20px
  past the end of the track, the gentle one never leaves it. It covers 90% of the way in about
  245ms, compared with about 75ms today.
- Without a selection the highlight is `display: none`, not transparent. Today the first
  choice makes it appear outside the track and slide in, which a slower motion would make
  plain to see. It then appears in place.
- Its width, or height when vertical, moves on the same spring. Today it jumps when a
  segment is added or removed while the position still slides, which puts it past the end of
  the track for a moment.
- Selection, focus and `aria-pressed` change at once and do not wait for the motion.

### Not added {#segmented-control-not-added}

| Request                            | Why not                                                                                                                              |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Segments of different widths       | The highlight would have to measure the page. Equal widths are an approved decision of this component; `GhostTabs` fits long labels. |
| A highlight for `GhostToggleGroup` | Several items can be on at once, so there is no single place for it.                                                                 |

### Tests {#segmented-control-amendment-tests}

| Must hold                                                                           | Broken if                                   | Evidence                                                                                                                                           |
| ----------------------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ref<string>`, `ref<'day' \| 'week'>` and refs with `undefined` compile             | Any of them needs a cast                    | `ModelNarrowing.vue`, headless and themed, with a row for `default-value` alone                                                                    |
| A ref without `undefined` is an error with `deselectable`, and `ref<number>` always | It compiles                                 | The same file, expected errors                                                                                                                     |
| The highlight ends on the selected segment                                          | It is off after a resize, reorder or insert | Browser: keys and pointer, then resize, reorder and insert, LTR, RTL and vertical                                                                  |
| It stays inside the track on the way                                                | Its edge passes the track's                 | Browser: both edges during the slide from first to last, from no selection to the first, and while segments are removed with the last one selected |
| Reduced motion moves it at once                                                     | It slides                                   | Browser with reduced motion                                                                                                                        |
| It adds no Tab stop and no state of its own                                         | Tab reaches it, or it is announced          | Existing tests, unchanged                                                                                                                          |

### Compatibility {#segmented-control-amendment-compatibility}

- A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`. Size: none for the types and a
  few bytes of CSS.
- A generic component is typed as a function, so `InstanceType<typeof
GhostSegmentedControl>` stops resolving for the headless export, as it did for
  `GhostSlider`. `GhostSegmentedControlExposed` replaces it. The Changeset says so.

### Approved decisions {#segmented-control-amendment-decisions}

1. Narrow the emitted type by the bound model and `deselectable`.
2. Move the highlight on the gentle spring.

## Whole words in a narrow control (approved) {#whole-words-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1457](https://github.com/zprue743/ghostvue/pull/1457). Implemented in
> [PR #1466](https://github.com/zprue743/ghostvue/pull/1466).
> Where the text above differs, this section replaces it.
> The rule for the Tab stop of a disabled control was added in PR #1466 and is approved
> with its merge.

In a 243px track a segment is 78px wide, and "Requests" is shown as "Reques" and "ts".
Equal segments and `overflow-wrap: anywhere` cause it. This replaces "Constrained width"
in the layout rules for the themed recipe.

- A label wraps between words, never inside a word.
- A word that is wider than its segment first takes the segment's inline padding, down to
  `space.inset.2xs` on each side.
- If the widest word still does not fit, every segment becomes as wide as that word needs and the
  control scrolls sideways inside its container. The page does not scroll. The checked
  segment is in view after mounting, and a segment that gets focus scrolls into view.
- A control that scrolls adds no Tab stop to its segments. When every segment
  is disabled, the scrolling control itself is the Tab stop and the arrow keys scroll it, so
  that every label can be read with the keyboard.
- All segments stay equally wide, because the indicator moves over equal tracks.
- `GhostToggleGroup` breaks between words only, too.

| Must hold                                                                                | Would break it                                  | Evidence                                                    |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------- |
| No word of the themed examples is broken at 320px and 375px, at each size and density    | "Reques" on one line and "ts" on the next       | Browser test on the line boxes of each word. It fails today |
| The indicator covers the checked segment while the control scrolls, both ways and in RTL | The indicator stays behind after a scroll       | Browser test of both boxes                                  |
| At 200% text size every label can be read                                                | The last label is cut off and cannot be reached | Browser test at a doubled root font size                    |
| The focus ring is not cut off by the scrolling box                                       | Half a ring at the first segment                | Screenshot in light, dark and forced colors                 |

**Compatibility.** Minor for `@ghostvue/themes`. Controls that fit look as they do today.

**Alternative:** stack the segments when they don't fit. The control then changes its
height with the width of the page, and with it everything below.
