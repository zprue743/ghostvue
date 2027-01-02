# GhostRadioGroup

`GhostRadioGroup` is a native radio group with `GhostRadioGroupItem` parts.
Keyboard and tab order use the platform same-`name` radio model (arrow keys move
focus and select). Import from `@ghostvue/vue` for headless use, or from
`@ghostvue/themes` for the default visual treatment.

<GhostExample id="radio-group/deployment-tier" />

The deployment selector pairs a vertical `GhostRadioGroup` for compute tiers
(including a disabled enterprise option) with a compact `size="sm"` horizontal
group for billing cadence.

Focus **Pro** and press Down Arrow to move focus and selection to **Starter**,
skipping the disabled **Enterprise** option. Choose a billing cadence and
select **Update plan** to see both selected values.

## Basic use

Wrap each item in a `<label>` or associate labels with `for`/`id`. A shared
`name` enables native form submission. When `name` is omitted, the group still
generates a stable shared `name` so items behave as one native group; pass an
explicit `name` for forms you intend to submit.

## Field integration

Spread `GhostFieldControl` slot props onto the group root. This links the
description and the error, but a `<label>` cannot name a `<fieldset>`. Give the
field label an `id` and point the group at it:

```vue
<GhostField>
  <GhostFieldLabel id="channel-label">Alert channel</GhostFieldLabel>
  <GhostFieldControl v-slot="field">
    <GhostRadioGroup v-bind="field" aria-labelledby="channel-label">
      <label><GhostRadioGroupItem value="email" /> Email</label>
      <label><GhostRadioGroupItem value="sms" /> SMS</label>
    </GhostRadioGroup>
  </GhostFieldControl>
</GhostField>
```

A `<legend>` inside the group works too, without a field label. Per-option labels
stay local to each item input. See the [Field guide](./field.md) for how the
description and error are associated.

## Forms and reset

