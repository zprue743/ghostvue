# GhostPinInput

`GhostPinInput` is a field for a short code of a known length, such as a sign-in
code or a card PIN. It shows one cell for each character, but it is one native
input. Paste, autofill, the label and form submit work as in any text field.
Import it from `@ghostvue/themes` for the default look, or from `@ghostvue/vue`
for headless use.

<GhostExample id="pin-input/sign-in-code" />

```vue
<GhostField>
  <GhostFieldLabel>Sign-in code</GhostFieldLabel>
  <GhostFieldControl v-slot="field">
    <GhostPinInput v-bind="field" v-model="code" name="code" />
  </GhostFieldControl>
  <GhostFieldDescription>Enter the 6-digit code.</GhostFieldDescription>
</GhostField>
```

Say how long the code is in the hint. The component adds no text of its own.

Importing `GhostPinInput` from `@ghostvue/themes` loads every style it needs. If
you import it from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/pin-input.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

For recovery keys, license keys and other codes longer than 12 characters, use
[`GhostInput`](./input.md).

## The value

`v-model` is a string without separators, so a leading zero stays. Pasting
`123-456`, `123 456` or `G-123456` gives `123456`. Characters that the code can't
hold are left out, and so is everything after the last cell.

Set `length` for another number of characters, and `characters="alphanumeric"` to
also take letters. Upper and lower case stay as typed.

A value from your app is shown the same way, and it emits nothing.

A code that isn't full fails native validation through `pattern`, and `required`
covers an empty one. [`GhostForm`](./form.md) turns native validation off by
default, so check the length in your schema, as the example does.

## When the code is full

`complete` fires once when typing, pasting or autofill makes the code full, or
changes one full code to another. It never fires for a value your app sets, on
mount or on reset. `v-model` and the input already hold the code, so you can
submit from it:

```vue
<GhostPinInput v-model="code" name="code" @complete="form?.submit()" />
```

Submit from `complete` only when a wrong code costs nothing, such as a sign-in
code that can be entered again. Don't do it when the form has other fields or when
sending has an effect that people should confirm, such as a payment. If the form
sends itself, say so in the hint and keep a submit button.

Another digit typed after a full code changes nothing, so `complete` doesn't fire
twice.

## A wrong code

<GhostExample id="pin-input/wrong-code" />

A wrong code is your app's error. Set `invalid` and show a `GhostFieldError`. Then
call `clear()` on the component ref to empty the field and focus it, or leave the
code for the person to correct.

While your app checks a code, set `readonly`, not `disabled`. A disabled input
loses focus, and the person has to find it again.

## A PIN the person knows

<GhostExample id="pin-input/masked" />

`mask` hides the characters. Use it for a PIN that the person knows, not for a code
you sent them, because they need to compare that one.

`autocomplete` is `one-time-code`, so phones offer a code from a message, and `off`
with `mask`. Set your own value to replace it.

## Sizes and states

<GhostExample id="pin-input/states" />

The visual prop exists only on the themed wrapper:

<!-- @generated docs-api:themes/ghost-pin-input begin -->

<!-- Source: packages/themes/manifests/ghost-pin-input.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostPinInput` API, which it forwards:

| Prop   | Type                   | Default | Description                                                                      |
| ------ | ---------------------- | ------- | -------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Control size. The default omits data-size so CSS can treat a missing hook as md. |

<!-- @generated docs-api:themes/ghost-pin-input end -->

The cells shrink when there is no room for them, so a long code fits a phone.

## Advanced: headless use

<GhostExample id="pin-input/headless" />

The headless component lays the input over the cells and hides the input's own
text. You draw the cells. Style `[data-part='cell']`, and show which one has
`data-active`, because the input draws no caret or focus ring.

`class` and `style` go to the root element, and every other attribute and listener
goes to the input. The component sets `type` and `pattern` itself and leaves out
`minlength` and `maxlength`: with `maxlength`, a browser would cut a pasted
`123-456` before the hyphen is removed.

### Draw your own cells

The `cell` slot replaces what is drawn in each cell:

```vue
<GhostPinInput v-model="code">
  <template #cell="{ character, active }">
    <span :class="{ blink: active && !character }">{{ character || '·' }}</span>
  </template>
</GhostPinInput>
```

### Composable

`useGhostPinInput` returns `rootProps`, `inputProps`, `cells` and `clear()` for
markup of your own. Put the input and the cells directly in the root, and pass the
input as `element`:

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { useGhostPinInput } from '@ghostvue/vue'

const element = useTemplateRef<HTMLInputElement>('element')
const { rootProps, inputProps, cells } = useGhostPinInput({ element })
</script>

<template>
  <span v-bind="rootProps">
    <input ref="element" v-bind="inputProps" aria-label="Code" />
    <span
      v-for="cell in cells"
      :key="cell.index"
      data-part="cell"
      aria-hidden="true"
      style="pointer-events: none; position: relative"
    >
      {{ cell.character }}
    </span>
  </span>
</template>
```

