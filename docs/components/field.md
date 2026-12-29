# GhostField

`GhostField` connects a single control with its label, description, and
validation message. Start with the compound parts from `@ghostvue/themes`
for the themed stack.

## Workspace profile

<GhostExample id="field/profile-settings" />

The form starts with an invalid **Support email**. Press Enter in the field
to try saving. Focus stays on the invalid control. Enter
`team@company.com`. The error clears and the hint stays associated. Press
Enter again to see the **Profile saved.** confirmation. The disabled
organization ID stays outside the tab order.

## Native validation without a schema

<GhostExample id="field/native-validation" />

A contact form with two rules does not need [`GhostForm`](./form.md). Put
`required` on the field and `type="email"` on the input, and let the browser's
constraint validation check them. The form sets `novalidate` to hide the
browser's own bubbles. On submit, the example reads each input's `validity`,
sets the field's `invalid` prop, and renders its message in
`GhostFieldError`. Focus then moves to the first invalid field. Press **Send
message** with empty fields to try it. After the first submit, each edit
updates that field's error.

## Themed stack

<GhostExample id="field/themed" />

Spread the `GhostFieldControl` slot props onto the control to give it
the generated ID, state flags, and associated description.

## Label the control

For a label, a hint and an error above and below one control, pass them as props and
bind `control` to the control:

<GhostExample id="field/short-form" />

- The field renders the label, the description, your slot and the error, in this order.
- `error` makes the field invalid while it is not empty. Inside a
  [`GhostForm`](./form.md), a field with a `name` and a `label` also shows the messages
  of the form, so it needs no `error`.
