# GhostPasswordInput

`GhostPasswordInput` is a password field with a button that shows and hides the
text. The value and the caret stay where they are, and the text is hidden again
when the form is submitted. Import it from `@ghostvue/themes` for the default
look, or from `@ghostvue/vue` for headless use.

<GhostExample id="password-input/sign-in" />

To replace `<GhostInput type="password">`, change the tag name and remove `type`.
`v-model`, native attributes and [`GhostField`](./field.md) work the same way.

Importing `GhostPasswordInput` from `@ghostvue/themes` loads every style it
needs. If you import it from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/password-input.css`.
See [which import each recipe needs](/themes/default#recipe-imports).

## Set autocomplete

Set `autocomplete` on every password field. There is no default, because a wrong
value makes a password manager offer the wrong thing:

| Form                          | `autocomplete`     |
| ----------------------------- | ------------------ |
| Sign in, confirm an action    | `current-password` |
| Create an account or password | `new-password`     |

## A new password

<GhostExample id="password-input/new-password" />

Put the rule in the hint, so people read it before they type. When a page has
more than one password, give each button its own name:

```vue
<GhostPasswordInput
  v-bind="field"
  v-model="password"
  :messages="{ toggle: 'Show new password' }"
  autocomplete="new-password"
/>
```

`toggle` is the button's accessible name, and it stays the same in both states. A
screen reader says "Show new password, toggle button, pressed" while the text is
visible.

To compare two fields, use your form schema or a check like the one in the
example.

## Sizes and states

<GhostExample id="password-input/states" />

A read-only password can still be shown, because viewing is not editing. A
disabled field also disables the button.

Visual props exist only on the themed wrapper:

<!-- @generated docs-api:themes/ghost-password-input begin -->

<!-- Source: packages/themes/manifests/ghost-password-input.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostPasswordInput` API, which it forwards:

| Prop    | Type                   | Default | Description                                                                      |
| ------- | ---------------------- | ------- | -------------------------------------------------------------------------------- |
| `size`  | `'sm' \| 'md' \| 'lg'` | `"md"`  | Control size. The default omits data-size so CSS can treat a missing hook as md. |
| `block` | `boolean`              | `false` | Stretch to the available inline size via data-block.                             |

<!-- @generated docs-api:themes/ghost-password-input end -->

## Your own icon

<GhostExample id="password-input/custom-icon" />

The `toggle` slot replaces the eye and receives `revealed`. Use an icon, or text
that the button's name contains.

## Control the visibility

`v-model:revealed` reads and sets whether the text is visible. Leave it out to let
the field keep the state, and set `default-revealed` to start with visible text.

```vue
<GhostPasswordInput v-model="password" v-model:revealed="revealed" />
```

`update:revealed` fires with `false` when the form is submitted or reset while the
text is visible. If you keep `revealed` at `true`, the text is hidden only while
the submit runs, then shown again.

## What happens on submit

A browser can store text from an ordinary text input as autofill history, so the
input is a password input again before your `submit` listener runs. This also
covers `requestSubmit()` and a listener that cancels or stops the event.

`form.submit()` sends no `submit` event, so it can't hide the text. Use
`requestSubmit()` instead.

Spell checking, capitalization and correction are off in both states, so visible
text isn't sent to a spelling service. The password is never copied into an
attribute in the browser. Server markup does contain a `modelValue` or
`defaultValue`, so don't fill in a password on the server.

## Advanced: headless use

<GhostExample id="password-input/headless" />

The headless button shows the text "Show". Change it with
`messages.toggleText`, and keep it part of `messages.toggle`, so people who use
voice control can say what they see.

Microsoft Edge draws its own reveal button. The theme hides it. In your own styles,
add this rule so there is one button:

```css
.ghost-password-input input::-ms-reveal {
  display: none;
}
```

`class` and `style` go to the root element, and every other attribute and listener
goes to the input.

### Composable

