---
schemaVersion: 1.0.0
component: GhostCheckbox
components:
  - GhostCheckbox
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the form controls family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1211: https://github.com/zprue743/ghostvue/pull/1211. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-checkbox.manifest.json
  - packages/themes/manifests/ghost-checkbox.manifest.json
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

# GhostCheckbox specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the form controls family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

> **Amendment** ([approved
> 2026-12-25](https://github.com/zprue743/ghostvue/pull/1092) by @zprue743,
> implemented): the painted box [shrinks while pressed and springs
> back](#rendering-and-customization) as the check lands, and the mixed bar
> grows from its center.

> **Amendment (approved 2026-12-26, not implemented yet):** an indicator slot was reviewed and is not
> added. See [Custom marks](#checkbox-custom-marks).

## Purpose and user problems

`GhostCheckbox` is a binary (and optionally mixed) choice control. It is the
row-selection and select-all primitive DataTable will compose, and the ordinary
form checkbox for settings, filters, and consent.

Sighted users see checked, unchecked, or mixed. Assistive technology encounters
a native checkbox with those same states. Keyboard, focus, form submission,
label association, and disabled behavior stay native.

The immediate consumers are a single labeled checkbox, an unlabeled checkbox
named with `aria-label` (row selection), and a parent checkbox whose mixed
state the consumer computes from children (select-all). DataTable-specific
selection orchestration stays with DataTable.

## Non-goals

- It is not a switch. [`GhostSwitch`](/specs/switch) is a separate binary
  control with its own APG pattern. This component does not share a toggle primitive, a
  base checkbox, or a `useGhostToggle` helper with Switch.
- It is not Field. `GhostField` owns label, description, error, and control
  id wiring; its `GhostFieldControl` slot props spread onto the checkbox.
  Without Field, consumers use a native `<label>` (wrapping or `for`/`id`)
  and native `aria-*` fallthrough.
- It does not orchestrate multi-row selection, select-all, or "some selected"
  derivation. Those are DataTable responsibilities. This component only
  renders and emits a single control's checked and mixed states.
- It does not implement array `v-model` or `true-value` / `false-value`. Each
  standalone instance is one boolean. Groups with a `string[]` model are
  [`GhostCheckboxGroup`](/specs/checkbox-group): inside one, a checkbox with a
  string `value` is a member whose checked state comes from the group, and the
  group's `disabled` also disables it.
- It is not a tri-state machine that cycles mixed → checked → unchecked on
  its own. Mixed is a consumer-owned display state. Activation always yields a
  boolean `checked` following native HTML.
- The unstyled component ships no visual styles. Size, tone, checkmark, and
  target sizing belong to the consumer or the themed wrapper.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostCheckbox` / `useGhostCheckbox`:

| Prop            | Type      | Default     | Contract                                                                                                                                                         |
| --------------- | --------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`    | `boolean` | `undefined` | Controlled checked state. `undefined` is uncontrolled; `false` is a defined unchecked value. Never `'indeterminate'`.                                            |
| `defaultValue`  | `boolean` | `false`     | Initial unchecked/checked value when `modelValue` is `undefined`. Later changes are ignored.                                                                     |
| `indeterminate` | `boolean` | `false`     | Mixed visual and AT state. Consumer-owned; not part of the v-model. Applied through the DOM `indeterminate` property, which HTML cannot express as an attribute. |
| `disabled`      | `boolean` | `false`     | Native disabled semantics: no activation, no sequential focus, excluded from submission.                                                                         |

```ts
type GhostCheckboxDataState = 'checked' | 'indeterminate'
```

`GhostCheckboxDataState` is the `data-state` value. The attribute is omitted
while the checkbox is unchecked and not mixed.

`type` is always `"checkbox"`. It is not a prop. `checked` is not a prop or
fallthrough attribute: the model owns that state, so a competing `checked`
attribute cannot fight `:checked`. Native input attributes otherwise included
in the public type (`name`, `value`, `form`, `required`, `autofocus`, `id`,
`aria-*`, event listeners) fall through to the root `<input>`. The one key
the SFC consumes is `invalid`: `GhostFieldControl` slot props include it, it is
not an HTML attribute, and the slot's `aria-invalid` already carries the state.
Omitting `type` and `checked` is a type-level guard: nothing strips them at
runtime, and a fallthrough attribute wins over the component's own binding of
the same name, so untyped callers must not pass them. Consumer `class`,
`style`, and listeners merge with the component's. Inside a
[`GhostCheckboxGroup`](/specs/checkbox-group), a member also ignores `form`
and takes the group's `name`.

Named ESM exports: `GhostCheckbox`, `useGhostCheckbox`, and the types
`GhostCheckboxProps`, `GhostCheckboxExposed`, `GhostCheckboxDataState`,
`GhostCheckboxRootProps`, and `UseGhostCheckboxOptions`. Headless behavior
lives in the composable; the SFC is a thin unstyled `<input type="checkbox">`
that spreads `rootProps`.

`useGhostCheckbox` returns `isChecked` (writable), `isDisabled`,
`isIndeterminate`, `rootProps`, and `applyFormReset`. Two behaviors live in
the SFC, not the composable: writing the DOM `indeterminate` property after
render, and listening for the owner form's `reset`. A composable caller who
needs them sets `element.indeterminate` and calls `applyFormReset()` from its
own `reset` listener (pass `element` so the reset can restore the native box).

`useControllableState` owns `modelValue` / `defaultValue` per
[component-state.md](../architecture/component-state.md). `useGhostId` is
unused: generating an id the consumer cannot see would not help wrapping
labels. Pass `id` as a native attribute, or let `GhostFieldControl` supply
it, when a `for` association needs it.

Themed `@ghostvue/themes` `GhostCheckbox` wraps the unstyled component and
adds visual props. Same behavioral props and v-model; these exist only on
the themed wrapper:

| Prop   | Type                                | Default    | Contract                                                                   |
| ------ | ----------------------------------- | ---------- | -------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'`              | `'md'`     | Control size. Maps to existing `data-size` used by `GhostButton`.          |
| `tone` | `'accent' \| 'neutral' \| 'danger'` | `'accent'` | Semantic color intent. Maps to existing `data-tone` used by `GhostButton`. |

The themed wrapper sets matching `data-size` and `data-tone` on the inner
input. Defaults omit the attribute so CSS can treat a missing hook as the
default. It also wraps the input in `.ghost-themed-scope` (`display: contents`)
so default CSS can style that instance without forcing every `.ghost-checkbox`
on the page.

### Why a native checkbox, not `role="checkbox"`

The APG [Checkbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/)
documents both a native `<input type="checkbox">` and an ARIA `role="checkbox"`
widget. This component uses the native element:

- **Keyboard.** `Space` toggles. `Enter` does not (it submits a form). A
  `role="checkbox"` host would have to reimplement that and keep it from
  colliding with buttons.
- **Forms.** `name`, `value`, `checked`, `required`, and `form` already
  participate in native submission. Mixed state is not submitted; the
  `checked` boolean is. A `div` would need a hidden input or Form-Associated
  Custom Element to match.
- **Labels.** Wrapping `<label>` and `for`/`id` already name the control.
  `role="checkbox"` needs an explicit accessible name and `tabindex`.
- **Disabled.** Native `disabled` removes sequential focus and activation.
  ARIA `aria-disabled` would keep the widget focusable unless we also
  manage `tabindex`.
- **Mixed.** The DOM `indeterminate` property is what browsers and AT already
  map to mixed. `aria-checked="mixed"` on a native checkbox is ignored
  ([ARIA in HTML](https://www.w3.org/TR/html-aria/)); on a `role="checkbox"`
  host it would be required.

A custom `role="checkbox"` is justified when the visual cannot be an `<input>`.
The themed recipe styles the native input with `appearance: none` and
pseudo-elements, so that exception does not apply.

### v-model contracts

| Role    | Prop         | Emit                | Uncontrolled initial |
| ------- | ------------ | ------------------- | -------------------- |
| Checked | `modelValue` | `update:modelValue` | `defaultValue`       |

The value is always `boolean`. Mixed is not a third model value.

- **Uncontrolled:** `modelValue` is `undefined`. The composable seeds from
  `defaultValue` (default `false`) and writes local state on activation.
- **Controlled:** `modelValue` is `true` or `false`. Activation emits
  `update:modelValue` with the native post-click `checked`. If the parent
  ignores the emit, the getter still returns the prop and `:checked`
  restores the DOM. Same timing as `useControllableState` / `defineModel`:
  skip when `Object.is(current, next)`, write local state only when
  uncontrolled, emit before the setter returns.
- **Switching** controlled ↔ uncontrolled after setup is unsupported
  ([GHOST001](../warnings.md#ghost001)).

`indeterminate` is not a v-model. The parent that computes mixed (select-all)
passes it as a prop and recomputes it when selection changes. Native click
clears the DOM property; if the prop is still `true`, the component writes
it back after render so controlled mixed does not flash off unless the
parent updates.

Activation from mixed follows native HTML: the browser toggles `checked`
from its current boolean (usually `false` when mixed) and sets
`indeterminate` to `false` in the DOM. The emit is that new boolean. Typical
select-all therefore starts mixed with `modelValue === false` and becomes
checked (`true`) on click. If a consumer sets both `modelValue` and
`indeterminate` true, native click unchecks. That is native behavior, not a
library cycle.

**Reset baseline and form reset** follow the same GhostVue policy as
[GhostInput](/specs/input#v-model-contracts): captured `defaultValue`
baseline (not live native defaults), reset requests that baseline rather than
the displayed `modelValue`, parent authority with deferred DOM restore
(including `indeterminate` when applicable), a task after the full `reset`
dispatch, and no-op on late cancel.

### Events, callbacks, slots, and exposed methods

No default slot: native `<input>` is void. Labels wrap the component or use
`for`/`id`. No named slots. No component-specific events other than
`update:modelValue`; native listeners such as `@change` and `@click` attach
to the input and receive the native event.

A component template ref exposes:

- `element: HTMLInputElement | null`
- `focus(options?: FocusOptions): void`
- `blur(): void`

The methods are no-ops before mount or after unmount. Consumers should not
depend on any markup beyond the root input (the themed wrapper's extra span
is not a public layout surface).

## State model

Three check states plus disabled:

| `indeterminate` | `checked` (`modelValue` / internal) | `data-state`    | Native DOM                                     |
| --------------- | ----------------------------------- | --------------- | ---------------------------------------------- |
| `false`         | `false`                             | omitted         | `checked === false`, `indeterminate === false` |
| `false`         | `true`                              | `checked`       | `checked === true`, `indeterminate === false`  |
| `true`          | `true` or `false`                   | `indeterminate` | `indeterminate === true` (visual mixed wins)   |

Disabled is the native attribute. It composes with any check state.
`data-state` reports the check triad only; native `disabled` is already
sufficient for unavailability (ADR 0004). Mixed wins `data-state` over
checked because that is what AT and the visual communicate.

### Loading, empty, disabled, read-only, and error states

Disabled uses native `disabled`. There is no loading, read-only, or error
state. Native checkbox `readonly` does not prevent toggling in browsers;
inventing a library read-only would be a new contract. Validation
presentation belongs to Field.

An unlabeled checkbox is permitted only when `aria-label`,
`aria-labelledby`, or a wrapping / `for` label gives it an accessible name.
Empty is otherwise a name failure, not a component state.

### Async behavior

The component performs no asynchronous work. Mixed and checked are
synchronous consumer state.

## Consumer data

The component accepts no collection, no row objects, and no selection
adapter. It does not mutate consumer-owned arrays or row records. The parent
writes its own model when it handles `update:modelValue`.

## Accessibility contract

### Semantics and relationships

The root is always a native `<input type="checkbox">`. It has implicit
`role="checkbox"`. The component never sets `role` or `aria-checked`:
native `checked` and `indeterminate` already expose checked / mixed, and
`aria-checked` on this element is not used ([ARIA in HTML](https://www.w3.org/TR/html-aria/)).

Accessible name comes from:

- a wrapping `<label>`
- `<label for>` matching a fallthrough `id`
- `aria-label` or `aria-labelledby` fallthrough

`GhostField` is not required. With Field, `aria-describedby` and
`aria-invalid` come from the `GhostFieldControl` slot props; without it, they
fall through like any other ARIA attribute.

Disabled uses native `disabled`, not `aria-disabled`. Mixed is the DOM
property, not `aria-checked="mixed"`.

### Keyboard interaction

Enabled checkboxes use native platform behavior:

| Key     | Behavior                                                              |
| ------- | --------------------------------------------------------------------- |
| `Space` | Toggle checked. Follows the native mixed rule above.                  |
| `Enter` | Does not toggle. In a form, submits (platform / user-agent behavior). |

Disabled checkboxes cannot be activated and are not in sequential tab
order. The component does not listen for keys; it does not reimplement
`Space`.

### Focus behavior

Enabled checkboxes participate in the document's native tab order and use
consumer-supplied (or themed) focus styling. Disabled checkboxes do not
receive sequential focus. The exposed methods delegate to the native
element and do not restore or trap focus. There is no roving tabindex;
a select-all plus row checkboxes are sibling tab stops unless a parent
widget (DataTable) introduces one later.

### Assistive technology expectations

Assistive technology encounters an ordinary named checkbox. Mixed is
announced as mixed / indeterminate from the DOM property after mount.
The component does not use a live region; selection-count announcements
belong to DataTable.

## Rendering and customization

Attribute fallthrough is the customization API for the unstyled component.
It renders exactly one native `<input>` and no wrappers.

Stable styling hooks follow ADR 0004 and the existing `data-part` /
`data-state` vocabulary. They are not a new styling-hooks contract:

- class `ghost-checkbox`
- `data-part="root"` on the input
- `data-state="checked"` while checked and not mixed
- `data-state="indeterminate"` while mixed
- omitted `data-state` while unchecked and not mixed

Consumers may also set `data-size` and `data-tone` on the unstyled input
when they style it themselves. The themed wrapper sets those from visual
props.

Recipe CSS applies under `.ghost-theme` or `.ghost-themed-scope`, so a
headless `GhostCheckbox` on the same page stays unstyled when the
stylesheet is loaded. Token values inherit from the nearest `.ghost-theme`
/ `[data-ghost-theme]`. There is no `pt` passthrough object.

Themed visual values use existing semantic tokens only (no per-component
tokens):

- `--ghost-action-primary-*` / `--ghost-action-neutral-*` /
  `--ghost-action-danger-*` for tone
- `--ghost-action-disabled-*` for unavailable
- `--ghost-control-size-*-min` for the hit target
- `--ghost-action-icon-size` for the painted box
- `--ghost-radius-sm` for the box corner (`--ghost-action-radius` is
  sized for buttons and would pill a 1.1em box)
- `--ghost-border-hairline-width` for the box stroke
- `--ghost-state-layer-*` for hover / press
- `--ghost-focus-ring-*` for `:focus-visible`
- `--ghost-action-duration` / `--ghost-motion-easing-standard` for color
  transitions and for the press
- `--ghost-motion-scale` for the pressed box: five times its change, so 80% at
  the default 96%, because a box this small hides a smaller one. Only the
  painted box scales; the hit target and its neighbors stay still
- `--ghost-motion-spring-bouncy` and its settle duration for the release, and
  `--ghost-motion-spring-snappy` for the mixed bar. Nothing animates on first
  render, and reduced motion removes the scale and both springs

Forced colors map the box to `ButtonFace` / `ButtonText` / `GrayText` and
keep the checkmark as `ButtonText`. Coarse pointers pick up the existing
`--ghost-control-size-*-min` floor from the token pipeline; this
component does not add a second touch-target rule.

## Environment behavior

### SSR and hydration

Checked and disabled serialize as HTML attributes from props. Mixed cannot:
`indeterminate` is a DOM property, not a content attribute. SSR markup
still sets `data-state="indeterminate"` so CSS can paint mixed before
hydration. After mount, an effect writes `element.indeterminate`. That
write is not in the HTML, so it does not mismatch hydration.

Setup does not read browser globals during render. The exposed element is
`null` until mount.

### Mobile and touch

Native pointer and touch activation are preserved. Wrapping labels enlarge
the target. The themed wrapper sizes the input to the control-size tokens
(and therefore to the coarse-pointer floor). Applications remain
responsible for adequate targets in unlabeled, headless use.

## Performance

Rendering and state derivation are constant-time. The ongoing work is a
post-flush effect that writes `indeterminate` onto the host element when the
prop, the checked state, or the element changes, and one bubble-phase `reset`
listener on `document` per mounted instance for
[form reset](#v-model-contracts), removed on unmount. No observers or
registries.

## Composition

`useGhostCheckbox` owns controlled/uncontrolled checked state,
`indeterminate` as a separate flag, disabled, and `data-part` / `data-state`
bindings. Unstyled `GhostCheckbox` spreads those onto a native checkbox and
syncs the DOM property. Themed `GhostCheckbox` wraps that component.
Behavior stays in `packages/vue` because its component, v-model,
attribute-fallthrough, and template ref contracts are Vue-specific. No
framework-neutral core abstraction is needed.

Do not extract a shared toggle helper for Switch. Duplication of
`useControllableState` wiring is cheaper than a premature abstraction.

The machine-readable contracts are
`packages/vue/manifests/ghost-checkbox.manifest.json` and
`packages/themes/manifests/ghost-checkbox.manifest.json`.

## Test plan

- Vue tests cover defaults (unchecked, not mixed), controlled and
  uncontrolled `v-model`, `defaultValue` seed, `indeterminate` DOM property
  and `data-state`, mixed + checked overlap, disabled activation and focus,
  native attribute / listener fallthrough (`id`, `name`, `value`, `form`,
  `aria-label`, `@change`), exposed refs, SSR markup (checked / disabled /
  `data-state="indeterminate"` without a content `indeterminate`
  attribute), and `data-part` / `data-state`.
- Composable tests cover the check triad, disabled, and the emit timing of
  `useControllableState` (no emit on unchanged assignment; controlled does
  not write local state).
- Compile-time tests cover native attribute types on `GhostCheckboxProps`
  (including that `type` / `checked` are not competing props) and the
  exposed ref contract.
- Browser tests cover `Space` toggle, `Enter` not toggling outside submit
  (`checkbox.spec.ts`, mapped to both keys in the manifest),
  wrapping label and `for`/`id` naming, form participation, mixed
  select-all display, disabled, themed size/tone hooks, the press and release
  with pointer and keyboard, no motion on first render, and an axe scan of
  pages that use the component.
- No framework-neutral unit tests: the component owns no core logic.
- Visual baselines: registered examples, via the existing examples visual
  suite.

## Documentation plan

Publish `docs/components/checkbox.md` with an API reference, a labeled
basic example, the composable path, themed size/tone, controlled mixed
(select-all illustration, not DataTable), disabled, unlabeled
`aria-label`, form/`name`, ref, styling hooks, and accessibility / SSR
guidance including why mixed is a prop rather than a model value. Mirror
the same examples in the playground.

## Compatibility and release impact

Additive; minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. The
public contract comprises the behavioral props, `useGhostCheckbox`, boolean
`v-model`, `indeterminate` as a non-model prop, single-root attribute
fallthrough, exposed refs, `ghost-checkbox` / `data-part` / `data-state`,
and the themed visual props plus CSS custom properties.

Future changes require compatibility review even when prop names are
unchanged: folding mixed into `modelValue`, generating ids, adding a label
slot, changing activation from mixed, wrapping the input, or changing the
styling hooks.

## Open architectural questions

None blocking.

- **Styling hooks.** This component uses existing `data-part` /
  `data-state` plus Button's `data-size` / `data-tone`. It does not
  introduce a parallel hooks contract.
- **Field.** `GhostField` wires label, description, and error through
  `GhostFieldControl` slot props. Native label / `id` / `aria-*` passthrough
  remains the standalone contract.
- **Switch.** No shared toggle abstraction with `GhostSwitch`.
- **Checkbox groups / array v-model.** Provided by `GhostCheckboxGroup`; a
  standalone checkbox stays one boolean.
- **useGhostId.** Unused here. The helper's docs example remains valid;
  Field or a later labeled checkbox API can adopt it without a breaking
  change to this control.

## Custom marks (approved) {#checkbox-custom-marks}

> **Approved by zprue743 on 2026-12-26 for `0.9.0`** in
> [PR #1211](https://github.com/zprue743/ghostvue/pull/1211), and not implemented yet. Design
> approval only. Everything above describes what ships today.

This records a decision against new API. The request was a slot for the mark, with the checked
and mixed state.

- **There is nowhere to put a slot.** The component is one native `<input>`, which cannot have
  children. A slot would need a wrapper and a second element for the mark. Labels, `class`, refs
  and the row selection of tables all rely on the single element.
- **A different mark is a matter of CSS today.** The state is on the element as
  `data-state="checked"` and `data-state="indeterminate"`, and a class on the checkbox can
  draw any mark in `::before`. Inside `.ghost-theme` the theme's own `::before` applies as
  well, also to the `GhostCheckbox` from `@ghostvue/vue`. It has no class specificity, so a
  class wins, but the example must reset its `content`, `background` and `border`, also in
  forced colors. The guide gets this example, with focus and disabled.
- **A richer choice has a component.** [`GhostCheckboxCard`](/specs/choice-card) takes any
  content around the checkbox.

The private `--_ghost-checkbox-*` properties of the theme stay private.

| Must hold                                                               | Broken if                                                 | Evidence                                                                     |
| ----------------------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------- |
| The example's mark is right when unchecked, checked, mixed and disabled | Mixed looks checked, or a state vanishes in forced colors | Browser and visual baselines on the example, with and without the theme, axe |
| The checkbox stays one native input                                     | A wrapper appears                                         | Existing tests, unchanged                                                    |

No Changeset and no size. Approved decision: no slot, one guide example.
