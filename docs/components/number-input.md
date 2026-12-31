# GhostNumberInput

`GhostNumberInput` is a locale-aware numeric spinbutton with `v-model`,
`min` / `max` / `step`, increment and decrement buttons, and clamping. Import it
from `@ghostvue/themes` for the default visual treatment. To style the parts
yourself, see [Advanced: headless composition](#advanced-headless-composition).

<GhostExample id="number-input/order-limits" />

The quota form pairs themed `GhostNumberInput` from `@ghostvue/themes` with
`GhostField`: active seats clamp between 1 and 50, the spend cap formats as USD
currency in $50 steps, and the disabled legacy quota scales its stepper buttons
at `size="sm"`.

## Bounds and units {#bounds-and-clamping}

<GhostExample id="number-input/workshop-booking" />

`min` and `max` are inclusive and set `aria-valuemin` / `aria-valuemax`. At a
bound, the stepper button for that direction disables and the arrow keys stop.
Holding a stepper button repeats the step until you let go or reach the bound.
Home and End jump straight to `min` and `max`, and a typed value outside the
range clamps on blur. Because the disabled button is the only visual cue, the
booking card also says in words which limit was reached.

Session length formats with
`{ style: 'unit', unit: 'minute', unitDisplay: 'long' }`, so the field reads "90 minutes" and so does `aria-valuetext`. Seats
need no unit: the label already says what the number counts.

## Keep a number that is out of range {#out-of-range}

<GhostExample id="number-input/stock-order" />

Clamping suits a page size, where any valid number will do. For an amount or a
quantity it changes an answer that the user may not notice. Set
`out-of-range="keep"` to commit the number as typed, and say what is wrong with it:
the component emits and submits the number and does not mark itself invalid. Use a
[`GhostForm`](./form.md) schema, as here, or `invalid` with a `GhostFieldError`.
Stepping still stops at `min` and `max`, and a step from beyond a bound goes back to it.

The `decrement` and `increment` slots replace the `−` and `+` with your own icons. The
buttons keep their names from `messages`, so an icon needs
no text. Do not put a button or link in these slots.

## Size and layout {#themed-use}

<GhostExample id="number-input/themed" />

The number and its stepper buttons share one frame, as tall as a `GhostInput` of
the same size. `size` scales the whole frame, and `block` stretches it to the
width of its container. Without `block`, the control fits about
eight digits in a toolbar or table cell and fills a `GhostField`; see
[form control widths](../themes/default.md#form-control-widths). `class` and
`style` go to a frame around the whole control, so an `inline-size` there sizes
the field and its buttons together. Other attributes, such as `id`, `name` and
`aria-*`, still reach the text input. The retry delay formats in seconds and
names its buttons for the action they take.

<!-- @generated docs-api:themes/ghost-number-input begin -->

<!-- Source: packages/themes/manifests/ghost-number-input.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostNumberInput` API, which it forwards:

| Prop    | Type                   | Default | Description                                                                                                             |
| ------- | ---------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------- |
| `size`  | `'sm' \| 'md' \| 'lg'` | `"md"`  | Control size. Default omits data-size.                                                                                  |
| `block` | `boolean`              | `false` | Fill the container's inline size via data-block. Without it the control fits about eight digits and fills a GhostField. |

<!-- @generated docs-api:themes/ghost-number-input end -->

## Field integration {#field}

Bind the `GhostFieldControl` slot props to the spinbutton with `v-bind`, as the
examples above do, so the field's label, description and invalid state reach
the spinbutton itself rather than the stepper buttons.

## Committing values {#v-model}

`v-model` emits `update:modelValue` when a value commits (blur after typing,
Enter, buttons, or keyboard stepping). While typing, the draft text is local
until commit.

Moving focus through the field commits nothing. A value shown as `13%` stays
`0.126` in the model and in submitted form data until someone edits or steps it,
and a value you set while the field has focus replaces the one on screen unless
there is unfinished typing.

## Locale and format parsing contract

`GhostNumberInput` formats and round-trip parses `Intl.NumberFormat` outputs for
`notation: 'standard'` (the default) across `decimal`, `currency` (including
`currencySign: 'accounting'`), `percent`, and `unit` styles:

- **Affixes and signs**: Currency symbols/codes, unit labels, percent signs,
  accounting parentheses `(...)`, `signDisplay` markers, and Unicode bidi
  control characters are stripped based on `Intl.NumberFormat.formatToParts`.
  Drafts with or without the configured currency/unit/percent affixes parse to
  the same numeric model value.
- **Percent scaling**: In `style: 'percent'`, both `60%` and plain `60` commit
  to `modelValue = 0.6` (and submit `0.6` via the hidden form input).
- **Localized digits**: Both the locale's `numberingSystem` digits (such as
  Eastern Arabic-Indic `٠–٩` or Persian `۰–۹`) and ASCII `0–9` are accepted.
- **Grouping**: Locale group separators are optional, but when present they must
  match the locale's grouping sizes (for example, `1.234,5` is valid in `de-DE`,
  while malformed grouping like `1.5` in `de-DE` is rejected and reverts to the
  last committed value).
- **Non-standard notations**: `compact`, `scientific`, and `engineering`
  notations are outside the editing contract and are not parsed.

To show a unit with the value, such as "30 seconds", use
`{ style: 'unit', unit: 'second', unitDisplay: 'long' }` rather than placing
text beside the control. The formatted unit then appears in the field and in
`aria-valuetext`. The [input group recipe](./input.md#add-a-unit-icon-or-clear-button)
is for text inputs, not for `GhostNumberInput`.

## Accessibility

Follows the [WAI-ARIA spinbutton pattern](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/).
Arrow keys, Home, End, and Page Up/Down adjust the value while the spinbutton is
focused. With Alt, Control, or Command held, those keys keep their text editing
and browser behavior, and Shift+Home and Shift+End select text. Tab targets the spinbutton only; buttons are pointer and
programmatic accessories (`tabindex="-1"`). Give the buttons specific names when a
form has several spinbuttons:
`:messages="{ decrement: 'Fewer seats', increment: 'More seats' }"`.

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, the headless `GhostNumberInput`
from `@ghostvue/vue` renders the same spinbutton and buttons with no styles.

### Basic use

<GhostExample id="number-input/basic" />

The spinbutton is a text field with `role="spinbutton"`. Pair it with a visible
label (or `aria-label` / `aria-labelledby`). Native attributes fall through to
the text field, not the surrounding buttons.

### Headless bounds {#headless-bounds}

<GhostExample id="number-input/bounds" />

Increment and decrement disable at `min` and `max`. Typed values clamp on blur,
unless you set [`out-of-range="keep"`](#out-of-range).

### GhostField {#ghostfield}

<GhostExample id="number-input/field" />

Bind `GhostFieldControl` slot props to the spinbutton input through `v-bind`.

### Component refs

<GhostExample id="number-input/ref" />

The ref exposes `element`, `focus`, `blur`, `increment`, and `decrement`.

### Your own markup with `useGhostNumberInput` {#use-ghost-number-input}

`useGhostNumberInput` from `@ghostvue/vue` returns the attributes and listeners
of every part, so your elements get the same typing, steps and limits as
`GhostNumberInput`. Pass both inputs as `element` and `formInput`: the hidden one
submits the number under `name`, without the format of the visible one.

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useGhostNumberInput } from '@ghostvue/vue'

const element = useTemplateRef<HTMLInputElement>('element')
const formInput = useTemplateRef<HTMLInputElement>('formInput')
const {
  rootProps,
  inputProps,
  hiddenInputProps,
  decrementProps,
  incrementProps,
} = useGhostNumberInput({
  defaultValue: 2,
  min: 1,
  max: 10,
  name: 'seats',
  decrementLabel: 'Fewer seats',
  incrementLabel: 'More seats',
  element,
  formInput,
})
</script>

<template>
  <div v-bind="rootProps">
    <input ref="element" v-bind="inputProps" aria-label="Seats" />
    <button v-bind="decrementProps">Fewer</button>
    <button v-bind="incrementProps">More</button>
    <input ref="formInput" v-bind="hiddenInputProps" />
  </div>
</template>
```

It also returns the `value` and the functions `increment` and `decrement`. It does
not listen for a form reset: call `applyFormReset()` from your own `reset`
listener.

### Styling hooks

- Root: `ghost-number-input`, `data-part="root"`, optional `data-state`
- Input: `ghost-number-input__input`, `data-part="input"`
- Buttons: `ghost-number-input__button`, `data-part="decrement"` | `"increment"`

<!-- @generated docs-api:styling/ghost-number-input begin -->

<!-- Source: styling in packages/vue/manifests/ghost-number-input.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component          | Hook                    | Description                                       |
| ------------------ | ----------------------- | ------------------------------------------------- |
| `GhostNumberInput` | `data-part="root"`      | Outer layout grouping the buttons and spinbutton. |
| `GhostNumberInput` | `data-part="input"`     | Text field with role=spinbutton.                  |
| `GhostNumberInput` | `data-part="decrement"` | Step-down button.                                 |
| `GhostNumberInput` | `data-part="increment"` | Step-up button.                                   |
| `GhostNumberInput` | `data-state="invalid"`  | Consumer-owned invalid on the root container.     |
| `GhostNumberInput` | `data-state="disabled"` | Unavailable field on the root container.          |
| `GhostNumberInput` | `data-state="readonly"` | Read-only field on the root container.            |

The components on this page also set `[aria-invalid]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-number-input end -->

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the provider.

<!-- @generated docs-api:vue/ghost-number-input begin -->

<!-- Source: packages/vue/manifests/ghost-number-input.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop             | Type                                             | Default   | Description                                                                                                                                                                    |
| ---------------- | ------------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `decrementLabel` | `string`                                         | —         | `aria-label` on the decrement button. Wins over `messages.decrement`. Falls back to 'Decrease'.                                                                                |
| `defaultValue`   | `null \| number`                                 | `null`    | Initial uncontrolled value and form-reset seed.                                                                                                                                |
| `disabled`       | `boolean`                                        | `false`   | Disables the field and buttons.                                                                                                                                                |
| `formatOptions`  | `Intl.NumberFormatOptions`                       | —         | Display and round-trip parse options (`notation: 'standard'`).                                                                                                                 |
| `incrementLabel` | `string`                                         | —         | `aria-label` on the increment button. Wins over `messages.increment`. Falls back to 'Increase'.                                                                                |
| `invalid`        | `boolean`                                        | `false`   | Sets `aria-invalid` on the spinbutton.                                                                                                                                         |
| `locale`         | `string`                                         | —         | `Intl.NumberFormat` locale. When not set, the nearest `GhostConfigProvider` decides, then the runtime default.                                                                 |
| `max`            | `number`                                         | —         | Inclusive maximum (`aria-valuemax`).                                                                                                                                           |
| `messages`       | `Partial<GhostNumberInputMessages>`              | —         | Built-in names. Members you leave out come from the nearest `GhostConfigProvider`, then keep their defaults.                                                                   |
| `min`            | `number`                                         | —         | Inclusive minimum (`aria-valuemin`).                                                                                                                                           |
| `modelValue`     | `null \| number`                                 | —         | Controlled value. Omit for uncontrolled mode. `null` is empty.                                                                                                                 |
| `outOfRange`     | `GhostNumberInputOutOfRange` `'clamp' \| 'keep'` | `"clamp"` | What blur and Enter do with a typed number beyond `min` or `max`: `clamp` commits the nearest bound, `keep` commits the number as typed, for a schema or `invalid` to explain. |
| `readonly`       | `boolean`                                        | `false`   | Focusable; edits and buttons do not change the value.                                                                                                                          |
| `required`       | `boolean`                                        | `false`   | Native `required` on the spinbutton.                                                                                                                                           |
| `step`           | `number`                                         | `1`       | Step for buttons and arrow keys.                                                                                                                                               |

| Slot        | Slot props | Description                                                                           |
| ----------- | ---------- | ------------------------------------------------------------------------------------- |
| `decrement` | —          | Icon in the decrement button, in place of `−`. The button keeps its `decrementLabel`. |
| `increment` | —          | Icon in the increment button, in place of `+`. The button keeps its `incrementLabel`. |

<!-- @generated docs-api:vue/ghost-number-input end -->
