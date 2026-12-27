---
schemaVersion: 1.0.0
component: GhostField
components:
  - GhostField
  - GhostFieldLabel
  - GhostFieldDescription
  - GhostFieldError
  - GhostFieldControl
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the form controls family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the short form amendment (label, description and error props; control and labelId slot props) on 2026-12-25 as written in PR #1109: https://github.com/zprue743/ghostvue/pull/1109. Design approval only; not merge approval of any implementation. zprue743 approved the 0.10.0 review, which adds nothing, on 2026-12-27, as written in PR #1321: https://github.com/zprue743/ghostvue/pull/1321. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-field.manifest.json
  - packages/vue/manifests/ghost-field-label.manifest.json
  - packages/vue/manifests/ghost-field-description.manifest.json
  - packages/vue/manifests/ghost-field-error.manifest.json
  - packages/vue/manifests/ghost-field-control.manifest.json
  - packages/themes/manifests/ghost-field.manifest.json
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
  - question: 'Control coverage: GhostSlider is the one listed control that GhostFieldLabel cannot name, because its root is not labelable. Name its thumbs from the field label, or keep requiring an explicit `aria-label` / `aria-labelledby`.'
    blocking: false
    reviewer: zprue743
---

# GhostField specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the form controls family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).
The [`GhostForm` spec](/specs/form) owns the `name` prop and the form-state
slot props below; this spec records them so the Field contract is complete.

