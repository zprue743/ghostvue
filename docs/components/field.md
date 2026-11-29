# GhostField

`GhostField` connects a single control with its label, description, and
validation message. Import the compound parts from `@ghostvue/vue` for headless
use, or from `@ghostvue/themes` when you want the default vertical stack styles.

<GhostExample id="field/profile-settings" />

The profile form composes themed `GhostField` with `GhostInput` and
`GhostTextarea`: required fields mark their labels, the seeded invalid support
email links its error via `aria-describedby`, and the disabled organization ID
mutes its label while disabling the underlying control. Actions stack at full
width on narrow previews.

## Group related fields

<GhostExample id="field/billing-address" />

Put related fields in a native `<fieldset>` whose **first** child is a
`<legend>`. The group needs no new GhostVue component: HTML already supplies the
group name, disabled inheritance, and submission rules. Keep one `GhostField`
around each input, so **Street address** and **City** still name their own
inputs when someone jumps straight to one of them.

- **Name and hint.** The fieldset is a group named by its legend, so it needs
  no ARIA name. A group hint is a visible paragraph with its own ID. Reference
  it from the fieldset's `aria-describedby`. Each field keeps its own
  description and error references.
- **Group error versus field error.** Use a group error for a problem with the
  combination of values, such as a street that does not exist in that city.
  Render it as a second paragraph with its own ID. Append that ID to the same
  `aria-describedby` list after the hint, and set `aria-invalid="true"` on the
  fieldset while the error applies. A problem with one value belongs on that
  field: set `invalid` on its `GhostField` and add a `GhostFieldError`. Toggle
  **Group error** and **City error** to compare the two.
- **IDs.** The example builds one ID list in reading order: caller-supplied
  IDs, then the hint, then the error while it exists. It drops duplicates and
  omits the attribute when the list is empty. `useId()` allocates the base ID
  once per instance. Pass an explicit `id` to set the fieldset ID and the base
  of its message IDs, and keep that base unique in the document.
- **Disabled section.** Bind `disabled` on the fieldset. Every input inside it
  stops taking focus and drops out of the submitted `FormData`, and the hint and
  errors stay readable. Re-enabling it restores the values the user typed. Use
  `readonly` on an input instead when a value should still submit; there is no
  read-only fieldset.
- **Submission.** The fieldset adds no `FormData` entry and does not prefix
  names. Submit the form to see the entries: `street=14 Oak St`,
  `city=Madison`, or none while the section is disabled. Give sibling sections,
  such as billing and shipping in one form, distinct input names.

Native disabled rules skip controls inside the fieldset's first legend. A
checkbox in the legend stays focusable and still submits when the rest of the
section is disabled. Keep the legend plain unless you want that behavior.

### One question, one legend {#single-radio-question}

<GhostExample id="field/billing-cadence" />

A single radio question is already a group. `GhostRadioGroup` renders a native
fieldset by default, so put its legend first in the default slot instead of
wrapping it in a second fieldset that names the same question twice. The radio
group keeps the checked value, one Tab stop, and arrow-key selection. Nest a
separately named radio question inside a larger section only when the two names
say different things.

### Without the theme {#headless-fieldset}

<GhostExample id="field/billing-address-headless" />

The recipe works the same with the headless `GhostField` parts from
`@ghostvue/vue`, or with native inputs. The fieldset, legend, and hint
reference are plain HTML, and the example owns all of its styles.

## Basic labeled input

<GhostExample id="field/basic" />

`GhostFieldControl` passes an `id`, state flags, and `aria-*` relationships
through its scoped slot. Spread the slot props onto `GhostInput`, `GhostTextarea`,
or `GhostCheckbox` without changing those components.

## Invalid and required

<GhostExample id="field/invalid" />

Root `invalid` and `required` propagate to the control. `GhostFieldError` is
omitted from the tree when its slot is empty.

## Textarea

<GhostExample id="field/textarea" />

## Wrapping checkbox label

<GhostExample id="field/checkbox" />

Set `associate="wrap"` on `GhostFieldLabel` when the control lives inside the
label. The default `associate="reference"` sets `for` to the generated control id.

## Themed stack

<GhostExample id="field/themed" />

## API

### `GhostField`

<!-- @generated docs-api:vue/ghost-field begin -->

<!-- Source: packages/vue/manifests/ghost-field.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type      | Default | Description                                         |
| ---------- | --------- | ------- | --------------------------------------------------- |
| `disabled` | `boolean` | `false` | Propagates disabled semantics to the control.       |
| `id`       | `string`  | —       | Optional control id override for label association. |
| `invalid`  | `boolean` | `false` | Propagates invalid semantics and root data-state.   |
| `required` | `boolean` | `false` | Propagates required semantics to the control.       |

| Slot      | Slot props | Description                                                                |
| --------- | ---------- | -------------------------------------------------------------------------- |
| `default` | —          | Field parts (label, description, control, error) in consumer-chosen order. |

<!-- @generated docs-api:vue/ghost-field end -->

<!-- @generated docs-api:themes/ghost-field begin -->

<!-- Source: packages/themes/manifests/ghost-field.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostField` API, which it forwards.

<!-- @generated docs-api:themes/ghost-field end -->

Root: class `ghost-field`, `data-ghost-field`, `data-part="root"`, optional
`data-state="invalid" | "disabled"`.

### `GhostFieldLabel`

<!-- @generated docs-api:vue/ghost-field-label begin -->

<!-- Source: packages/vue/manifests/ghost-field-label.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                       | Default       | Description                                     |
| -------------- | -------------------------- | ------------- | ----------------------------------------------- |
| `as`           | `GhostFieldLabelElement`   | `"label"`     | Label element.                                  |
| `associate`    | `GhostFieldLabelAssociate` | `"reference"` | `for` association or nested labeling.           |
| `required`     | `boolean`                  | `false`       | Shows the required marker with root `required`. |
| `showRequired` | `boolean`                  | `true`        | Toggles the visual required indicator.          |

| Slot      | Slot props | Description      |
| --------- | ---------- | ---------------- |
| `default` | —          | Primary content. |

<!-- @generated docs-api:vue/ghost-field-label end -->

### `GhostFieldDescription`

Default element `p` with stable `id` for `aria-describedby`.

### `GhostFieldError`

Default element `span` with `role="alert"` when the slot has content.

### `GhostFieldControl`

Scoped slot props:

| Name               | Type      | Description                             |
| ------------------ | --------- | --------------------------------------- |
| `id`               | `string`  | Shared control id.                      |
| `disabled`         | `boolean` | From root.                              |
| `invalid`          | `boolean` | From root.                              |
| `required`         | `boolean` | From root.                              |
| `aria-describedby` | `string`  | Description and error ids when mounted. |
| `aria-invalid`     | `boolean` | Present when root `invalid` is true.    |

## Accessibility

- Name the control with `GhostFieldLabel` (`for` or wrap).
- Hints and errors are linked with `aria-describedby`.
- Invalid uses native `aria-invalid` / `invalid` on library controls.
- Field does not trap focus or handle keyboard input; the control does.

## Styling hooks

Parts expose `data-part="label" | "description" | "error" | "control"`.
Themed CSS stacks children with spacing tokens under `.ghost-theme` or
`.ghost-themed-scope`.

## Composable

`useGhostField` returns SSR-stable ids and state for custom layouts that still
use the field relationship contract.
