---
schemaVersion: 1.0.0
component: GhostPasswordInput
components:
  - GhostPasswordInput
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25 as written in PR #1087: https://github.com/zprue743/ghostvue/pull/1087, after an independent review whose blocking findings were applied. Its non-blocking choices stand as drafted. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-password-input.manifest.json
  - packages/themes/manifests/ghost-password-input.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# GhostPasswordInput specification

**Status:** Approved on 2026-12-25 by zprue743 for `0.9.0` (see
[Approval](#approval)).

**Related:** [GhostInput](/specs/input) and
[Input group](/specs/input-group).

## Purpose and user problems

`GhostPasswordInput` is a password field with a button that shows and hides the
text. `GhostInput type="password"` works today without the button. Each app that
adds one has to get the same details right:

- the button needs a name and a state that a screen reader announces;
- switching must keep the value and the caret;
- a password left visible at submit can be stored by the browser as ordinary
  autofill text;
- while the text is visible, browser spell checking may process it.

## Non-goals

- Strength meters, rules lists, caps-lock warnings and generated passwords.
- Matching a "confirm password" field. That is a schema rule.
- PIN and one-time codes. See [GhostPinInput](/specs/pin-input).
- Preventing copy or paste.
- A `reveal` option on `GhostInput`, which stays a single native element.

## Public API

### Props and configuration

`GhostPasswordInput` from `@ghostvue/vue`:

| Prop              | Type                                  | Default | Contract                                                                            |
| ----------------- | ------------------------------------- | ------- | ----------------------------------------------------------------------------------- |
| `modelValue`      | `string`                              | omitted | Same as `GhostInput`.                                                               |
| `defaultValue`    | `string`                              | `''`    | Same as `GhostInput`.                                                               |
| `revealed`        | `boolean`                             | omitted | Controlled visibility. Omit for uncontrolled.                                       |
| `defaultRevealed` | `boolean`                             | `false` | Initial uncontrolled visibility.                                                    |
| `disabled`        | `boolean`                             | `false` | Disables the input and the button.                                                  |
| `readonly`        | `boolean`                             | `false` | The value cannot be edited. The button still works, because viewing is not editing. |
| `invalid`         | `boolean`                             | `false` | Same as `GhostInput`, on the input only.                                            |
| `required`        | `boolean`                             | `false` | Same as `GhostInput`.                                                               |
| `messages`        | `Partial<GhostPasswordInputMessages>` | `{}`    | Built-in text, below.                                                               |

The themed wrapper adds `size` and `block`, as on `GhostInput`.

```ts
interface GhostPasswordInputMessages {
  /**
   * Accessible name of the button. "Show password". Give each field its own on
   * a page with more than one: "Show new password".
   */
  toggle: string
  /** Visible text of the headless button. It must be part of `toggle`. "Show" */
  toggleText: string
}
```

Native attributes and listeners fall through to the `<input>`, so
`v-bind="field"` from `GhostFieldControl`, `name`, `autocomplete` and
`minlength` all land there. `class` and `style` go to the root. The component
owns `type`. It sets `spellcheck="false"`, `autocapitalize="none"` and
`autocorrect="off"` in both states, and a consumer value replaces them.

`autocomplete` has no default. The right value depends on the form
(`current-password` for sign-in, `new-password` for a new one), and a wrong
guess makes a password manager offer the wrong thing. The guide and every
example set it.

### v-model contracts

- `v-model` is `GhostInput`'s: a `string`, updated on `input`, with the same
  form reset.
- `v-model:revealed` follows [controllable state](../architecture/component-state.md).
  `update:revealed` fires when the button is used, and with `false` on submit
  and reset if the text was visible. A controlled parent that keeps `true` keeps
  the text visible, except while a submit is dispatched.

### Events, callbacks, slots, and exposed methods

- `update:modelValue` and `update:revealed`.
- Slot `toggle`, with `{ revealed: boolean }`: content of the button. The
  headless default is `messages.toggleText`. Content must be an icon, or text that
  the button's name contains.
- Exposed: `element` (the native input), `focus()` and `blur()`, as on
  `GhostInput`.

## State model

`revealed` is `false` or `true` and only chooses `type="password"` or
`type="text"`.

- **Toggle.** The same `<input>` element stays mounted. Value,
  `selectionStart`, `selectionEnd` and the selection direction are the same
  before and after.
- **Submit.** When the owner form dispatches `submit`, the component sets the
  native type to `password` at once, before the form's own listeners run, and
  requests `revealed` `false`. If a controlled parent still has `true` after the
  next update, the text is shown again. This holds with `requestSubmit()`, and
  when a listener cancels the event, as `GhostForm` always does, or stops it. A
  submit that native validation blocks, and `form.submit()`, dispatch no event and
  change nothing.
- **Reset** requests hidden visibility with the value, whatever `defaultRevealed`
  was.
- **Disabled** while revealed: the text stays as it is; the button cannot be
  used.

### Loading, empty, disabled, read-only, and error states

An empty field can be toggled. `data-state` on the root uses `GhostInput`'s
precedence: `invalid`, `disabled`, `readonly`, else omitted. The root also has
`data-revealed` while the text is visible.

### Async behavior

None.

## Consumer data

The value is never logged, stored, copied into an attribute or included in a
development warning. The `value` attribute is not rendered with
`modelValue`. In server markup it follows `GhostInput`; the guide says not to
seed a password from the server.

## Accessibility contract

### Semantics and relationships

- The input is a native password or text input, named by its label. Nothing on
  it announces the reveal state.
- The button is `<button type="button">` with `aria-label` from `messages.toggle`,
  `aria-pressed`, and `aria-controls` with the input's ID. The name stays the
  same in both states, because a name that changes to "Hide password" together
  with a pressed state would say the opposite of what it means.
- When the input has no ID the component generates one.

### Keyboard interaction

- **Tab** goes from the input to the button, then on. The button is a tab stop
  so that keyboard users can reach it.
- **Space** and **Enter** on the button toggle. Neither submits the form.
- **Enter** in the input submits as usual.

### Focus behavior

Toggling from the keyboard leaves focus on the button. Pressing the button with
a pointer while the input is focused keeps focus and the caret in the input, so
a phone keyboard stays open. Pressing it when the input is not focused does not
move focus into the input.

### Assistive technology expectations

A screen reader announces the change through `aria-pressed`: "Show password,
toggle button, pressed". There is no extra live region.

## Rendering and customization

The root is a `<span>` with the input and then the button. Hooks: class
`ghost-password-input`; `data-part` `root`, `input` and `toggle`;
`data-state` and `data-revealed` on the root.

The themed wrapper draws one frame that matches `GhostInput` at each size, with
the button inside its end edge. The frame shows the ring for the input and the
button shows its own, by the rules in the
[input group amendment](/specs/input-group#input-group-themed). It does not
depend on that amendment being approved. The themed default mark is a small
inline eye, with a slash while hidden, in `currentColor` and `aria-hidden`. It
fits rule 2 of [ADR 0013](../adr/0013-icon-strategy.md): CSS cannot draw it, and
the `toggle` slot replaces it. The wrapper hides Microsoft Edge's own reveal
button (`::-ms-reveal`) so there is one control. Headless consumers add that
line themselves; the guide shows it.

## Environment behavior

### SSR and hydration

Server markup is `type="password"` unless `revealed` or `defaultRevealed` is
`true`. The
button is in the server markup and does nothing before hydration.

### Mobile and touch

The themed button follows the control size tokens and the coarse-pointer floor.

## Performance

Constant time. One `submit` and one `reset` listener per instance on
`document`, filtered to the owner form and removed on unmount. The `submit`
listener uses the capture phase, so `@submit.stop` on the form does not hide the
event from it.

## Composition

Built on `useGhostInput` and `useNativeFormReset`. A public
`useGhostPasswordInput` returns `inputProps`, `toggleProps`, `revealed` and
`toggle()`, with the element passed in as `useGhostInput` does.

## Test plan

| Invariant                                                     | Violating example                             | Evidence                                                                          |
| ------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------- |
| Toggling keeps the element, value and selection               | The caret jumps to the start in one engine    | Browser, three engines, keyboard and pointer                                      |
| The type is `password` when a submit has finished dispatching | `requestSubmit()` navigates with visible text | Browser, read `type` in the form's own listener, also with `@submit.prevent.stop` |
| The button never submits                                      | Enter on the button sends the form            | Browser, submit count                                                             |
| The button's name is constant and its state is `aria-pressed` | "Hide password, pressed"                      | Browser, role, name and pressed                                                   |
| Spelling and capitalization help are off in both states       | `spellcheck` returns while revealed           | Vue test                                                                          |
| Field wiring reaches the input, never the button or root      | `aria-describedby` is on the root             | Vue test inside `GhostField`                                                      |
| A controlled `revealed` is not overridden                     | The parent's `true` is lost after a submit    | Vue test, read after the update                                                   |
| Exactly one reveal control is visible in the themed component | Edge shows two                                | Manual check in Edge                                                              |
| `GhostInput type="password"` is unchanged                     | It gains a button                             | Existing input tests, unchanged                                                   |

Also: SSR and hydration, axe hidden and revealed, forced colors, 320 CSS pixels,
and type tests for the slot. Manual: NVDA with Firefox, VoiceOver with Safari,
and an iOS check that toggling keeps the keyboard open. Check that a password
manager fills the field in both states.

## Documentation plan

`docs/components/password-input.md` with sign-in (`current-password`), a new
password with its rules in the field hint (`new-password`), and a custom icon.
The Input guide links here from `type="password"`.

## Compatibility and release impact

Additive: minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`.
Replacing `GhostInput type="password"` needs only the tag name.

## Open architectural questions

None. The approval settled the themed default mark: a small inline eye, not the
visible word Show.

## Approval {#approval}

zprue743 approved this specification on 2026-12-25 as written in
[PR #1087](https://github.com/zprue743/ghostvue/pull/1087), after an independent
review whose blocking findings were applied. This is design approval only, not
merge approval of any implementation.