`defaultValue` is the form-reset seed. A native `reset` on the owner form
restores that mounted value. Try the native reset in the
[headless form recipe](#headless-field-and-form-recipes).

## No choice and clearing {#clearing}

<GhostExample id="radio-group/clear-answer" />

A radio cannot be unchecked by selecting it again. When "nothing" is a valid answer,
offer an option for it, such as "No preference". To let people take an answer back,
add a button that sets the model to `undefined`. The group then submits nothing, and
`required` fails again until something is chosen.

Focus stays where it is, and screen readers announce nothing on their own, so say in a
status message that the answer was cleared. On a form reset, a group without a
`defaultValue` keeps your model. Set it to `undefined` in your `reset` handler.

Start the model at `''` instead of `undefined` if its first value can come from your
app, for example from saved data that arrives late. Otherwise the group reports
[GHOST001](../warnings.md#ghost001).

## Choice cards

<GhostExample id="radio-group/room-chooser" />

`GhostRadioCard` is a card-shaped member of `GhostRadioGroup`. Its root is a
native `<label>` around a `GhostRadioGroupItem`, so a click anywhere on the card
(the name, the detail line, or the padding) selects it, with no script. The
group keeps its model, form submission, reset, and arrow-key behavior, because
the input inside the card is the same item the group already manages. Cards and
plain items can share one group.

The default slot is the option's name and the `description` slot is its detail.
The card root carries `data-state="checked"` while selected and `data-disabled`
when the card or the group is disabled, so its own styles need no `:has()`. The
themed card draws a doubled primary border and a light tint when selected, one
focus ring on the card, and keeps the radio dot as the cue that does not rely on
color. In forced colors, the selected card keeps the thicker `Highlight` border.

See [choice cards](/components/choice-card) for when to use them, naming, and the
disabled and invalid states.

Arrange cards with CSS on the group root, as the example does with a grid.
`class`, `style`, and `data-visual-state` stay on the card root; every other
attribute and listener, such as `id`, `aria-*`, `data-*`, or `@change`, goes to
the inner radio.

## Themed use

<GhostExample id="radio-group/themed" />

The themed wrapper adds `size` on the group (layout density). Item radios pick
up the default ring and dot styles. A radio that comes first in its `<label>`, or first
and right before it, lines up with the fields above it, like the
[checkbox](/components/checkbox#themed-use). A horizontal group makes room for that.
With a `gap` of your own on a horizontal group, use at least `--ghost-space-gap-lg`.

### Error state {#error}

<GhostExample id="radio-group/invalid" />

With `invalid` on the group, or the slot props of `GhostFieldControl`, every themed
radio gets a thicker ring in the danger color, because the error is about the whole
question. In forced colors the thicker ring shows it. Disabled radios don't show
an error.

## Customize with headless radio groups

Use the headless parts from `@ghostvue/vue` when you supply the radio styles.
The basic example's short style block is a starting point to copy: it bolds the
selected option's label through the item's `[data-state="checked"]` hook and
dims disabled options.

<GhostExample id="radio-group/basic" />

### Headless field and form recipes

<GhostExample id="radio-group/field" />

<GhostExample id="radio-group/form" />

### Your own markup with `useGhostRadioGroup` {#use-ghost-radio-group}

`useGhostRadioGroup` from `@ghostvue/vue` holds the chosen value. Give all
radios the same `name`: the browser then handles the arrow keys and submits the
value.

```vue
<script setup lang="ts">
import { useGhostRadioGroup } from '@ghostvue/vue'

const plans = ['Starter', 'Team', 'Business']
const { name, select, isSelected } = useGhostRadioGroup({
  name: 'plan',
  defaultValue: 'Team',
})
</script>

<template>
  <fieldset>
    <legend>Plan</legend>
    <label v-for="plan in plans" :key="plan">
      <input
        type="radio"
        :name="name"
        :value="plan"
        :checked="isSelected(plan)"
        @change="select(plan)"
      />
      {{ plan }}
    </label>
  </fieldset>
</template>
```

Register each radio with `registerItem(value, disabled, () => element)` when one
of them can be disabled, when a parent controls the value and may refuse a
change, or when the form can be reset. Then `isItemDisabled` knows the state of
each radio, and `applyFormReset`, called from your `reset` listener, puts the
radios back to the first value. Call `unregisterItem` when a radio leaves.

## Styling hooks

<!-- @generated docs-api:styling/ghost-radio-group begin -->

<!-- Source: styling in packages/vue/manifests/ghost-radio-group.manifest.json, packages/vue/manifests/ghost-radio-card.manifest.json, packages/vue/manifests/ghost-radio-group-item.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component             | Hook                                         | Description                                                                                                                                                            |
| --------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostRadioGroup`     | `data-state="invalid"`                       | Group is invalid. Wins over disabled when both apply; the root also carries aria-invalid.                                                                              |
| `GhostRadioGroup`     | `data-state="disabled"`                      | Whole group disabled and not invalid. Absent when the group is enabled and valid.                                                                                      |
| `GhostRadioGroup`     | `data-orientation`: `horizontal`, `vertical` | Resolved orientation on the root. Always present.                                                                                                                      |
| `GhostRadioCard`      | `data-part="root"`                           | Native &lt;label&gt; card root. Carries the selected and disabled state.                                                                                               |
| `GhostRadioCard`      | `data-part="label"`                          | Span holding the default slot. The input is named by it through aria-labelledby.                                                                                       |
| `GhostRadioCard`      | `data-part="description"`                    | Span holding the description slot, rendered only when the slot is provided. Joins the input's aria-describedby.                                                        |
| `GhostRadioCard`      | `data-state="checked"`                       | data-state="checked" on the root while the option is selected. Omitted otherwise.                                                                                      |
| `GhostRadioCard`      | `data-disabled` (presence)                   | data-disabled on the root when the card or the group is disabled. A &lt;fieldset disabled&gt; ancestor does not set it; match :has(&gt; input:disabled) for that case. |
| `GhostRadioGroupItem` | `data-part="item"`                           | Native radio input.                                                                                                                                                    |
| `GhostRadioGroupItem` | `data-state="checked"`                       | Selected option. Omitted while unselected; native :disabled marks an unavailable option.                                                                               |

<!-- @generated docs-api:styling/ghost-radio-group end -->

## API

### `GhostRadioGroup`

<!-- @generated docs-api:vue/ghost-radio-group begin -->

<!-- Source: packages/vue/manifests/ghost-radio-group.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                                                      | Default      | Description                                                                                       |
| -------------- | --------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------- |
| `as`           | `GhostRadioGroupElement`                                  | `"fieldset"` | Root host. Non-fieldset hosts use `role="radiogroup"`.                                            |
| `defaultValue` | `string`                                                  | —            | Initial value when uncontrolled; omitted means none checked. Form reset restores this seed.       |
| `disabled`     | `boolean`                                                 | `false`      | Disables the group.                                                                               |
| `invalid`      | `boolean`                                                 | `false`      | Sets `aria-invalid` on the root for Field.                                                        |
| `modelValue`   | `string`                                                  | —            | Controlled selected value. Omit for uncontrolled use. After a value, `undefined` means no choice. |
| `name`         | `string`                                                  | —            | Shared native `name`; generated when omitted.                                                     |
| `orientation`  | `GhostRadioGroupOrientation` `'horizontal' \| 'vertical'` | `"vertical"` | Themed layout (`data-orientation`); not keyboard behavior.                                        |
| `required`     | `boolean`                                                 | `false`      | Native required on item inputs.                                                                   |

| Slot      | Slot props | Description                                                                      |
| --------- | ---------- | -------------------------------------------------------------------------------- |
| `default` | —          | `GhostRadioGroupItem` inputs, usually each wrapped in a `<label>` that names it. |

<!-- @generated docs-api:vue/ghost-radio-group end -->

<!-- @generated docs-api:themes/ghost-radio-group begin -->

<!-- Source: packages/themes/manifests/ghost-radio-group.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostRadioGroup` API, which it forwards:

| Prop   | Type                   | Default | Description                                                                              |
| ------ | ---------------------- | ------- | ---------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Group layout density. The default omits data-size so CSS can treat a missing hook as md. |

<!-- @generated docs-api:themes/ghost-radio-group end -->

### `GhostRadioGroupItem`

<!-- @generated docs-api:vue/ghost-radio-group-item begin -->

<!-- Source: packages/vue/manifests/ghost-radio-group-item.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type      | Default  | Description                                |
| ---------- | --------- | -------- | ------------------------------------------ |
| `disabled` | `boolean` | `false`  | Disables this option only.                 |
| `value`    | `string`  | Required | Option value; must be unique in the group. |

<!-- @generated docs-api:vue/ghost-radio-group-item end -->

### `GhostRadioCard`

<!-- @generated docs-api:vue/ghost-radio-card begin -->

<!-- Source: packages/vue/manifests/ghost-radio-card.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type      | Default  | Description                                                                                    |
| ---------- | --------- | -------- | ---------------------------------------------------------------------------------------------- |
| `disabled` | `boolean` | `false`  | Disables this card. The card is also disabled when the group is.                               |
| `value`    | `string`  | Required | Option value, passed to the inner radio. Stable, unique in the group, and the submitted value. |

| Slot          | Slot props | Description                                                             |
| ------------- | ---------- | ----------------------------------------------------------------------- |
| `default`     | —          | The option's accessible name. Phrasing content only.                    |
| `description` | —          | Supporting detail, announced as the description. Phrasing content only. |

<!-- @generated docs-api:vue/ghost-radio-card end -->

<!-- @generated docs-api:themes/ghost-radio-card begin -->

<!-- Source: packages/themes/manifests/ghost-radio-card.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostRadioCard` API, which it forwards.

<!-- @generated docs-api:themes/ghost-radio-card end -->

## Accessibility

- Default root: `fieldset` (native group). Name it with a `legend`, or
  with `aria-labelledby` pointing at a visible label. Inside a `GhostField` it needs
  one of the two as well.
- Native group: one tab stop; arrow keys move focus and select among items with a
  shared `name`. RTL follows the root or ancestor `dir`.

- Choice cards keep the native radio as the focus target, so keyboard behavior
  is unchanged. The card's name is only its default slot text, through
  `aria-labelledby`, and the `description` slot is the accessible description.
  A consumer `aria-labelledby` replaces the generated one; a consumer
  `aria-describedby` is added after the description. Name a card with its
  default slot, not `aria-label`.
- Card content must be phrasing content (text, `strong`, `em`, `img`, badges),
  because the card is a `<label>`. Do not put links, buttons, or other controls
  inside a card; put actions such as "View photos" next to the group.

See the [specification](/specs/radio-group) and the
[choice cards specification](/specs/choice-card) for the full contracts.
