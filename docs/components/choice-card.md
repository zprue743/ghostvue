# Choice cards

`GhostRadioCard` and `GhostCheckboxCard` are card-shaped options for
`GhostRadioGroup` and `GhostCheckboxGroup`. The whole card is the click target,
and it shows its own selected state. Import the cards and their groups from
`@ghostvue/themes`. To style them yourself, see
[Advanced: headless cards](#advanced-headless-cards).

## Choose a plan and add-ons {#plan-and-add-ons}

<GhostExample id="radio-card/plan-and-add-ons" />

Click anywhere on a card: the name, the detail line, or the padding. **Plan** is
a radio group, so choosing **Studio** clears **Team**. **Add-ons** is a checkbox
group, so each card toggles alone. **Single sign-on** is disabled and ignores
clicks. Press **Continue** before choosing a plan to see the error state.

## When to use a card {#when-to-use}

Use cards when each option needs a line of detail to choose between them, such
as a price, a limit, or a delivery time, and there are only a few options.

| Choice                                     | Use                                                                                 |
| ------------------------------------------ | ----------------------------------------------------------------------------------- |
| One of a few options that need explaining  | `GhostRadioCard` in `GhostRadioGroup`                                               |
| Any number of options that need explaining | `GhostCheckboxCard` in `GhostCheckboxGroup`                                         |
| Options with short labels and no detail    | Plain [radios](/components/radio-group) or [checkboxes](/components/checkbox-group) |
| A long list of options                     | [`GhostSelect`](/components/select) or [`GhostCombobox`](/components/combobox)      |
| A single "I agree" choice                  | One [`GhostCheckbox`](/components/checkbox) in a label                              |
| A card that opens a page or runs a command | [`GhostCard`](/components/card) as a link or button                                 |

A card must sit inside its own kind of group and throws during setup without
one. Cards and plain items can share a group.

## Name the group and each card {#naming}

Give the group a visible question. The default root is a `<fieldset>`, so put a
`<legend>` first inside it, or point `aria-labelledby` at a visible
label. A [`GhostField`](/components/field) label
[needs `aria-labelledby` too](/components/radio-group#field-integration).

```vue
<GhostRadioGroup v-model="plan" name="plan">
  <legend>Plan</legend>
  <GhostRadioCard value="team">
    Team
    <template #description>Up to 10 seats · $40 a month</template>
  </GhostRadioCard>
</GhostRadioGroup>
```

- **Name:** the default slot is the option's accessible name. Keep it short.
- **Description:** the `description` slot is announced after the name, as the
  input's description. Put prices and limits there.
- **Text only:** a card is a `<label>`, so both slots take phrasing content such
  as text, `strong`, `img`, or a badge. Do not put links, buttons, or other
  controls inside a card. Place an action such as "Compare plans" next to the
  group.
- **`aria-label` has no effect** on a card, because the default slot names it.
  Use `aria-labelledby` to point at other text. Your own `aria-describedby` is
  added after the `description` slot.

## Selection and forms {#selection}

The group owns the value. Bind `v-model` on the group, never on a card: a radio
group holds one string and a checkbox group holds an array of strings. Each
card's `value` is what the form submits under the group's `name`. Form reset
restores the group's `defaultValue`.

To start a radio group with nothing selected, bind `v-model` to a ref that
starts as `undefined`, as the example does. If your code then sets the first
value itself, before the user picks a card, development builds warn
([`GHOST001`](../warnings.md#ghost001)).

`id`, `aria-*`, `data-*`, and listeners such as `@change` go to the input inside
the card. `class` and `style` stay on the card itself.

Arrange the cards with CSS on the group, as the example does with a grid.

## Disabled cards {#disabled}

Set `disabled` on one card, or on the group to disable every card. A disabled
card ignores clicks, is skipped by `Tab` and by the arrow keys, and is left out
of the submitted form, even when it is selected. Say why in the `description`
slot, as **Single sign-on** does. A `<fieldset disabled>` around the group has
the same effect.

## Invalid groups {#invalid}

Set `invalid` on the group, not on a card. The themed cards that are not selected
then draw a danger border, and the radio or checkbox in every card gets a thicker
edge in the danger color, also in forced colors. Color alone does not explain the problem, so show an
error message too and point the group's `aria-describedby` at it.

The example checks the plan on **Continue**. When none is chosen, it marks the
group invalid, shows the message, and moves focus to the first plan card with
the card's `focus()` method. Choosing a plan clears the error.

## Accessibility {#accessibility}

Focus stays on the native radio or checkbox inside the card, and the card draws
the focus ring.

| Key                       | `GhostRadioCard`                                                          | `GhostCheckboxCard`        |
| ------------------------- | ------------------------------------------------------------------------- | -------------------------- |
| `Tab`, `Shift+Tab`        | One stop for the group: the selected card, or an entry card when none is. | One stop per enabled card. |
| `ArrowDown`, `ArrowRight` | Moves to the next enabled card and selects it.                            | No effect.                 |
| `ArrowUp`, `ArrowLeft`    | Moves to the previous enabled card and selects it.                        | No effect.                 |
| `Space`                   | Selects the focused card.                                                 | Toggles the focused card.  |
| `Enter`                   | Submits the form.                                                         | Submits the form.          |

The radio dot or check mark always shows, so the selected state does not depend
on color. In forced colors, a selected card also keeps a thicker border.

## Advanced: headless cards {#advanced-headless-cards}

This section is for teams that bring their own design system. Import the same
names from `@ghostvue/vue` for the markup and behavior without styles.

Style the card root, a `<label>`, through these hooks:

| Hook                                        | Present when                              |
| ------------------------------------------- | ----------------------------------------- |
| `.ghost-radio-card`, `.ghost-checkbox-card` | Always, on the card root.                 |
| `data-state="checked"`                      | The card is selected.                     |
| `data-disabled`                             | The card or its group has `disabled` set. |
| `data-part="label"`                         | Always, on the name.                      |
| `data-part="description"`                   | The `description` slot is used.           |

```css
.ghost-radio-card {
  border: 1px solid GrayText;
  padding: 1rem;
}

.ghost-radio-card[data-state='checked'] {
  border-color: Highlight;
}

.ghost-radio-card:has(> input:focus-visible) {
  outline: 2px solid;
  outline-offset: 2px;
}
```

`data-disabled` does not reflect a `<fieldset disabled>` around the group. Add
`:has(> input:disabled)` to your disabled style to cover it.

## API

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

### `GhostCheckboxCard`

<!-- @generated docs-api:vue/ghost-checkbox-card begin -->

<!-- Source: packages/vue/manifests/ghost-checkbox-card.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type      | Default  | Description                                                                             |
| ---------- | --------- | -------- | --------------------------------------------------------------------------------------- |
| `disabled` | `boolean` | `false`  | Disables this card. The card is also disabled when the group is.                        |
| `value`    | `string`  | Required | Member value, passed to the inner checkbox. An opaque string typed by the owning group. |

| Slot          | Slot props | Description                                                             |
| ------------- | ---------- | ----------------------------------------------------------------------- |
| `default`     | —          | The option's accessible name. Phrasing content only.                    |
| `description` | —          | Supporting detail, announced as the description. Phrasing content only. |

<!-- @generated docs-api:vue/ghost-checkbox-card end -->

<!-- @generated docs-api:themes/ghost-checkbox-card begin -->

<!-- Source: packages/themes/manifests/ghost-checkbox-card.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostCheckboxCard` API, which it forwards.

<!-- @generated docs-api:themes/ghost-checkbox-card end -->

The [radio group](/components/radio-group#api) and
[checkbox group](/components/checkbox-group) pages cover the groups' props,
including `modelValue`, `name`, and `invalid`.

## Specification

See the [choice cards specification](/specs/choice-card) for the full contract.
