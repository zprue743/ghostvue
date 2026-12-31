---
schemaVersion: 1.0.0
component: GhostInput
components:
  - GhostInput
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the form controls family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the composition amendment (one fix, no new props) on 2026-12-25 as written in PR #1109: https://github.com/zprue743/ghostvue/pull/1109. Design approval only; not merge approval of any implementation. On 2026-12-30 zprue743 approved the date field amendment, as written in PR #1437: https://github.com/zprue743/ghostvue/pull/1437. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-input.manifest.json
  - packages/themes/manifests/ghost-input.manifest.json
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

# GhostInput specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the form controls family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

> **Amendment (approved 2026-12-25):** a fix for typing with an input
> method when the app changes the text, and the reasons for adding no clear button,
> counter, spinner or mask. See [Composition and extras](#input-composition-amendment).
> The typing fix and the two new guide examples are implemented.

> **Amendment (approved 2026-12-30 for 0.12.0, implemented):** `type="date"`, the device's own date field. See
> [The device's own date field](#input-date-amendment).

## Purpose and user problems

`GhostInput` is the foundational single-line text control. It keeps native
`<input>` and form behavior while standardizing controlled Vue model updates
and the disabled, readonly, invalid, and required states.

The immediate consumers are DataTable surfaces: global search, column filters,
and editable text values. The same primitive covers ordinary form fields with
`GhostField`, whose `GhostFieldControl` slot props spread onto it. Without
Field, consumers wire labels and descriptions with native `id` / `aria-*`
fallthrough.

## Non-goals

- It is not a multiline editor. [`GhostTextarea`](/specs/textarea) is a
  separate primitive. This component always renders `<input>` and does not share a
  form-control abstraction with Textarea.
- It is not checkbox, radio, file, hidden, button, submit, reset, image,
  color, or range. Those are not text-like types.
- It is not [`GhostNumberInput`](/specs/number-input). Steppers, clamping,
  and numeric parsing belong there.
- It is not a time, month, week or date-and-time field, and it has no calendar of its
  own. `type="date"` is [the device's own date field](#input-date-amendment).
- It is not `GhostField`. This component does not render a label,
  description, or error message, and it does not generate ids. Field
  composes with it through `id`, `disabled`, `invalid`, `required`,
  `aria-describedby`, and `aria-invalid` slot props.
- It is not an input group. Prefix/suffix addons, clear buttons, and inline
  icons are out of scope here; [`GhostInputGroup`](/specs/input-group)
  composes them around the input. Decorative content is not slotted into a
  replaced element.
- The unstyled component ships no visual styles. Size, tone, and chrome belong
  to the consumer or the themed wrapper.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostInput` / `useGhostInput`:

| Prop           | Type             | Default  | Contract                                                                                                                              |
| -------------- | ---------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`   | `string`         | omitted  | Controlled value. `undefined` is uncontrolled; `''` is a real empty value.                                                            |
| `defaultValue` | `string`         | `''`     | Initial uncontrolled value only. Later changes are ignored, matching `useControllableState`.                                          |
| `type`         | `GhostInputType` | `'text'` | Native text-like input type.                                                                                                          |
| `disabled`     | `boolean`        | `false`  | Native disabled: not focusable, not editable, omitted from form submit.                                                               |
| `readonly`     | `boolean`        | `false`  | Native readonly: focusable and submitted, not editable.                                                                               |
| `invalid`      | `boolean`        | `false`  | Consumer-owned validity. Sets `aria-invalid="true"` and `data-state="invalid"`. Does not run or replace native constraint validation. |
| `required`     | `boolean`        | `false`  | Native required constraint.                                                                                                           |

```ts
type GhostInputType =
  'text' | 'search' | 'email' | 'password' | 'tel' | 'url' | 'date'
```

The union is closed on the HTML text-like types that remain ordinary typed
entry, and `date`. Widening later is additive; narrowing is not. `number` is deferred to
`GhostNumberInput`. Checkbox, radio, file, and other non-text types are
rejected by the `GhostInputType` type so a mistaken `type` does not compile.
There is no runtime check: an untyped caller that passes another `type` gets
that native input, with none of this contract.

Named ESM exports: `GhostInput`, `useGhostInput`, and the types
`GhostInputProps`, `GhostInputType`, `GhostInputExposed`,
`GhostInputRootProps`, and `UseGhostInputOptions`. Headless behavior lives in
the composable; the SFC is a thin unstyled `<input>` that spreads `rootProps`.

`useGhostInput` returns `value` (writable), `isDisabled`, `isReadonly`,
`isInvalid`, `isRequired`, `rootProps`, and `applyFormReset`. The composable
does not listen for form `reset`; the SFC does. A composable caller who needs
reset calls `applyFormReset()` from its own `reset` listener and passes
`element` so the native value can be restored.

Native attributes and event listeners fall through to that single root. That
fallthrough, not dedicated props, is how consumers attach `id`, `name`,
`placeholder`, `autocomplete`, `maxlength`, `pattern`, `inputmode`,
`aria-label`, `aria-labelledby`, `aria-describedby`, and anything else Field
or a native `<label for>` needs. The component owns `type`,
`value`, `disabled`, `readonly`, `required`, and `aria-invalid`. Do not
redeclare `aria-*` as camelCase props. Do not pass a native `value` attribute
to set the current text; use `v-model` / `modelValue` or `defaultValue`. The
public type omits `value`, but nothing strips it at runtime, and a fallthrough
attribute wins over the component's own binding of the same name: a `value`
or `aria-invalid` attribute would override the model or the `invalid` prop.

`useGhostId` is unused: the component does not generate ids. Label
association stays native; Field owns id wiring when it is used.

Themed `@ghostvue/themes` `GhostInput` wraps the unstyled component and adds
visual props. Same behavioral props; these exist only on the themed wrapper:

| Prop    | Type                   | Default | Contract                                                                          |
| ------- | ---------------------- | ------- | --------------------------------------------------------------------------------- |
| `size`  | `'sm' \| 'md' \| 'lg'` | `'md'`  | Control size. The default omits `data-size` so CSS treats a missing hook as `md`. |
| `block` | `boolean`              | `false` | Stretch to the available inline size via `data-block`.                            |

Importing the themed component loads the default stylesheet and wraps the
instance in `.ghost-themed-scope` so recipe CSS applies without forcing every
`.ghost-input` on the page.

### v-model contracts

`v-model` binds `modelValue` as a `string` and emits `update:modelValue` with
the next string. Control follows
[component-state.md](../architecture/component-state.md): **`modelValue` is
defined**. `undefined` is uncontrolled. `''` is a controlled empty field.
`null` is not part of this contract; the value type is `string`.

`useControllableState` is the write path:

1. Skip when `Object.is(current, next)` — no double-emit.
2. Uncontrolled: write local state immediately.
3. Emit `update:modelValue` synchronously, like `defineModel`.

Update timing is the native `input` event, matching Vue's native `v-model` on
`<input>`. There is no `change`-only model and no `lazy` modifier. Consumers
who need blur-committed values listen to native `@change`.

Do not restore the DOM synchronously in the input handler: `modelValue` still
holds the previous string until the parent re-renders, so a same-turn write
resets the caret to the end. If the parent ignores the emit, restore on
`nextTick` only when the DOM still differs, and preserve `selectionStart` /
`selectionEnd`.

`defaultValue` seeds uncontrolled state at setup. Later `defaultValue`
changes are ignored. Switching controlled ↔ uncontrolled after setup is
unsupported; development reports GHOST001 and keeps the last rendered value.

**Reset baseline (GhostVue policy).** `defaultValue` establishes GhostVue's
reset baseline, captured once at mount; later `defaultValue` changes are
ignored. `modelValue` controls the current value. This is not native reset
semantics: [native `form.reset()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLFormElement/reset)
restores from the control's current default content/attributes. The library
pins the baseline at mount so uncontrolled instances stay predictable. When a
control first represents record A and later record B without remounting, the
reset baseline still belongs to A — apps should drive the baseline through
controlled state or remount the control (for example `:key`).

**Form reset reconciliation.** An owner or associated `<form>` `reset` asks
parents to adopt the captured baseline: emit `update:modelValue` with that
seed (skip when `Object.is` with the current value — no redundant emit).
**Uncontrolled:** write local state and sync the native control when needed.
**Controlled:** the parent stays authoritative; if it ignores the emit, restore
the DOM on `nextTick` to match the parent. The reset request is always the
captured `defaultValue`, not the displayed `modelValue` (for example
controlled `'Alice'` with omitted `defaultValue` requests `''`).

Reconciliation runs in a task (`setTimeout(0)`) after the `reset` event has
fully dispatched so `defaultPrevented` is final (including `document` and
`window` listeners registered later). A microtask would be too early: the
browser can run microtasks between listeners of one dispatch. A canceled
reset is a no-op: no emit and no model or DOM write. The root `defaultValue`
attribute mirrors the captured baseline for native participation, not a live
prop.

### Events, callbacks, slots, and exposed methods

No slots. Native `<input>` is a replaced element and cannot host prefix or
suffix structure.

No component-specific events besides `update:modelValue`. Native listeners
such as `@input`, `@change`, `@focus`, and `@blur` attach to the input and
receive native events. The composable's `input` listener updates the model
and does not call `stopPropagation` or `preventDefault`, so consumer
listeners still run.

A component template ref exposes:

- `element: HTMLInputElement | null`
- `focus(options?: FocusOptions): void`
- `blur(): void`

The methods are no-ops before mount or after unmount. Consumers that need
`select()`, `setSelectionRange()`, or `setRangeText()` use `element`.
Consumers should not depend on any markup beyond the root input (the themed
wrapper's extra span is not a public layout surface).

## State model

The component has value state plus configuration flags. Value is owned either
by the parent (`modelValue`) or by the composable (`defaultValue` plus
typing). `disabled`, `readonly`, `invalid`, and `required` are
consumer-owned props and may change independently.

### Loading, empty, disabled, read-only, and error states

There is no loading state. Pending search or filter work belongs to the
consumer (for example a DataTable), not the text field.

An empty string is a valid value, not an empty-state UI.

Disabled sets the native `disabled` attribute: the field is not editable, is
removed from sequential focus, and is omitted from form submission.

Readonly sets the native `readonly` attribute: the field remains focusable
and is submitted, but the user cannot edit it. Selection and copy stay
native.

When disabled and readonly overlap, both attributes may be present. Native
disabled wins for focus and submit. `data-state` uses the precedence below.

Invalid is consumer-owned, not a mirror of `ValidityState`. Native
`required` / `pattern` / `maxlength` still participate in constraint
validation on submit. This component does not set `aria-invalid` from native
validity on its own. `invalid` sets
`aria-invalid="true"` and is omitted when false (do not write
`aria-invalid="false"`).

Required sets the native `required` attribute. It is not a `data-state`.
Required-but-empty is not announced as invalid until the consumer sets
`invalid` or native constraint validation runs.

`data-state` is a single styling hook with documented precedence, matching
`GhostButton`'s one-state model:

1. `invalid` — validity is the strongest visual cue; native `disabled` /
   `readonly` already cover unavailability.
2. `disabled`
3. `readonly`
4. omitted

### Async behavior

The component performs no asynchronous work. It does not debounce, cancel, or
announce search results. DataTable and Field own races, errors, and live
regions.

## Consumer data

The model is a `string`. The component does not parse, trim, coerce, or
mutate caller-owned objects. It never writes back to a consumer object
identity; assignment goes through `update:modelValue`.

## Accessibility contract

### Semantics and relationships

The root is always a native `<input>` with a text-like `type`. The component
adds no `role`. Assistive technology encounters the native textbox.

Accessible name is **not** provided by this component. Consumers must supply
one through a native `<label for>`, wrapping `<label>`, `aria-label`, or
`aria-labelledby`. Icon-only or placeholder-only naming is insufficient
(WCAG 3.3.2). `GhostField` is the ordinary labeled wrapper; without it,
fallthrough is the wiring.

Descriptions and errors attach through `aria-describedby` fallthrough. This
component does not render hint or error text.

`disabled` uses native semantics. `readonly` uses native semantics.
`required` uses native semantics. `invalid` exposes `aria-invalid="true"`.

### Keyboard interaction

The component adds no key handling and intercepts no keys. Enabled and
readonly fields use native platform behavior: `Tab` / `Shift+Tab` move
focus; printable keys, `Backspace`, `Delete`, arrows, `Home`, `End`, and
platform editing chords insert or move the caret; `Enter` may submit an
ancestor form for `type="text"` and `type="search"` per browser rules.
Disabled fields are not in sequential tab order and cannot be edited.
Readonly fields accept focus and selection keys but not edits.

### Focus behavior

Enabled and readonly inputs participate in the document's native tab order
and use consumer-supplied (or themed) focus styling. Disabled inputs do not
receive sequential focus. The exposed methods delegate to the native element
and do not restore or trap focus. Autofocus is native fallthrough.

### Assistive technology expectations

Assistive technology encounters an ordinary named textbox. Invalid is
conveyed with `aria-invalid`. Required and disabled are native. The
component does not use a live region; error text and its announcement belong
to Field or the consuming form.

Automated checks cannot establish that a given instance is labeled. Examples
and the playground must include visible labels so axe is an honest baseline,
not a silenced one.

## Rendering and customization

Attribute fallthrough, `v-model`, and the native `type` are the
customization API for the unstyled component. It ships no wrapper or visual
styles.

Stable styling hooks follow ADR 0004 and the existing `data-*` configuration
used by `GhostButton`. They are not a new styling-hooks contract:

- class `ghost-input`
- `data-part="root"`
- `data-state="invalid"` | `"disabled"` | `"readonly"` as specified above

Consumers may also set `data-size` and `data-block` on the unstyled input
when they style it themselves. The themed wrapper sets those from visual
props. Defaults omit the attribute so CSS can treat a missing hook as the
default.

Recipe CSS applies under `.ghost-theme` or `.ghost-themed-scope`, so a
headless `GhostInput` on the same page stays unstyled when the stylesheet is
loaded. Token values inherit from the nearest `.ghost-theme` /
`[data-ghost-theme]`. There is no `pt` passthrough object.

Themed visual values use existing semantic tokens only. There are no
per-component tokens:

- fill `--ghost-surface-bg`, text `--ghost-text-default`, placeholder a mix of
  both: softer than a value, and at least 4.5:1 on the fill
- border `--ghost-control-border`, at least 3:1 on the page; hover `--ghost-border-strong`
- radius `--ghost-action-radius`; control sizes `--ghost-control-size-*`
- type `--ghost-type-family-sans`, `--ghost-type-weight-regular`,
  `--ghost-type-letter-normal`, `--ghost-control-size-*-font`
- invalid `--ghost-border-danger` and `--ghost-status-danger-bg`
- disabled `--ghost-action-disabled-*`
- readonly fill `--ghost-surface-muted-bg`
- focus `--ghost-focus-ring-*`

Forced colors map the field to `Field` / `FieldText` / `GrayText`. Native UA
search decorations remain native.

## Environment behavior

### SSR and hydration

Rendering is deterministic from props and the current model string. Setup
reads no browser globals. The exposed element is `null` until mount. Form
reset listening uses a bubble-phase document `reset` listener filtered by
`element.form`, reconciling in a task after dispatch; it attaches on mount and
is removed on unmount; server markup does not depend on it.

### Mobile and touch

Native virtual-keyboard behavior follows `type` and fallthrough
`inputmode` / `autocomplete`. The themed wrapper provides minimum control
sizes from density tokens, including the coarse-pointer floor. Applications
remain responsible for adequate targets in their full interface.

## Performance

Rendering and state derivation are constant-time. Each mounted instance
registers one bubble-phase `reset` listener on `document`, filtered to its
owner form and removed on unmount. There are no other global listeners,
observers, or registries.

## Composition

`useGhostInput` owns type, model, disabled/readonly/invalid/required, and
`data-part` / `data-state` bindings. Unstyled `GhostInput` spreads those onto
a native `<input>`. Themed `GhostInput` wraps that component. Behavior stays
in `packages/vue` because its component, attribute-fallthrough, v-model, and
template ref contracts are Vue-specific. No framework-neutral core
abstraction is needed, and none is shared with Textarea.

The machine-readable contracts are
`packages/vue/manifests/ghost-input.manifest.json` and
`packages/themes/manifests/ghost-input.manifest.json`.

## Test plan

- Vue tests cover defaults (`type="text"`, empty value), uncontrolled
  `defaultValue`, controlled `v-model` (including `''` and caret position
  when inserting mid-value), ignored later `defaultValue` changes, disabled
  / readonly / invalid / required attributes, `data-state` precedence, typed
  fallthrough attributes and native listeners, each `GhostInputType` member,
  exposed refs, form submit of a named enabled field, uncontrolled form
  reset, SSR markup, and `ghost-input` / `data-part` / `data-state`.
- Composable tests cover the same state matrix and `input`-event writes that
  skip when disabled or readonly.
- Compile-time tests cover native attribute types on `GhostInputProps` (with
  `value` omitted in favor of `modelValue`) and the exposed ref contract.
- Browser tests cover typing into labeled fields, keyboard tab order for
  enabled vs disabled vs readonly, `aria-invalid` on invalid, form submit,
  themed sizes, and an axe scan of pages that use the component. Examples
  must be labeled so axe can fail if a name is missing.
- The manifest declares no keyboard map because the component handles no
  keys; there is no automated keyboard record to keep.
- No framework-neutral unit tests: the component owns no core logic.
- Visual baselines: registered examples, via the existing examples visual
  suite.

## Documentation plan

Publish `docs/components/input.md` with an API reference, a minimal labeled
example, the composable path, themed sizes, disabled/readonly/invalid/required,
`type="search"` for DataTable-style filtering, ref usage, styling hooks, and
accessibility / SSR guidance including that Field is not required and that
placeholder is not a label. Mirror the same examples in the playground
gallery.

## Compatibility and release impact

Additive; minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. The
public contract comprises the behavioral props, `useGhostInput`,
`modelValue` / `defaultValue` timing, single-root attribute fallthrough, the
`GhostInputType` union, exposed refs, `ghost-input` / `data-part` /
`data-state`, and the themed visual props plus CSS custom properties.

Future changes to event timing, native semantics, the type union, exposed
refs, `aria-invalid`, or styling hooks require compatibility review.

## Open architectural questions

None blocking.

- **Styling hooks.** This component uses the existing `data-part` /
  `data-state` configuration attributes. It does not introduce a parallel
  hooks contract.
- **GhostField.** Composes through `GhostFieldControl` slot props. Id and
  ARIA fallthrough are the integration surface.
- **GhostTextarea.** A separate primitive. No shared form-control helper is
  introduced here.
- **GhostNumberInput.** Native `type="number"` is out of this union.

## Composition and extras (approved) {#input-composition-amendment}

> **Approved by zprue743 on 2026-12-25 for `0.9.0`** in
> [PR #1109](https://github.com/zprue743/ghostvue/pull/1109), design approval only. One fix and no new API.
> The fix and the two guide examples (the counter and formatting on `change`) are
> implemented.

### Typing with an input method {#input-composition}

People who write Japanese, Chinese or Korean, and many who use a phone keyboard, build a
word in steps before it is final. During that time the browser owns the text in the
field.

Before `0.9.0` the component wrote the model back after every `input` event, also during
such a composition. That was harmless while the parent stored the text as it is. When the
parent changed it, the write broke the composition. Checked in Chromium with a parent that
stores uppercase text: composing "kan" left `KKAKANKAN` in the field. With a parent
that limits the length, the composition was cut off.

- **While composing, the component does not write to the field,** neither after an
  `input` event nor because `modelValue` changed. The model still updates on each
  `input` event, so a counter or a search stays live.
- **When composition ends,** the field shows the model once, by the existing rule for a
  parent that changed or ignored the value, and keeps the caret where possible. The
  parent above ends with `KAN`.
- If the field loses focus or is reset before the browser reports the end, the same single
  update happens then.
- Outside a composition nothing changes.

`GhostPasswordInput` and `GhostInputGroup`, both approved, build on this input and get the
fix. `GhostTextarea` has its own contract.

### Not added {#input-not-added}

| Request           | Why not, and what to use                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clear button      | The approved [clearable search recipe](/specs/input-group#value-and-the-clear-action) and the approved input group cover it. The model belongs to the app, so a prop would only hide one line.                                                                                                                                                                                           |
| Character counter | A `GhostInputGroupText` that shows the length of the model, such as "12 of 80", is read with the field. Announce the rest only near the limit, in a separate polite status, never on every key. The guide gets this example. Prefer a message over a native `maxlength`, which silently cuts pasted text.                                                                                |
| Loading           | The work belongs to the app. Put a `GhostSpinner` in the input group. Do not disable the field while loading, because that drops focus.                                                                                                                                                                                                                                                  |
| Input mask        | A mask rewrites the text on every key. That fights with paste, deleting in the middle, input methods and screen readers, and needs rules per country. Accept what people type and format it on `change`, when they leave the field. Numbers have `GhostNumberInput` and dates the date picker; one-time codes have the approved `GhostPinInput`. Revisit it for a case that none covers. |
| Textarea sizing   | Part of the [textarea](/specs/textarea) contract.                                                                                                                                                                                                                                                                                                                                        |

### Tests {#input-composition-tests}

| Must hold                                                 | Broken if                                         | Evidence                                                                                 |
| --------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| A changed or shortened model does not disturb composition | "kan" ends as `KKAKANKAN`                         | Chromium with real composition events, parents that uppercase, shorten, reject and delay |
| The model updates during composition                      | The counter stands still until the word is final  | The same test, reading the emitted values                                                |
| The final text is the parent's                            | The field keeps `kan` while the model holds `KAN` | The same test, value and caret after the end                                             |
| A reset or blur in the middle leaves no stale state       | The next typed letter is not reconciled           | Vue test with synthetic events, with the last `input` before and after `compositionend`  |
| Ordinary typing, caret and refused input behave as before | Any change outside a composition                  | Existing tests, unchanged                                                                |
| The counter recipe is quiet and correct                   | Each key is announced                             | Browser: description, status text at the limit, axe                                      |

An input method on a real Windows, macOS and Android keyboard is a manual check before
`stable`.

### Compatibility {#input-composition-compatibility}

A patch Changeset for `@ghostvue/vue`. No API changes. During a composition the field can
differ from the model for a moment, which is the point of the fix. Two examples are added
to the Input guide: the counter, and formatting on `change`.

### Approved decisions {#input-composition-decisions}

1. Fix composition.
2. Add no props to `GhostInput`. A mask is declined for now.

## The device's own date field (approved) {#input-date-amendment}

> [!IMPORTANT]
> **Approved 2026-12-30 for 0.12.0** by @zprue743 in
> [PR #1437](https://github.com/zprue743/ghostvue/pull/1437).
> It is implemented.

**User task.** Someone filters a list on a phone by "from" and "to" dates. Either one alone is useful, and
the phone's own date wheel is the fastest way to set it.

**Problem.** `type` does not accept `date`, so an app writes its own `<input type="date">` and copies
the look and the field wiring. [`GhostDatePicker`](/specs/date-picker) covers dates with a calendar, ranges and
unavailable days, but it is not the device's editor.

### Contract {#input-date-contract}

`GhostInputType` gains `'date'`. The [non-goal](#non-goals) on dates then reads: it is not a time, month, week
or date-and-time field, and it has no calendar of its own.

- **Model.** Still a `string`: the ISO date that the browser gives, such as `2026-03-15`, or `''`
  while there is no complete date. The browser shows it in the reader's format. A string that is not an
  ISO date shows as empty, as the browser does.
- **While typing** the model gets every complete date on the way. Typing the year 2031 passes
  through `0002`, `0020` and `0203`. A filter listens to the native `change` event or checks `min`. The guide shows it.
- **A date that is half typed is never erased.** Deleting the day gives `''`, and the month and
  year stay on screen, also with a controlled model.
- **`min`, `max` and `step`** are native attributes and pass through, with native validation. An impossible
  or incomplete date is `validity.badInput`, which `GhostForm` reads like any other native error.
- **`readonly`, `disabled`, `required`, form reset and `GhostField`** work as for text. The
  [typing fix](#input-composition) for input methods does not apply, because there is no composition.
- **Themed.** The height, padding and border of the other sizes, also on iOS, where the native field is
  otherwise lower and centers its text. The picker icon follows the theme's light or dark mode.
- **Which one to use.** `GhostInput` for one known date, such as a birthday or a simple filter.
  `GhostDatePicker` when people choose by weekday, need a range, or some days are not available.

**Accessibility.** The browser's own control, with its own keys, parts and names in the browser's language. The
component adds nothing. The visible label comes from `GhostField` or a `<label>`, as for text.

### Evidence {#input-date-evidence}

| Must hold                                                                            | Would break it                                  | Evidence                                                            |
| ------------------------------------------------------------------------------------ | ----------------------------------------------- | ------------------------------------------------------------------- |
| Typing, clearing and setting a date work with a controlled and an uncontrolled model | Vue writes `''` back and erases the other parts | Browser test in Chromium, Firefox and WebKit                        |
| A parent that refuses a change gets its date shown again                             | The field and the model differ                  | Browser test                                                        |
| `min`, `max` and an incomplete date block a native submit, and show in `GhostForm`   | A date outside the range is sent                | Browser test                                                        |
| The field has the height of the other inputs in each size                            | A row of filters is uneven                      | Browser test of the box in three browsers, and a check on an iPhone |
| The icon is visible in dark mode                                                     | A black icon on a dark field                    | Pictures in light and dark                                          |
| The other types do not change                                                        | A new rule reaches text fields                  | Existing tests and pictures                                         |

**Tried so far,** in Chromium with the component as it is and a controlled model: deleting the day of
2026-03-15 gave `''` and `badInput`, and typing 20 then gave 2026-03-20, so the other parts were kept. A
date after `max` made the field invalid. **Not tried:** Firefox, Safari and any phone.

**Found while building:**

- Firefox erases a half-typed date when the `value` attribute changes, and Vue copies a
  bound `value` into the attribute on every render. With `date` the component writes only
  the property, and only when it differs from the model. `value` is therefore absent from
  `rootProps` for a date, and optional in the type `GhostInputRootProps`. The server's
  markup has the date in its `value` attribute as before.
- Chromium sends `change` for every complete date on the way, like `input`. Firefox and
  WebKit send it once. The guide therefore shows the check with `min`.
- Setting the model to `''` does not clear a half-typed date, because the model is `''`
  already. A form reset does.
- Firefox gives no focus to a read-only date field, with or without this component.
- The tests ran in Chromium, Firefox and WebKit on Linux. A real iPhone and an Android
  phone are still to be checked by hand.

### Compatibility {#input-date-compatibility}

Minor for `@ghostvue/vue` and `@ghostvue/themes`. `GhostInputType` gains a member, so a `switch` that must
cover every type needs one more case. The upgrade page says so.

### Decision for review {#input-date-decision}

**Only `date`.** Alternative: also `time`, `datetime-local`, `month` and `week`. Not every desktop browser
has an editor for `month` and `week`, and [`GhostTimePicker`](/specs/time-picker) and
[`GhostDateTimePicker`](/specs/date-time-picker) cover the others.