> **Amendment (approved 2026-12-25, implemented):** `label`, `description` and
> `error` props that render the parts, and slot props that connect the control
> without `GhostFieldControl`. See [Short form](#field-short-form), which wins where
> it differs from the text above it.

> **Review (approved 2026-12-27):** controls still do not connect to a field by
> themselves. See [Review for 0.10.0](#review-0-10-0).

## Purpose and user problems

`GhostField` is a composable field primitive that connects a single control with
its visible label, optional description, and validation message. It exists so
DataTable filters, settings forms, and auth flows get consistent accessible
relationships (`for`/`id`, `aria-describedby`, `aria-invalid`, `required`) without
every screen hand-wiring ids.

Sighted users see label, hint, and error copy in a predictable order. Assistive
technology gets a named control with descriptions and invalid state. The control
itself stays a native or library widget (`GhostInput`, `GhostTextarea`,
`GhostCheckbox`, or plain `<input>`). [Control coverage](#control-coverage)
lists what each form control in this family does with the slot props.

## Non-goals

- Multi-control fieldsets, radio groups, or checkbox groups. Those belong to
  `GhostRadioGroup` and `GhostCheckboxGroup`; Field wraps one control.
- Validation logic, parsing, or error message generation. The consumer, or
  an ancestor `GhostForm`, owns values and when the field is invalid.
- Layout presets as the public API. Themed CSS may ship a default vertical stack;
  consumers reorder parts with their own markup.
- Replacing native `<label>` for every control. Field is the library wrapper when
  composing GhostVue inputs; headless controls still work standalone.
- Changing `GhostInput`, `GhostTextarea`, or `GhostCheckbox` public APIs.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostField` (root provider and optional grouping wrapper)
- `GhostFieldLabel` (accessible name for the control)
- `GhostFieldDescription` (hint text linked with `aria-describedby`)
- `GhostFieldError` (validation copy linked when invalid)
- `GhostFieldControl` (scoped-slot bridge onto the single control)
- `useGhostField` (SSR-stable control, label, description, and error ids plus
  resolved `disabled` / `invalid` / `required` state, from getter options; it
  does not provide the part context or compute `aria-describedby`, so the
  parts above work only inside `GhostField`)
- Types: `GhostFieldProps`, `GhostFieldLabelProps`, `GhostFieldDescriptionProps`,
  `GhostFieldErrorProps`, `GhostFieldControlProps`, `GhostFieldControlSlotProps`,
  `GhostFieldSlotProps`, `GhostFieldErrorSlotProps`, `GhostFieldRootProps`,
  `GhostFieldLabelAssociate`, part `Exposed` interfaces,
  `UseGhostFieldOptions`, `UseGhostFieldReturn`, `GhostFieldContext`,
  element/`as` unions per part

Themed exports from `@ghostvue/themes`:

- `GhostField`, `GhostFieldLabel`, `GhostFieldDescription`, `GhostFieldError`,
  `GhostFieldControl` (re-exported parts plus default vertical stack styles)

### Props and configuration

#### `GhostField` (root)

| Prop       | Type      | Default | Contract                                                                                                                                                                                                            |
| ---------- | --------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`       | `string`  | —       | Optional control id override. Otherwise `useGhostId('ghost-field-control')` supplies the id.                                                                                                                        |
| `name`     | `string`  | —       | Dot-path key that links the field to an ancestor `GhostForm`. Ignored without one.                                                                                                                                  |
| `disabled` | `boolean` | `false` | Propagates `disabled` to the control via `GhostFieldControl` slot props. Sets root `data-state`.                                                                                                                    |
| `invalid`  | `boolean` | —       | Propagates `invalid` / `aria-invalid` to the control. Sets root `data-state` when true. When omitted, the field is invalid while `GhostForm` or the control reports errors for it; `false` also hides those errors. |
| `required` | `boolean` | `false` | Propagates `required` to the control through the `required` slot prop.                                                                                                                                              |

Native attributes fall through to the root grouping element (a `div`) except
`id`, which is reserved for the control id contract. Consumer `class` merges
with `ghost-field`.

`invalid` has three states. `true` marks the field invalid. `false` forces it
valid and hides form and control errors (`errors` is empty and
`GhostFieldError` renders nothing by default). Omitted, the field is invalid
while an ancestor `GhostForm` reports the named field invalid, or while the
form or a control inside the field reports error messages for it.

#### `GhostFieldLabel`

| Prop           | Type                                             | Default     | Contract                                                                                              |
| -------------- | ------------------------------------------------ | ----------- | ----------------------------------------------------------------------------------------------------- |
| `as`           | `GhostFieldLabelElement` (`Component \| string`) | `'label'`   | Root element. Use native `label` for the default associated pattern; see the note below for others.   |
| `associate`    | `'reference' \| 'wrap'`                          | `reference` | `reference` sets `for` to the control id. `wrap` omits `for` when the control is nested in the label. |
| `required`     | `boolean`                                        | `false`     | Visual required indicator only (e.g. asterisk). Does not set `required` on the control; root does.    |
| `showRequired` | `boolean`                                        | `true`      | Renders the required marker when `required` or root `required` is true.                               |

The label always has an `id`: a fallthrough `id` when one is passed, otherwise
a generated one. The required marker is a `*` in an `aria-hidden` span with
`data-part="required-indicator"`. `for` only has meaning on a native `label`
whose target is a labelable element. For a control that is not labelable, or
a label rendered with another `as`, pass `associate="wrap"` (which omits
`for`), give the label an `id`, and reference that `id` from the control's
`aria-labelledby`; the generated label id is not available through slot
props.

#### `GhostFieldDescription`

| Prop | Type                                                   | Default | Contract                         |
| ---- | ------------------------------------------------------ | ------- | -------------------------------- |
| `as` | `GhostFieldDescriptionElement` (`Component \| string`) | `'p'`   | Hint element with a stable `id`. |

A fallthrough `id` replaces the generated one and is what `aria-describedby`
then references. The element carries `hidden` while it has no rendered
content, and is linked from the control only while it has content.

#### `GhostFieldError`

| Prop | Type                                             | Default  | Contract                                                   |
| ---- | ------------------------------------------------ | -------- | ---------------------------------------------------------- |
| `as` | `GhostFieldErrorElement` (`Component \| string`) | `'span'` | Error element with `id` and `role="alert"` when non-empty. |

While there is no message (no slot content, or no field error when the slot
is not provided), the element stays in the DOM with `hidden` and without
`role`, so it is absent from the accessibility tree. A fallthrough `id`
replaces the generated one; fallthrough `role` and `hidden` are ignored.

#### `GhostFieldControl`

No props beyond native fallthrough on the bridge. The default slot receives
`GhostFieldControlSlotProps`:

| Slot prop          | Type      | Description                                                                                                     |
| ------------------ | --------- | --------------------------------------------------------------------------------------------------------------- |
| `id`               | `string`  | Control id shared with `GhostFieldLabel`.                                                                       |
| `disabled`         | `boolean` | From root.                                                                                                      |
| `invalid`          | `boolean` | Resolved invalid state (always a boolean; see the root `invalid` prop).                                         |
| `required`         | `boolean` | From root.                                                                                                      |
| `aria-describedby` | `string`  | Space-separated ids of the description and error parts that currently have content. Absent when there are none. |
| `aria-invalid`     | `boolean` | `true` while the field is invalid; absent otherwise.                                                            |

The slot value replaces an `aria-describedby` that the consumer also binds on
the control; it is not merged with it. To add ids, join them with
`field['aria-describedby']` yourself.

`GhostFieldControl` throws when it is rendered outside a `GhostField`, as the
label, description, and error parts do.

#### Control coverage

The slot props mix prop-like keys (`disabled`, `invalid`, `required`) with
native attributes, so what `v-bind="field"` does depends on the control:

| Control              | Result of `v-bind="field"`                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostInput`         | All keys consumed: `disabled`, `invalid`, and `required` are props; `id` and `aria-*` fall through.                                                                                                     |
| `GhostNumberInput`   | All keys consumed, as for `GhostInput`; `id` and `aria-describedby` reach the spinbutton.                                                                                                               |
| `GhostCheckbox`      | `invalid` is dropped (the slot's `aria-invalid` carries it); the rest are native attributes.                                                                                                            |
| `GhostComboboxInput` | Consumed on the input part; `required` becomes `aria-required`. See the [Combobox limits](/specs/combobox#field-composition) for `disabled` and `required`.                                             |
| `GhostSwitch`        | `id`, `disabled`, and `aria-*` work. `invalid` is dropped (`aria-invalid` carries it) and `required` becomes `aria-required` ([Switch](/specs/switch#field-composition)).                               |
| `GhostSlider`        | `disabled` works, and `aria-describedby` and `aria-invalid` reach the thumbs. `invalid` and `required` are dropped. The label does not name the thumbs ([Slider](/specs/slider#use-inside-ghostfield)). |
| Native `<input>`     | `id`, `disabled`, `required`, and `aria-*` are native attributes. `invalid` is not; bind the keys individually to keep an `invalid="…"` attribute off the element.                                      |

### v-model contracts

None on Field parts. Value state stays on the control.

### Events, callbacks, slots, and exposed methods

Root default slot props (`GhostFieldSlotProps`):

| Slot prop | Type                  | Description                                                                              |
| --------- | --------------------- | ---------------------------------------------------------------------------------------- |
| `invalid` | `boolean`             | Resolved invalid state.                                                                  |
| `errors`  | `readonly string[]`   | Messages from an ancestor `GhostForm` and the control. Empty while `invalid` is `false`. |
| `error`   | `string \| undefined` | First of `errors`.                                                                       |
| `touched` | `boolean`             | `GhostForm` recorded that focus left the field. `false` without a form and `name`.       |
| `dirty`   | `boolean`             | `GhostForm` recorded a change. `false` without a form and `name`.                        |

`GhostFieldError` passes `{ message, errors }` to its default slot and renders
`message` when the slot is not provided. Without an ancestor `GhostForm` or a
control that reports errors, `message` is `undefined` and the slot content is
the consumer's own copy.

`GhostField` exposes `element`. `GhostFieldLabel`, `GhostFieldDescription`, and
`GhostFieldError` expose `element`, `focus`, and `blur`; description and error
report `element` as `null` while they have no content. `GhostFieldControl`
renders no element of its own, so its `element` is always `null`.

## State model

Root `data-state` on `.ghost-field[data-part="root"]`:

- `invalid` when `invalid` is true (wins over `disabled`)
- `disabled` when `disabled` is true and not `invalid`
- omitted when neither applies

Precedence matches `GhostInput` / `GhostTextarea` for consistency.

## Consumer data

Field does not read or mutate control values.

## Accessibility contract

### Semantics and relationships

- **Name:** `GhostFieldLabel` with `associate="reference"` sets `for` to the
  control id. Wrapping (`associate="wrap"`) uses native implicit labeling.
- **Description:** `GhostFieldDescription` id is included in control
  `aria-describedby` when mounted. Replacing a description or error with
  another one in the same update links the new part.
- **Error:** `GhostFieldError` id is included in `aria-describedby` when mounted
  and the slot has content, whether or not the field is invalid, so render
  error copy only while it applies. A non-empty error has `role="alert"`.
  Root `invalid` sets `aria-invalid="true"` on the control (or `invalid` prop
  on `GhostInput` / `GhostTextarea`).
- **Required:** Root `required` passes through to the control as the
  `required` slot prop. Optional visible marker on the label is presentational;
  native `required` carries semantics.
- **Disabled:** Root `disabled` passes through; native disabled semantics on
  supported controls.

No `role="group"` on the root unless the consumer adds it; a single labeled
control does not need a group role.

### Keyboard interaction

Field adds no keys. Focus and editing stay on the control.

### Focus behavior

No focus trap or restoration. Tab order is unchanged.

### Assistive technology expectations

AT reads the control name from the label, hints and errors from
`aria-describedby`, and invalid/required/disabled from native attributes or
`aria-invalid`.

## Rendering and customization

Compound parts only. Consumers choose order (label above control by default in
docs). `GhostFieldControl` uses a **scoped default slot** so consumers spread
bindings onto `GhostInput` / `GhostCheckbox` without an `asChild` helper.

Stable hooks (ADR 0004):

- Root: class `ghost-field`, `data-ghost-field`, `data-part="root"`, `data-state`
- Parts: `data-part="label" | "description" | "error"`, and
  `data-part="required-indicator"` on the label's marker. `GhostFieldControl`
  renders no element, so there is no `control` part in the DOM.
- Themed stack uses existing spacing/type tokens only

## Environment behavior

### SSR and hydration

Ids from `useGhostId` are SSR-stable, and the label `for`, the control `id`,
`aria-invalid`, and a non-empty `GhostFieldError` (with `role="alert"`) are in
the server markup. No browser-only state in setup.

`GhostFieldDescription` decides its first `hidden` from its slot during render,
so a description with content is visible in the server markup. It is also in
the control's server `aria-describedby` when it comes before
`GhostFieldControl`. A description after the control is linked when the client
hydrates, because the server has already rendered the control. An error is
linked after mount in either order. After mount, the rendered DOM decides
whether a description or error has content, so a slot whose components render
nothing ends up hidden and unlinked. None of this causes a hydration mismatch.

### Mobile and touch

Native control behavior unchanged.

## Performance

Constant-time id and describedby computation. No global listeners: the root
listens for `focusout` on itself to report blur to an ancestor `GhostForm`.

## Composition

- `useGhostId` for control, label, description, and error ids
- No `useControllableState` (no field-level model)
- Integrates with controls through the `GhostFieldControl` slot props (see
  [Control coverage](#control-coverage)). Controls that produce their own
  error messages, such as `GhostDatePickerInput`, also report them to the
  enclosing field through its context; those are the control messages in
  `errors`

## Test plan

- Vue tests: id wiring, `for`, `aria-describedby` with description and/or error,
  `invalid`/`disabled`/`required` propagation, `associate="wrap"`, empty error
  omitted from describedby, custom control `id`, `data-part` / `data-state`.
  Server markup and hydration are covered for the description and the error,
  each before and after the control
- Browser: labeled input typing, checkbox label activation, axe on examples
- Keyboard: Field handles no keys, so its manifest declares none and keeps no
  automated keyboard record; each control's own manifest records its keys
- Type tests: slot props on `GhostFieldControl`
- Visual: themed field example baselines

## Documentation plan

`docs/components/field.md` with input, textarea, checkbox, invalid/disabled
examples; playground section with unique copy; executable examples under
`examples/field/`.

## Compatibility and release impact

Additive minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`.

## Open architectural questions

None blocking. One non-blocking question is recorded in this spec's
frontmatter: [control coverage](#control-coverage).

- **Styling hooks:** Uses existing `data-part` / `data-state` only.

## Short form (approved) {#field-short-form}

> **Approved by zprue743 on 2026-12-25 for `0.9.0`** in
> [PR #1109](https://github.com/zprue743/ghostvue/pull/1109), design approval only. It is implemented. Where it differs from the
> text above, it replaces it. The parts stay supported and documented.

A labelled input with a hint and an error takes six components with the parts: the field,
four parts and the input. With the short form it takes two:

```vue
<GhostField
  name="email"
  label="Email"
  description="We only use it for receipts."
  v-slot="{ control }"
>
  <GhostInput v-bind="control" v-model="values.email" type="email" />
</GhostField>
```

### API {#field-short-form-api}

New `GhostField` props, headless and themed:

| Prop          | Type     | Default | Contract                                                                                                                                         |
| ------------- | -------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `label`       | `string` | omitted | Renders a `GhostFieldLabel` with this text before the slot.                                                                                      |
| `description` | `string` | omitted | Renders a `GhostFieldDescription` with this text after the label and before the slot.                                                            |
| `error`       | `string` | omitted | While it is not empty, the field is invalid and this is its first message. `:invalid="false"` still wins and hides it. The form is not affected. |

New slot props of the default slot, in both the short form and with parts:

| Slot prop | Type                         | Contract                                                                                                                               |
| --------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `control` | `GhostFieldControlSlotProps` | The same object that `GhostFieldControl` passes. Bind it to the control.                                                               |
| `labelId` | `string`                     | ID of the label, for a control that a `<label>` cannot name. See [Groups and sliders](#field-label-id). It is not in `control` itself. |

### Behavior {#field-short-form-behavior}

- **Order** is label, description, slot, error. Use the parts for another order, for a
  label beside a checkbox or switch, and for a link or an icon in the text.
- **The error element** is rendered when `label` or `error` is passed. It shows the first
  message of the field: `error`, then messages of the form, then those of the control. So
  a named field in a `GhostForm` needs only `label`.
- **The same parts.** The props render the shipped parts with their IDs, hooks, required
  marker, `role="alert"` and `hidden` rules. A themed field looks the same either way.
- An empty string counts as not passed for `label` and `description`.
- **A part and its prop together** would show the text twice. Development logs a warning.
  `label` with your own `GhostFieldDescription` in the slot is fine. `label` with your
  own `GhostFieldError` is not, because `label` already brings one.
- **A forgotten `v-bind="control"`** leaves the control without a name. When `label` is
  used and no element has the control ID after mount, development logs a warning.
- `GHOST125`, which says that `label` is not a prop, is no longer logged. Its page stays
  for older versions.
- **SSR.** The field knows its own `description` before it renders the slot, so the server
  markup links the label and the description. The error is linked after mount, as today.
  A `GhostFieldDescription` part renders after the field has called its slot, so
  `control` links that one on hydration. `GhostFieldControl` still links an earlier one on
  the server. Neither causes a mismatch.

### Groups and sliders {#field-label-id}

A `<label>` can name an input, a select trigger, a checkbox or a switch. It cannot name
a `GhostRadioGroup`, `GhostCheckboxGroup` or `GhostSlider`, whose field ID is on a
`<fieldset>` or `<div>`. Before `0.9.0` such a group in a field had no name, and the label
ID was not available, so an app had to invent one. Now it can write:

```vue
<GhostField label="Alert channel" v-slot="{ control, labelId }">
  <GhostRadioGroup v-bind="control" :aria-labelledby="labelId" name="channel">
    …
  </GhostRadioGroup>
</GhostField>
```

- This answers the open [control coverage](#control-coverage) question for the slider: the
  consumer still names it, with the field's own label ID.
- Clicking the label does nothing for these controls, as today. For a question with
  options, a `<legend>` in the group stays the first choice.
- **Until then,** give the label an explicit `id` and point `aria-labelledby` at it, as
  the [radio group guide](/components/radio-group#field-integration) shows.

### Not added {#field-not-added}

- **Controls that connect themselves,** without `v-bind`. Every control inside a field
  would take the field's ID and messages. A field with two controls, such as a password
  with a "Show" checkbox or a pair of date inputs, would then have duplicate IDs and hear
  its error twice, and existing pages would change without an edit. It would also add
  code to most of the 13 form controls. Binding `control` costs one attribute and works
  for every control that `GhostFieldControl` supports today. Revisit it if forgotten
  bindings turn out to be common.
- **Slots for the label and messages.** The parts already are that.

### Tests {#field-short-form-tests}

| Must hold                                                       | Broken if                                             | Evidence                                                                        |
| --------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------- |
| Props and parts give the same names, descriptions and states    | The short form has another ID order or no alert       | Vue test that compares the accessible result of both forms, headless and themed |
| Clicking the label focuses or toggles the control               | The `for` points at nothing                           | Browser: input, textarea, number input, select, checkbox, switch                |
| Each message is referenced once, and only while it exists       | The hint changes or the error clears and its ID stays | Vue test through every change, axe in each state                                |
| `error`, form and control messages follow the stated order      | The form's older message hides the `error` prop       | Vue test                                                                        |
| `:invalid="false"` hides all messages                           | `error` still marks the control invalid               | Vue test                                                                        |
| A radio group, checkbox group and slider are named by the label | The group is announced without its question           | Browser, role and name                                                          |
| Server and client markup match                                  | A label ID differs on the client                      | SSR and hydration test with two fields                                          |
| Fields built from parts do not change                           | An existing field gains an element                    | Existing tests and baselines, unchanged                                         |

### Compatibility {#field-short-form-compatibility}

Minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. A field that passes a stray
`label` attribute today, which already logs `GHOST125`, will show it as its label. A
stray `description` or `error` attribute behaves the same way. The field now contains its
label, description and error parts, so its own size budget grows by about their size. An
app that already uses the parts pays almost nothing.

### Approved decisions {#field-short-form-decisions}

1. Three props on `GhostField`, with the parts for everything else.
2. The control is bound with `v-bind="control"`. Controls do not connect themselves.

## Review for 0.10.0 {#review-0-10-0}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1321](https://github.com/zprue743/ghostvue/pull/1321). Design approval only. It adds nothing.

Controls that connect to a field by themselves were looked at again, for single
controls and for groups and composite controls. The decision is to keep the approved
decision: the app binds `control`, and controls do not connect themselves.

- **The reason has not changed.** A field with two controls would give both the same ID
  and read its error twice, and existing pages would change without an edit. See
  [Not added](#field-not-added).
- **The cost of forgetting is small now.** With the short form it is one attribute, and
  development logs `GHOST127` when no element has the control's ID.
- **Groups** need the label's ID on the group and the messages on each control that
  takes focus. That differs for each control, so there is no one rule that a field could
  apply. `labelId` covers it.
- **Pickers, uploads and tags** already report their own errors to the field around
  them. That is a message from the control, not an ID from the field, and it stays.

Look again when people report missing names although the warning exists.
