# GhostFieldset

`GhostFieldset` groups related fields under one legend, such as a billing address.
It renders a native `<fieldset>` and links the group's hint and error to it. Import
it from `@ghostvue/themes` for the default look, or from `@ghostvue/vue` for
headless use.

<GhostExample id="fieldset/billing" />

```vue
<GhostFieldset name="billing">
  <template #legend>Billing address</template>
  <template #description>Use the address on your invoice.</template>
  <GhostField name="billing.city">…</GhostField>
  <GhostField name="billing.postcode">…</GhostField>
</GhostFieldset>
```

Each field inside keeps its own label, hint and error. The hint and error slots
belong to the group, so don't use `GhostFieldDescription` or `GhostFieldError` for
them.

Importing `GhostFieldset` from `@ghostvue/themes` loads every style it needs. If
you import it from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/fieldset.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

A plain `<fieldset>` still works. See
[the native version](./field.md#group-related-fields) in the Field guide.

## Name the group

Fill the `legend` slot. A screen reader says it when someone enters the group, so
keep it short and put instructions in the hint. If the group has no visible name,
pass `aria-label` or `aria-labelledby`. Without any of these, development logs
[`GHOST172`](../warnings.md#ghost172).

The legend can hold a heading, so people can find the group in the page outline:

<GhostExample id="fieldset/states" />

The group draws no frame. Put it in a [`GhostCard`](./card.md) for one.

Don't wrap a single question in a fieldset. `GhostRadioGroup` and
`GhostCheckboxGroup` [name themselves](./radio-group.md).

## Show an error of the whole group

Some rules are about several fields together. In [`GhostForm`](./form.md), give
such an issue the path of the object, and give the group the same `name`:

```ts
{ message: 'Check the city and postal code together.', path: ['billing'] }
```

The group shows the message after a failed submit. With `validateOn="blur"` it also
appears when focus leaves the group. With `validateOn="change"` it waits for the
submit, because an edit inside the object doesn't count as a change of the group.
After a submit, every edit checks the group again.

Without a form, set `invalid` and fill the `error` slot yourself. The slot also
receives `message` and `errors` from the form, if you want to show them in your own
way. Text in the slot doesn't make the group invalid, and `:invalid="false"` hides
the form's errors.

## Disable a group

<GhostExample id="fieldset/disabled" />

`disabled` turns off every native control inside and leaves the group out of the
submit. What people typed stays. A control in the legend keeps working, which is a
rule of the native element.

A native fieldset can't reach every component. Give these their own `disabled` as
well:

- `GhostListbox` and `GhostTree`, which have no native form control. A disabled
  listbox stays one Tab stop, so people can still find it.
- `GhostDatePicker`, because an empty `required` value would still stop
  `GhostForm` from submitting.
- `GhostSlider`, because its thumb would stay a Tab stop.

## Advanced: headless use

<GhostExample id="fieldset/headless" />

The headless component keeps the browser's border and padding. Browsers also keep a
fieldset at least as wide as its widest content, so set `min-inline-size: 0` in
your styles.

### Component refs

The ref exposes `element` (the native fieldset).

### Styling hooks

<!-- @generated docs-api:styling/ghost-fieldset begin -->

<!-- Source: styling in packages/vue/manifests/ghost-fieldset.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component       | Hook                      | Description                                                                              |
| --------------- | ------------------------- | ---------------------------------------------------------------------------------------- |
| `GhostFieldset` | `data-part="root"`        | The fieldset.                                                                            |
| `GhostFieldset` | `data-part="legend"`      | The legend, always the first child.                                                      |
| `GhostFieldset` | `data-part="description"` | The hint. Omitted when it is empty.                                                      |
| `GhostFieldset` | `data-part="error"`       | The group error. Omitted when it is empty.                                               |
| `GhostFieldset` | `data-state="invalid"`    | The invalid prop is true, or the form has an error for the group and invalid is omitted. |

<!-- @generated docs-api:styling/ghost-fieldset end -->

## API

<!-- @generated docs-api:vue/ghost-fieldset begin -->

<!-- Source: packages/vue/manifests/ghost-fieldset.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type      | Default | Description                                                                                                                |
| ---------- | --------- | ------- | -------------------------------------------------------------------------------------------------------------------------- |
| `disabled` | `boolean` | `false` | Disables every native control in the group and omits it from form submit.                                                  |
| `id`       | `string`  | —       | ID of the fieldset and base for its message IDs. Generated when omitted.                                                   |
| `invalid`  | `boolean` | —       | True marks the group invalid and false hides its form errors. Omit it to follow the form.                                  |
| `name`     | `string`  | —       | Dot path of the group in an ancestor GhostForm, such as billing. Ignored without a form, and not rendered as an attribute. |

| Slot          | Slot props                                                                    | Description                                                                                                     |
| ------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `default`     | `error: string \| undefined`, `errors: readonly string[]`, `invalid: boolean` | The fields.                                                                                                     |
| `description` | —                                                                             | Hint after the legend, in a div.                                                                                |
| `error`       | `errors: readonly string[]`, `message: string \| undefined`                   | Group error after the hint, in a div with role=alert. Without the slot, the first form error for name is shown. |
| `legend`      | —                                                                             | Name of the group. Always the first child. It may hold a heading.                                               |

<!-- @generated docs-api:vue/ghost-fieldset end -->

<!-- @generated docs-api:themes/ghost-fieldset begin -->

<!-- Source: packages/themes/manifests/ghost-fieldset.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostFieldset` API, which it forwards.

<!-- @generated docs-api:themes/ghost-fieldset end -->

`class` and native attributes go to the fieldset. `name` is not rendered, so it
never adds an entry to the submit.

## Accessibility

- The group is named by its legend alone. Its description is your own
  `aria-describedby` first, then the hint, then the error, and only while they are
  there.
- `aria-invalid` marks the group while it has an error. After a failed submit,
  `GhostForm` moves focus to the first field of the group if the group comes first.
- An error is announced when it appears.
- The group adds no Tab stop.

NVDA with Firefox and VoiceOver with Safari checks have not been recorded yet. See
the [fieldset specification](/specs/fieldset#fieldset-component-amendment) for the
full contract.