### Component refs

The ref exposes `element` (the native input), `focus(options?)`, `blur()` and
`clear()`.

### Styling hooks

<!-- @generated docs-api:styling/ghost-pin-input begin -->

<!-- Source: styling in packages/vue/manifests/ghost-pin-input.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component       | Hook                     | Description                                                                    |
| --------------- | ------------------------ | ------------------------------------------------------------------------------ |
| `GhostPinInput` | `data-part="root"`       | The span around the input and the cells. Always left to right.                 |
| `GhostPinInput` | `data-part="input"`      | The native input. It covers the cells and draws nothing.                       |
| `GhostPinInput` | `data-part="cell"`       | One character of the code, hidden from assistive technology.                   |
| `GhostPinInput` | `data-state="invalid"`   | The invalid prop is set. Wins over disabled and readonly.                      |
| `GhostPinInput` | `data-state="disabled"`  | The disabled prop is set. Omitted while invalid.                               |
| `GhostPinInput` | `data-state="readonly"`  | The readonly prop is set. Omitted while invalid or disabled.                   |
| `GhostPinInput` | `data-active` (presence) | Present on the cell where the next character goes, while the input is focused. |
| `GhostPinInput` | `data-filled` (presence) | Present on a cell that has a character.                                        |

<!-- @generated docs-api:styling/ghost-pin-input end -->

Hooks for the headless component. The theme styles the same ones.

## API

<!-- @generated docs-api:vue/ghost-pin-input begin -->

<!-- Source: packages/vue/manifests/ghost-pin-input.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                                                    | Default     | Description                                                                                                                                         |
| -------------- | ------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `characters`   | `GhostPinInputCharacters` `'alphanumeric' \| 'numeric'` | `"numeric"` | Allowed characters: numeric is 0-9, alphanumeric is A-Z, a-z and 0-9. Case is kept.                                                                 |
| `defaultValue` | `string`                                                | `""`        | Initial uncontrolled value and form-reset seed. Later changes are ignored.                                                                          |
| `disabled`     | `boolean`                                               | `false`     | Prevents editing and focus, and omits the field from form submit.                                                                                   |
| `invalid`      | `boolean`                                               | `false`     | Consumer-owned validity. Sets aria-invalid on the input and data-state=invalid on the root.                                                         |
| `length`       | `number`                                                | `6`         | Number of characters, an integer from 1 to 12. Any other value logs a development warning and is clamped.                                           |
| `mask`         | `boolean`                                               | `false`     | Hides the characters. For a PIN the person knows, not for a code sent to them.                                                                      |
| `modelValue`   | `string`                                                | —           | Controlled value. Omit for uncontrolled mode. An empty string is a real controlled value, not unset. Shown without characters the code cannot hold. |
| `readonly`     | `boolean`                                               | `false`     | Prevents editing. The input stays focusable and is submitted.                                                                                       |
| `required`     | `boolean`                                               | `false`     | Applies the native required constraint.                                                                                                             |

| Event      | Payload  | Description                                                                                                                                      |
| ---------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `complete` | `string` | Fires once when an edit by the person, a paste or autofill makes the code full, right after update:modelValue. Never for a value set by the app. |

| Slot   | Slot props                                                                 | Description                         |
| ------ | -------------------------------------------------------------------------- | ----------------------------------- |
| `cell` | `active: boolean`, `character: string`, `filled: boolean`, `index: number` | Replaces what is drawn in one cell. |

<!-- @generated docs-api:vue/ghost-pin-input end -->

## Accessibility

A screen reader finds one text field with its label, hint and value. The cells are
hidden from it.

| Key                             | Action                                                                     |
| ------------------------------- | -------------------------------------------------------------------------- |
| Digits, letters                 | Fill the active cell and move to the next. A filled cell gets the new one. |
| Backspace                       | Removes the active character, or the one before an empty active cell.      |
| Delete                          | Removes the active character.                                              |
| Left, Right                     | Move by one cell, up to the first empty one.                               |
| Home, End                       | Move to the first cell, or to the first empty or last one.                 |
| Shift with these, or Cmd/Ctrl+A | Select characters to copy, cut or replace.                                 |
| Enter                           | Submits the form.                                                          |
| Tab                             | Leaves the field in one step.                                              |

The code reads left to right on every page, so Left is always the previous
character. Browsers don't copy or cut a value hidden with `mask`.

Completing a code doesn't move focus. NVDA with Firefox, VoiceOver with Safari,
codes from messages on iOS and Android, and password managers still need a manual
check.