- `control` holds the generated ID and the state. Without `v-bind="control"` the control
  has no name, and development builds log [GHOST127](../warnings.md#ghost127).
- A `<label>` cannot name a `GhostRadioGroup`, `GhostCheckboxGroup` or `GhostSlider`.
  Give those `:aria-labelledby="labelId"` too.

Use the parts for another order, for a link or an icon in the text, or for a label
beside a checkbox or switch. `GhostFieldLabel` points its `for` at the same ID:

```vue
<GhostField>
  <GhostFieldLabel>Item</GhostFieldLabel>
  <GhostFieldControl v-slot="field">
    <GhostInput v-bind="field" />
  </GhostFieldControl>
</GhostField>
```

You can combine the two, such as a `label` prop with a `GhostFieldDescription` in the
slot. Passing a prop and also its part shows the text twice, and development builds log
[GHOST126](../warnings.md#ghost126). `label` already brings a `GhostFieldError`.

## Invalid and required

Use `required` for a native constraint and `invalid` for your form’s
validation state, as the
[contact form](#native-validation-without-a-schema) does with the browser's
validity. In the [profile form above](#workspace-profile), the error
renders only while the email is invalid. The description remains linked
as the user edits the address.

## Textarea

Use the same label, description, and control parts with `GhostTextarea`.
The profile form uses them for **Bio**. See the
[release notes composer](./textarea.md) for a full textarea workflow.

## Wrapping checkbox label

<GhostExample id="field/checkbox" />

Set `associate="wrap"` on `GhostFieldLabel` when the control lives inside the
label. The default `associate="reference"` sets `for` to the generated control id.

## Group related fields

Use [`GhostFieldset`](./fieldset.md) for fields that belong together, such as an
address. It names the group, links the group's hint and error, and shows errors
that belong to the whole group in a `GhostForm`.

```vue
<GhostFieldset name="billing">
  <template #legend>Billing address</template>
  <GhostField name="billing.city">…</GhostField>
</GhostFieldset>
```

### Use a native fieldset

A plain `<fieldset>` works too. You then link the messages yourself, as here:

<GhostExample id="field/billing-address" />

The **Billing address** legend names the native fieldset. Each input keeps its own label and hint. Open **Example settings** to disable the section or show a group or city error. **Save address** displays the entries from the native form. Disabling the fieldset preserves typed values and omits them from submission. An enabled control inside its first legend still participates.

For a single radio question, put one legend directly inside the radio group. Arrow keys select the value submitted under `cadence`.

```vue
<GhostRadioGroup as="fieldset" name="cadence" default-value="annual">
  <legend>Billing cadence</legend>
  <label><GhostRadioGroupItem value="monthly" /> Monthly</label>
  <label><GhostRadioGroupItem value="annual" /> Annual</label>
</GhostRadioGroup>
```

## Using `GhostField` inside `GhostForm`

Pass a canonical dot-path `name` prop when composing `GhostField` inside
[`GhostForm`](/components/form) so `invalid` state, `<GhostFieldError />` text,
and blur/change tracking wire automatically while standalone fields (outside
`GhostForm`, or inside `GhostForm` without `name`) stay prop-driven. Explicit
`:invalid="true"` or `:invalid="false"` on `GhostField` always overrides form
state.

A [`GhostDatePickerInput`](/components/date-picker#use-with-ghostform) inside a
field also reports its own errors there, with or without a form: a rejected
date marks the field invalid and shows the picker's reason in
`<GhostFieldError />`.

## Customize with headless fields

Import the field parts from `@ghostvue/vue` for your own layout or styles.

### Basic labeled input

<GhostExample id="field/basic" />

### Headless validation and textarea

<GhostExample id="field/invalid" />

<GhostExample id="field/textarea" />

### Headless address fieldset

For headless styling, keep the fieldset and legend and import the field parts from `@ghostvue/vue`. A plain labelled native input can also receive the field control slot props.

<GhostExample id="field/billing-address-headless" />

### Styling hooks

Parts expose `data-part="label" | "description" | "error" | "control"`.
Themed CSS stacks children with spacing tokens under `.ghost-theme` or
`.ghost-themed-scope`.

<!-- @generated docs-api:styling/ghost-field begin -->

<!-- Source: styling in packages/vue/manifests/ghost-field.manifest.json, packages/vue/manifests/ghost-field-control.manifest.json, packages/vue/manifests/ghost-field-description.manifest.json, packages/vue/manifests/ghost-field-error.manifest.json, packages/vue/manifests/ghost-field-label.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component               | Hook                             | Description                                                                                      |
| ----------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------ |
| `GhostField`            | `data-part="root"`               | Grouping container on GhostField.                                                                |
| `GhostField`            | `data-state="invalid"`           | Root invalid state; wins over disabled.                                                          |
| `GhostField`            | `data-state="disabled"`          | Root disabled state when not invalid.                                                            |
| `GhostFieldDescription` | `data-part="description"`        | Host element for the description text; hidden while the slot has no renderable content.          |
| `GhostFieldError`       | `data-part="error"`              | Host element for the error message; role=alert while it has content, hidden otherwise.           |
| `GhostFieldLabel`       | `data-part="label"`              | The label element (or the as element), associated with the field control.                        |
| `GhostFieldLabel`       | `data-part="required-indicator"` | Decorative asterisk (aria-hidden) while the field or label is required and showRequired is true. |

The components on this page also set `[aria-invalid]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-field end -->

### Composable

`useGhostField` returns SSR-stable ids and state for custom layouts that still
use the field relationship contract.

## API

### `GhostField`

<!-- @generated docs-api:vue/ghost-field begin -->

<!-- Source: packages/vue/manifests/ghost-field.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type      | Default | Description                                                                                                                     |
| ------------- | --------- | ------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `description` | `string`  | —       | Hint text. Renders a `GhostFieldDescription` after the label and before the slot.                                               |
| `disabled`    | `boolean` | `false` | Propagates disabled semantics to the control.                                                                                   |
| `error`       | `string`  | —       | First message of the field. While it is not empty, the field is invalid, unless `invalid` is `false`. The form is not affected. |
| `id`          | `string`  | —       | Optional control id override for label association.                                                                             |
| `invalid`     | `boolean` | —       | Propagates invalid semantics and root data-state.                                                                               |
| `label`       | `string`  | —       | Label text. Renders a `GhostFieldLabel` before the slot and a `GhostFieldError` after it.                                       |
| `name`        | `string`  | —       | Canonical dot-path key associating this field with an ancestor `GhostForm`.                                                     |
| `required`    | `boolean` | `false` | Propagates required semantics to the control.                                                                                   |

| Slot      | Slot props                                                                                                                                                                    | Description                                                                |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `default` | `control: GhostFieldControlSlotProps`, `dirty: boolean`, `error: string \| undefined`, `errors: readonly string[]`, `invalid: boolean`, `labelId: string`, `touched: boolean` | Field parts (label, description, control, error) in consumer-chosen order. |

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

| Prop           | Type                                               | Default       | Description                                     |
| -------------- | -------------------------------------------------- | ------------- | ----------------------------------------------- |
| `as`           | `GhostFieldLabelElement`                           | `"label"`     | Label element.                                  |
| `associate`    | `GhostFieldLabelAssociate` `'reference' \| 'wrap'` | `"reference"` | `for` association or nested labeling.           |
| `required`     | `boolean`                                          | `false`       | Shows the required marker with root `required`. |
| `showRequired` | `boolean`                                          | `true`        | Toggles the visual required indicator.          |

| Slot      | Slot props | Description                                                          |
| --------- | ---------- | -------------------------------------------------------------------- |
| `default` | —          | Label text. A required marker follows it when the field is required. |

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

- Name the control with `GhostFieldLabel` (`for` or wrap). That does not name a radio
  group, a checkbox group or a slider. Give the label an `id` and pass it to the
  control as `aria-labelledby`, or use a `<legend>` in the group.
- Hints and errors are linked with `aria-describedby`.
- Invalid uses native `aria-invalid` / `invalid` on library controls.
- Field does not trap focus or handle keyboard input; the control does.
