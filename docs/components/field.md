# GhostField

`GhostField` connects a single control with its label, description, and
validation message. Import the compound parts from `@ghostvue/vue` for headless
use, or from `@ghostvue/themes` when you want the default vertical stack styles.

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

For headless styling, keep the fieldset and legend and import the field parts from `@ghostvue/vue`. A plain labelled native input can also receive the field control slot props.

<GhostExample id="field/billing-address-headless" />

## Workspace profile

<GhostExample id="field/profile-settings" />

The profile form composes themed `GhostField` with `GhostInput` and
`GhostTextarea`: required fields mark their labels, the seeded invalid support
email links its error via `aria-describedby`, and the disabled organization ID
mutes its label while disabling the underlying control. Actions stack at full
width on narrow previews.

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

| Prop       | Type      | Default | Description                                                                 |
| ---------- | --------- | ------- | --------------------------------------------------------------------------- |
| `disabled` | `boolean` | `false` | Propagates disabled semantics to the control.                               |
| `id`       | `string`  | —       | Optional control id override for label association.                         |
| `invalid`  | `boolean` | —       | Propagates invalid semantics and root data-state.                           |
| `name`     | `string`  | —       | Canonical dot-path key associating this field with an ancestor `GhostForm`. |
| `required` | `boolean` | `false` | Propagates required semantics to the control.                               |

| Slot      | Slot props                                                                                                          | Description                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `default` | `dirty: boolean`, `error: string \| undefined`, `errors: readonly string[]`, `invalid: boolean`, `touched: boolean` | Field parts (label, description, control, error) in consumer-chosen order. |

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

## Using `GhostField` inside `GhostForm`

Pass a canonical dot-path `name` prop when composing `GhostField` inside
[`GhostForm`](/components/form) so `invalid` state, `<GhostFieldError />` text,
and blur/change tracking wire automatically while standalone fields (outside
`GhostForm`, or inside `GhostForm` without `name`) stay prop-driven. Explicit
`:invalid="true"` or `:invalid="false"` on `GhostField` always overrides form
state.

## Composable

`useGhostField` returns SSR-stable ids and state for custom layouts that still
use the field relationship contract.
