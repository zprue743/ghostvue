# GhostInputGroup

`GhostInputGroup` puts a prefix, a unit or a button in the same frame as a text
input. `GhostInputGroupText` is the text beside the input. The group connects
that text to the input, so a screen reader reads the unit with the value, and
pressing the text focuses the input. Import both from `@ghostvue/themes` for the
default look, or from `@ghostvue/vue` for headless use.

<GhostExample id="input-group/address" />

The label comes from [`GhostField`](./field.md) and stays the input's only name.
The prefix is read as a description, and only `status.example.com` is submitted.

## Basic use

Bind the slot props of `GhostFieldControl` to the group, then the group's slot
props to the input:

```vue
<GhostFieldControl v-slot="field">
  <GhostInputGroup v-slot="control" v-bind="field">
    <GhostInputGroupText>https://</GhostInputGroupText>
    <GhostInput v-bind="control" v-model="host" name="host" />
  </GhostInputGroup>
</GhostFieldControl>
```

The slot props are `id`, `disabled`, `invalid`, `required`, `aria-describedby`
and `aria-invalid`. If you forget `v-bind="control"`, development logs
[`GHOST170`](../warnings.md#ghost170).

Put the input directly in the group, not in an element of your own, because the
themed frame styles only an input that is its child.

The order in the template is the order on screen. Text before the input leads and
text after it trails, in both writing directions.

Importing the parts from `@ghostvue/themes` loads every style they need. If you
import them from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, `@ghostvue/themes/recipes/input-group.css` and
`@ghostvue/themes/recipes/input.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

## Units

<GhostExample id="input-group/unit" />

The description is read in this order: the texts, the hint, then the error. Here
that is "seconds", "Between 1 and 120." and, for a wrong value, "Enter a whole
number from 1 to 120."

The unit is not submitted, so put it in the field name, such as
`timeoutSeconds`. When a spoken form would be unclear, write it out: use
"gigabytes", or put [visually hidden](./visually-hidden.md) text beside "GB".

For a number with steppers, use
[`GhostNumberInput`](./number-input.md#locale-and-format-parsing-contract) with
`formatOptions` instead of a group.

## Icons

Set `decorative` on a text that only repeats the label or holds an icon. It is
hidden from screen readers and left out of the description, and pressing it still
focuses the input:

```vue
<GhostInputGroupText decorative>
  <GhostIcon path="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5" />
</GhostInputGroupText>
```

## Buttons

Put a [`GhostButton`](./button.md) in the group as an ordinary child, as in the
first example. It keeps its own name, Tab stop and focus ring, and it never
submits the form, because its `type` is `button`. Use a button one size smaller
than the group, so the frame keeps its height. With a coarse pointer the button
grows to 44px and the frame grows with it.

The group does not disable its buttons, because copying a read-only value is
still useful. Set `disabled` on the button when it can't act.

There is no built-in clear button. Write one with the
[clearable search rules](./input.md#separate-parts): clear your `v-model`, then
focus the input.

## Sizes and states

<GhostExample id="input-group/states" />

`size` and `block` go on the group. The input's own `size` and `block` have no
effect inside it. The frame shows hover, focus, invalid, read-only and disabled
as [`GhostInput`](./input.md) does. The focus ring is on the frame only while the
input has focus.

Visual props exist only on the themed group:

<!-- @generated docs-api:themes/ghost-input-group begin -->

<!-- Source: packages/themes/manifests/ghost-input-group.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostInputGroup` API, which it forwards:

| Prop    | Type                   | Default | Description                                                                |
| ------- | ---------------------- | ------- | -------------------------------------------------------------------------- |
| `size`  | `'sm' \| 'md' \| 'lg'` | `"md"`  | Size of the frame and the input in it. The input's own size has no effect. |
| `block` | `boolean`              | `false` | Stretch to the available inline size via data-block.                       |

<!-- @generated docs-api:themes/ghost-input-group end -->

Long text wraps in its own space, and the input keeps at least half of the width. In a
narrow group it gives up some of that, down to `4rem`, before a word such as `https://` breaks.
Put anything longer than a word or two in the label or the hint.

## What can go in a group

One `GhostInput`, `GhostDatePickerInput` or `GhostTimePickerInput`, or one native text
`<input>`. `GhostNumberInput`, `GhostTagsInput`, `GhostSelect` and `GhostCombobox` own
their layout, so don't use them as the main control. A `GhostSelect` with its own name
can sit beside the input.

The button of a [date](./date-picker.md#frame) or [time](./time-picker.md) input goes
in the group as well. It is as tall as the frame, and the calendar or the list opens at
the edge of the frame. Give each date of a range its own group.

Don't wrap the group in a `<label>`, because the texts would join the input's
name.

## Advanced: headless use

<GhostExample id="input-group/headless" />

`@ghostvue/vue` renders a `<div>` and `<span>` elements with no styles. A native
input takes the same slot props. The group has no role and no name of its own.

### Component refs

The group's ref exposes `element` and `focus(options?)`, which focuses the input.
The text's ref exposes `element`.

### Styling hooks

<!-- @generated docs-api:styling/ghost-input-group begin -->

<!-- Source: styling in packages/vue/manifests/ghost-input-group.manifest.json, packages/vue/manifests/ghost-input-group-text.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component             | Hook                    | Description                                                   |
| --------------------- | ----------------------- | ------------------------------------------------------------- |
| `GhostInputGroup`     | `data-part="root"`      | The group element around the control and the parts beside it. |
| `GhostInputGroup`     | `data-state="invalid"`  | The invalid prop is set. Wins over disabled.                  |
| `GhostInputGroup`     | `data-state="disabled"` | The disabled prop is set. Omitted while invalid.              |
| `GhostInputGroupText` | `data-part="text"`      | The text beside the control.                                  |

<!-- @generated docs-api:styling/ghost-input-group end -->

## API

### GhostInputGroup

<!-- @generated docs-api:vue/ghost-input-group begin -->

<!-- Source: packages/vue/manifests/ghost-input-group.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type      | Default | Description                                                                                |
| ---------- | --------- | ------- | ------------------------------------------------------------------------------------------ |
| `disabled` | `boolean` | `false` | Passed to the control. Also turns off pressing the group to focus it, and sets data-state. |
| `id`       | `string`  | —       | ID of the control, not of the group element. Generated when omitted.                       |
| `invalid`  | `boolean` | `false` | Passed to the control with aria-invalid. Wins over disabled in data-state.                 |
| `required` | `boolean` | `false` | Passed to the control.                                                                     |

| Slot      | Slot props                                                                 | Description                                                                                    |
| --------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `default` | `disabled: boolean`, `id: string`, `invalid: boolean`, `required: boolean` | Texts, one text control and buttons, in reading order. Spread the slot props onto the control. |

<!-- @generated docs-api:vue/ghost-input-group end -->

`aria-describedby` and `aria-invalid` on the group go to the control. Every other
attribute stays on the group element.

### GhostInputGroupText

<!-- @generated docs-api:vue/ghost-input-group-text begin -->

<!-- Source: packages/vue/manifests/ghost-input-group-text.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop         | Type      | Default | Description                                                                                           |
| ------------ | --------- | ------- | ----------------------------------------------------------------------------------------------------- |
| `decorative` | `boolean` | `false` | Hides the text from screen readers and leaves it out of the description. For icons and repeated text. |

| Slot      | Slot props | Description                                 |
| --------- | ---------- | ------------------------------------------- |
| `default` | —          | Short text, or an icon with decorative set. |

<!-- @generated docs-api:vue/ghost-input-group-text end -->

## Accessibility

- The input keeps its native role and its label. The texts are descriptions.
- Tab moves through the input and the buttons in reading order. The group adds no
  key handling.
- Pressing a text or the empty frame with the main mouse button or a finger
  focuses the input. Pressing a button, a link or another focusable part does
  only what that part does.
- Server markup has the hint and error in `aria-describedby`. The texts are added
  when the page hydrates.

NVDA and VoiceOver checks have not been recorded yet. See the
[GhostInputGroup specification](/specs/input-group#input-group-component-amendment)
for the full contract.