`useGhostPasswordInput` returns `inputProps`, `toggleProps`, `revealed` and
`toggle()` for markup of your own. Pass the input as `element`, and keep it
mounted while the text is shown and hidden:

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { useGhostPasswordInput } from '@ghostvue/vue'

const element = useTemplateRef<HTMLInputElement>('element')
const { inputProps, toggleProps, revealed } = useGhostPasswordInput({ element })
</script>

<template>
  <label :for="inputProps.id">Password</label>
  <input ref="element" v-bind="inputProps" autocomplete="current-password" />
  <button v-bind="toggleProps">
    <EyeIcon :open="revealed" aria-hidden="true" />
  </button>
</template>
```

### Component refs

The ref exposes `element` (the native input), `focus(options?)` and `blur()`.

### Styling hooks

<!-- @generated docs-api:styling/ghost-password-input begin -->

<!-- Source: styling in packages/vue/manifests/ghost-password-input.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component            | Hook                       | Description                                                  |
| -------------------- | -------------------------- | ------------------------------------------------------------ |
| `GhostPasswordInput` | `data-part="root"`         | The span around the input and the button.                    |
| `GhostPasswordInput` | `data-part="input"`        | The native input.                                            |
| `GhostPasswordInput` | `data-part="toggle"`       | The button that shows and hides the text.                    |
| `GhostPasswordInput` | `data-state="invalid"`     | The invalid prop is set. Wins over disabled and readonly.    |
| `GhostPasswordInput` | `data-state="disabled"`    | The disabled prop is set. Omitted while invalid.             |
| `GhostPasswordInput` | `data-state="readonly"`    | The readonly prop is set. Omitted while invalid or disabled. |
| `GhostPasswordInput` | `data-revealed` (presence) | Present on the root while the text is visible.               |

<!-- @generated docs-api:styling/ghost-password-input end -->

## API

<!-- @generated docs-api:vue/ghost-password-input begin -->

<!-- Source: packages/vue/manifests/ghost-password-input.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop              | Type                                  | Default | Description                                                                                                  |
| ----------------- | ------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| `defaultRevealed` | `boolean`                             | `false` | Initial uncontrolled visibility. A form reset hides the text whatever this is.                               |
| `defaultValue`    | `string`                              | `""`    | Initial uncontrolled value and form-reset seed. Later changes are ignored.                                   |
| `disabled`        | `boolean`                             | `false` | Disables the input and the button, and omits the field from form submit.                                     |
| `invalid`         | `boolean`                             | `false` | Consumer-owned validity. Sets aria-invalid on the input and data-state=invalid on the root.                  |
| `messages`        | `Partial<GhostPasswordInputMessages>` | —       | Text of the button. toggle is its accessible name and toggleText its visible text in the headless component. |
| `modelValue`      | `string`                              | —       | Controlled value. Omit for uncontrolled mode. An empty string is a real controlled value, not unset.         |
| `readonly`        | `boolean`                             | `false` | The value cannot be edited. The button still works.                                                          |
| `required`        | `boolean`                             | `false` | Applies the native required constraint.                                                                      |
| `revealed`        | `boolean`                             | —       | Controlled visibility of the text. Omit for uncontrolled mode.                                               |

| Slot     | Slot props          | Description                                                                |
| -------- | ------------------- | -------------------------------------------------------------------------- |
| `toggle` | `revealed: boolean` | Content of the button: an icon, or text that its accessible name contains. |

<!-- @generated docs-api:vue/ghost-password-input end -->

## Accessibility

- The input keeps its label as its name. Its field wiring never reaches the
  button.
- **Tab** moves from the input to the button. **Space** and **Enter** on the button
  show or hide the text, and never submit the form.
- Pressing the button with a pointer while the input is focused keeps the focus and
  the caret in the input, so a phone keyboard stays open.
- With a coarse pointer the themed button is at least 44px in both directions.

NVDA, VoiceOver, iOS keyboard, Edge and password manager checks have not been
recorded yet. See the [GhostPasswordInput specification](/specs/password-input)
for the full contract.
