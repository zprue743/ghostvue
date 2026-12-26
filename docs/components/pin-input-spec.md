---
schemaVersion: 1.0.0
component: GhostPinInput
components:
  - GhostPinInput
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25 as written in PR #1087: https://github.com/zprue743/ghostvue/pull/1087, after an independent review whose blocking findings were applied. Its non-blocking choices stand as drafted. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-pin-input.manifest.json
  - packages/themes/manifests/ghost-pin-input.manifest.json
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

# GhostPinInput specification

**Status:** Approved on 2026-12-25 by zprue743 for `0.9.0` (see
[Approval](#approval)).

**Related:** [GhostInput](/specs/input) and
[GhostPasswordInput](/specs/password-input).

## Purpose and user problems

`GhostPinInput` takes a short code of a known length, such as a six-digit
sign-in code, and shows it as a row of cells.

People paste codes, let the phone fill them from a message, and mistype one
digit. A row of separate inputs breaks each of these unless the app rebuilds
paste, Backspace, autofill and naming by hand, and a screen reader meets six
unnamed fields. This component is **one native input** that is drawn as cells.

## Non-goals

- Recovery keys, license keys and other long or grouped codes. Use `GhostInput`.
- Sending, checking or resending a code, timers, and the WebOTP API.
- Submitting the form. The app decides what `complete` does.
- Separators between groups of cells as a prop. CSS can space cells.

## Public API

### Props and configuration

`GhostPinInput` from `@ghostvue/vue`:

| Prop           | Type                          | Default     | Contract                                                                                                  |
| -------------- | ----------------------------- | ----------- | --------------------------------------------------------------------------------------------------------- |
| `modelValue`   | `string`                      | omitted     | Controlled value. `''` is empty.                                                                          |
| `defaultValue` | `string`                      | `''`        | Initial value and form reset baseline, as on `GhostInput`.                                                |
| `length`       | `number`                      | `6`         | Number of characters, an integer from 1 to 12. Any other value logs a development warning and is clamped. |
| `characters`   | `'numeric' \| 'alphanumeric'` | `'numeric'` | `0-9`, or `A-Z`, `a-z` and `0-9`. Case is kept.                                                           |
| `mask`         | `boolean`                     | `false`     | Hides the characters. For a PIN the person knows, not for a code sent to them.                            |
| `disabled`     | `boolean`                     | `false`     | As on `GhostInput`.                                                                                       |
| `readonly`     | `boolean`                     | `false`     | As on `GhostInput`.                                                                                       |
| `invalid`      | `boolean`                     | `false`     | As on `GhostInput`.                                                                                       |
| `required`     | `boolean`                     | `false`     | As on `GhostInput`.                                                                                       |

The themed wrapper adds `size`, as on `GhostInput`.

Native attributes and listeners fall through to the `<input>`. `class` and
`style` go to the root. Defaults that a consumer value replaces:
`inputmode` is `numeric` or `text` by `characters`; `autocomplete` is
`one-time-code`, or `off` with `mask`; `autocapitalize` is `none`;
`spellcheck` is `false`. The component owns `type` (`text`, or `password` with
`mask`), `pattern`, `minlength` and `maxlength`. `pattern` asks for exactly
`length` allowed characters, such as `[0-9]{6}`. The other two are never set.
With `maxlength` the browser would cut a pasted `123-456` to `123-45` before the
component could remove the hyphen. `minlength` is only checked after a person's
own edit, and not once the component has filtered the text.

### v-model contracts

The model is a `string` with no gaps, no separators and at most `length`
characters. It is the text of the input after filtering:

1. Full-width letters and digits, which some input methods enter, become their
   ASCII forms.
2. Characters outside `characters` are removed.
3. The rest is cut to `length`.

So pasting `123-456`, `123 456` or `G-123456` into an empty numeric field gives
`123456`. An edit that changes nothing after filtering emits nothing. Text from
an input method is filtered when composition ends, so a phone keyboard that
composes Latin letters can delay `complete` until then.

A model or default value set by the app is shown filtered and is not emitted
back.

### Events, callbacks, slots, and exposed methods

- `update:modelValue` (`string`) on every edit that changes the value.
- **`complete`** (`string`) when an edit by the person, a paste or autofill
  makes the value `length` characters long, or changes one full value to
  another. It fires once per such edit, directly after `update:modelValue`, so
  a `v-model` ref and the native input already hold the code and
  `requestSubmit()` in the handler sends it. It does not fire for a value set by
  the app, for a default value, on mount or on reset.
- Slot `cell`, with
  `{ index: number, character: string, filled: boolean, active: boolean }`,
  replaces what is drawn in a cell. `character` is `•` with `mask`.
- Exposed: `element` (the native input), `focus()`, `blur()` and `clear()`,
  which empties the value, emits, and focuses the input.

## State model

The value is the only state. The **active** cell is where the next character
goes, and exists only while the input is focused.

- **Focus** by Tab, by click or by `focus()`: the active cell is the first empty
  one. When every cell is filled it is the last one. A click on a filled cell
  makes that cell active.
- **Typing** puts the character in the active cell and moves to the next. In a
  filled cell it replaces the character and never pushes others along. When every
  cell is filled, typed characters are ignored until the person moves to a cell,
  selects or deletes. So a stray seventh digit does not change the code and fire
  `complete` again.
- **Backspace** removes the character in the active filled cell, or the one
  before an active empty cell. Later characters move back, so there is never a
  hole.
- **Paste** replaces the selected characters, or everything from the active
  cell on. A paste that filters to a full code replaces the whole value wherever
  the caret is.
- **Autofill** replaces the whole value.

### Loading, empty, disabled, read-only, and error states

`data-state` precedence is `GhostInput`'s. A wrong code is the app's error:
set `invalid`, show a `GhostFieldError` and call `clear()` or leave the value
for correction. An incomplete value sets no error by itself. The native
`pattern` makes a partly typed code fail native validation, and `required` covers
an empty one.

### Async behavior

None. While the app checks a code it can set `readonly`, which keeps focus.

## Consumer data

One entry in the form: `name` and the value. No value appears in a development
warning.

## Accessibility contract

### Semantics and relationships

- One native text input, named by its label. The cells are `aria-hidden` and
  hold no focusable element.
- A `GhostField` description should say the length ("Enter the 6-digit code").
  The component adds no text of its own.

### Keyboard interaction

- **Printable keys**, **Backspace** and **Delete** as in the state model. Delete
  removes the character in the active cell.
- **Left** and **Right** move the active cell by one, and stop at the first cell
  and the first empty cell. **Home** and **End** go to those ends. The code
  reads left to right on every page, so Left is always the previous character.
- **Shift** with these keys, and the platform's select-all, select characters.
  Copy and cut give the plain code; both are disabled by the browser with
  `mask`.
- **Enter** submits the form natively. **Tab** leaves the field in one step.

### Focus behavior

One tab stop. Completing a code does not move focus.

### Assistive technology expectations

It is read as one edit field with its label, description and value. Characters
are echoed as in any input. Because `complete` can start a submit, the guide
says to tell people in the field hint when the form sends itself, and to keep a
submit button (WCAG 3.2.2).

## Rendering and customization

The root is a `<span dir="ltr">` with one `<span data-part="cell">` per
character and the input laid over them. Hooks: class `ghost-pin-input`;
`data-part` `root`, `input` and `cell`; `data-state` on the root; `data-active`
and `data-filled` on a cell.

The layout that puts the input over the cells ships with the headless component,
because the field does not work without it. Everything visible is CSS from the
app or the theme. How the input's own text is hidden is not public. The contract
is that the code is visible exactly once, also in forced colors, and that the
input stays available to autofill.

The themed wrapper draws a bordered box per cell at the control size, shows the
focus ring on the active cell, and draws a caret in an active empty cell. The
caret does not blink with reduced motion. The input's font size is at least 16
CSS pixels on coarse pointers, so iOS does not zoom.

## Environment behavior

### SSR and hydration

Server markup holds the cells and the value, and matches the client.

### Mobile and touch

The whole row is one target. The numeric keypad opens for `numeric`. iOS and
Android offer a code from a message through `autocomplete="one-time-code"`.

## Performance

At most 12 cells. One `reset` listener per instance, as on `GhostInput`.

## Composition

Uses `useControllableState` and `useNativeFormReset`. It does not wrap
`GhostInput`, whose editing is native. `useGhostPinInput` returns `rootProps`,
`inputProps`, `cells` and `clear()`.

## Test plan

| Invariant                                                              | Violating example                                        | Evidence                                        |
| ---------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------- |
| Pasting or autofilling a full code gives one update and one `complete` | Six updates; `complete` twice                            | Browser paste; one `input` event with the value |
| `complete` carries the same value the model holds                      | The handler reads five characters from the ref           | Vue test, controlled and uncontrolled           |
| A value set by the app never fires `complete`                          | Restoring a draft submits the form                       | Vue test                                        |
| The value never has a hole, a separator or too many characters         | `12 456` after deleting the third digit                  | Vue tests over the edit table                   |
| A digit typed after the last one changes nothing                       | `1234567` completes twice, the second time with `123457` | Browser                                         |
| A partial code fails native validation, however it was entered         | Pasting `12-34` submits `1234`                           | Browser, typed, pasted and set by the app       |
| Leading zeros survive                                                  | `012345` becomes `12345`                                 | Vue test and `FormData`                         |
| One text field in the accessibility tree and one tab stop              | Six unnamed fields                                       | Browser                                         |
| The code is visible once in forced colors and with autofill styling    | Digits are drawn twice                                   | Browser, forced colors; manual iOS check        |
| Cells keep left-to-right order under `dir="rtl"`                       | The code is shown reversed                               | Browser                                         |

Press every documented key in three engines and assert the active cell and the
value. Also: composition, controlled parents that ignore an update, reset,
SSR, axe, 320 CSS pixels with 8 cells,
and type tests. Manual: iOS and Android message autofill, an `alphanumeric` code typed with
two Android keyboards, a password manager's
one-time code, NVDA with Firefox and VoiceOver with Safari.

## Documentation plan

`docs/components/pin-input.md` with a sign-in code in a `GhostForm`, a masked
PIN, and a wrong-code flow. It explains `complete` and when not to submit from
it.

## Compatibility and release impact

Additive: minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`.

## Open architectural questions

None. The approval settled on one native input, because paste, autofill, naming
and form submission then come from the browser.
Separate inputs would make each cell focusable, which this contract gives
through the active cell.

## Approval {#approval}

zprue743 approved this specification on 2026-12-25 as written in
[PR #1087](https://github.com/zprue743/ghostvue/pull/1087), after an independent
review whose blocking findings were applied. This is design approval only, not
merge approval of any implementation.
