---
schemaVersion: 1.0.0
component: GhostNumberInput
components:
  - GhostNumberInput
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the form controls family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the range and steppers amendment (step direction, outOfRange, icon slots, hold to repeat) on 2026-12-25 as written in PR #1109: https://github.com/zprue743/ghostvue/pull/1109. Design approval only; not merge approval of any implementation. On 2026-12-31 zprue743 approved the one frame amendment, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-number-input.manifest.json
  - packages/themes/manifests/ghost-number-input.manifest.json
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

# GhostNumberInput specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the form controls family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

> **Amendment (approved 2026-12-25, implemented):** steps that never move the wrong
> way, a choice to keep out-of-range numbers, your own stepper icons, and hold to
> repeat. See [Range and steppers](#number-input-amendment), which wins where it differs
> from the text above it.

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** one frame around the number and its buttons. See
> [One frame](#number-frame-amendment).

## Purpose and user problems

`GhostNumberInput` is a locale-aware numeric spinbutton for forms and DataTable
surfaces. It provides a string-safe editing experience with `Intl.NumberFormat`
display, `min` / `max` / `step` constraints, optional increment and decrement
buttons, and clamping while keeping Vue `v-model` updates predictable.

Primary consumers are page-size controls and numeric column filters in
DataTable. The component composes with `GhostField`: `GhostFieldControl`
slot props spread onto it, with `disabled`, `invalid`, and `required` taken as
props and `id` / `aria-describedby` falling through to the spinbutton text
field.

## Non-goals

- Not [`GhostInput`](/specs/input). No arbitrary text types or native
  `type="number"`.
- Not [`GhostSlider`](/specs/slider). No range track or pointer scrubbing.
- Not a calculator, expression parser, or scientific-notation editor.
- Not currency unit conversion or IME composition beyond native platform behavior.
- No visual styles in the unstyled package; themed chrome lives in
  `@ghostvue/themes`.
- No replacement for the increment and decrement buttons; they are built-in parts with
  overridable labels, and [slots for their icons](#number-input-stepper-slots).

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostNumberInput` / `useGhostNumberInput`:

| Prop             | Type                                | Default      | Contract                                                                                                                                                                        |
| ---------------- | ----------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`     | `number \| null`                    | omitted      | Controlled numeric value. `undefined` is uncontrolled; `null` is an empty field.                                                                                                |
| `defaultValue`   | `number \| null`                    | `null`       | Initial uncontrolled value. Later changes ignored. Form-reset seed.                                                                                                             |
| `min`            | `number`                            | omitted      | Minimum inclusive bound. Sets `aria-valuemin` when defined.                                                                                                                     |
| `max`            | `number`                            | omitted      | Maximum inclusive bound. Sets `aria-valuemax` when defined.                                                                                                                     |
| `step`           | `number`                            | `1`          | Step for increment, decrement, and arrow keys. Values &lt;= 0 fall back to `1`.                                                                                                 |
| `locale`         | `string`                            | `undefined`  | `Intl.NumberFormat` locale. Default is runtime default locale.                                                                                                                  |
| `formatOptions`  | `Intl.NumberFormatOptions`          | `{}`         | Passed to `Intl.NumberFormat` (for example `maximumFractionDigits`).                                                                                                            |
| `disabled`       | `boolean`                           | `false`      | Disables editing, buttons, and sequential focus for the control.                                                                                                                |
| `readonly`       | `boolean`                           | `false`      | Focusable and submitted; typing and buttons do not change value.                                                                                                                |
| `invalid`        | `boolean`                           | `false`      | Consumer validity. Sets `aria-invalid` on the spinbutton.                                                                                                                       |
| `required`       | `boolean`                           | `false`      | Native `required` on the spinbutton input.                                                                                                                                      |
| `decrementLabel` | `string`                            | `'Decrease'` | Accessible name (`aria-label`) of the decrement button.                                                                                                                         |
| `incrementLabel` | `string`                            | `'Increase'` | Accessible name (`aria-label`) of the increment button.                                                                                                                         |
| `messages`       | `Partial<GhostNumberInputMessages>` | omitted      | Built-in names: `decrement` and `increment`, by the [messages convention](../standards/public-api.md#convention-messages). `decrementLabel` and `incrementLabel` win over them. |

Named exports: `GhostNumberInput`, `useGhostNumberInput`, and the types
`GhostNumberInputProps`, `GhostNumberInputExposed`,
`GhostNumberInputFormatOptions`, `UseGhostNumberInputOptions`, and the part
binding types `GhostNumberInputRootProps`, `GhostNumberInputInputProps`,
`GhostNumberInputButtonProps`, and `GhostNumberInputHiddenInputProps`. The SFC
renders a root container with a decrement button, the spinbutton text field,
an increment button, and a hidden form input.

Native attributes and listeners fall through to the spinbutton `<input>` (not
the root or buttons), with these exceptions:

- `name` and `form` go to the hidden form input (see
  [Form participation](#form-participation)).
- `data-size` and `data-block` go to the root, for styling.
- A component-owned attribute wins over a fallthrough attribute of the same
  name: `type`, `role`, `value`, `disabled`, `readonly`, `required`,
  `aria-invalid`, and the `aria-value*` attributes. Use the `invalid` prop, not
  a bare `aria-invalid` attribute. `inputmode` is the exception: a consumer
  value replaces the default (see [Mobile and touch](#mobile-and-touch)).

Consumers attach `id`, `aria-labelledby`, `aria-describedby`, `placeholder`,
`class`, and `style` there. Consumer `@input`, `@keydown`, `@focus`, and
`@blur` listeners run before the component's own; they cannot cancel a step
or a commit. Declared props own numeric bounds, locale, labels,
disabled/readonly/invalid/required, and model state.

### Form participation

The spinbutton shows localized text, so it is never the submitted control and
has no `name`. A sibling `input type="hidden"` takes the fallthrough `name`
and `form` and submits the canonical value: `String(value)` for a number (for
example `1234.5`, whatever the locale shows) and an empty string for `null`.
The hidden input is always rendered, contributes nothing without a `name`,
and is disabled with the control. A readonly control still submits.

Native constraint validation applies to the spinbutton only: `required`
blocks submission while the visible text is empty. `min` and `max` clamp on
commit and never produce a range validation error. The spinbutton carries the
same `form` as the hidden input, so validation, `Enter`, and reset act on the
form that receives the value.

Themed `@ghostvue/themes` `GhostNumberInput` adds:

| Prop    | Type                   | Default | Contract                                                 |
| ------- | ---------------------- | ------- | -------------------------------------------------------- |
| `size`  | `'sm' \| 'md' \| 'lg'` | `'md'`  | Control density; default omits `data-size`.              |
| `block` | `boolean`              | `false` | Full inline size via `data-block` on the frame and root. |

The themed wrapper renders a frame (`span.ghost-number-input-frame`) around the
headless root. It receives the consumer's `class` and `style`; every other
attribute still falls through to the spinbutton. Width follows the
[form control width rule](../themes/default.md#form-control-widths): the text
box fits about eight digits by default, a `GhostField` stretches the frame, and
`block` fills any container.

### v-model contracts

`v-model` binds `modelValue` as `number | null` and emits `update:modelValue`
with the next value. **`modelValue` defined** means controlled; omitting it is
uncontrolled. `null` is a defined empty value, not “unset mode.”

`useControllableState` handles writes:

1. Skip when `Object.is(current, next)`.
2. Uncontrolled: update local state immediately.
3. Emit synchronously.

Committed updates happen when:

- The user blurs the spinbutton after editing, or presses `Enter`.
- Arrow Up/Down, Page Up/Down, Home, or End apply a step or bound while
  focused. A pending draft is committed first and the step applies to it, so
  one key press can emit twice (the committed draft, then the stepped value).
- Increment or decrement buttons activate (same draft-first rule).
- Form reset restores the captured `defaultValue`.

Stepping adds or subtracts `step` from the current value and clamps, but never
[against its direction](#number-input-direction). It does not snap the result to a multiple of `step`: from `5.5` with `step` `1`, one
increment gives `6.5`.

While focused and typing, a local draft string may diverge from the formatted
display. On blur or Enter, the draft is parsed with `formatToParts`-derived
locale rules (`notation: 'standard'` across `decimal`, `currency`, `percent`, and
`unit` styles, scaling `percent` drafts by `10^-2`, normalizing localized
digits and bidi/sign/affix literals, and validating locale grouping when
present), clamped to `min`/`max`, committed, and reformatted. An empty draft
commits `null`. Invalid drafts (including malformed grouping) revert to the
last committed value without emit. Full-width digits, signs and separators
(`１，２３４．５`), which East Asian input methods enter, parse like their ASCII
forms. With any other `notation` (`compact`, `scientific`, `engineering`) the
value still formats and steps, but typed drafts cannot be parsed and always
revert.

Do not synchronously restore the spinbutton DOM after emit while controlled;
reconcile on `nextTick` only when the parent ignored the emit, matching
`GhostInput`.

Only text the user types is a draft. Focus, blur, and Enter without an edit
never emit and never re-parse the display, so a value keeps the precision its
format rounds away, and a value outside the bounds stays as supplied until an
edit or step. A step without a draft starts from the exact model value. While
there is no draft, a focused field shows external model updates; while there is
one, the draft stays visible and wins on commit. Turning the field disabled or
readonly discards its draft on blur.

`defaultValue` seeds uncontrolled state once at setup and is the GhostVue form
reset baseline. Later `defaultValue` changes are ignored. Form reset follows
the [GhostInput policy](/specs/input#v-model-contracts): it requests the
captured baseline in a task after the `reset` event has fully dispatched, and
a canceled reset is a no-op.

`useGhostNumberInput` returns the same state and part bindings the SFC uses
(`rootProps`, `inputProps`, `hiddenInputProps`, `decrementProps`,
`incrementProps`, `increment`, `decrement`, `applyFormReset`). It does not
listen for form `reset`; the SFC does. A composable caller who needs reset
calls `applyFormReset()` from its own `reset` listener.

### Events, callbacks, slots, and exposed methods

Two slots, `decrement` and `increment`, for the [stepper icons](#number-input-stepper-slots).

No component-specific events besides `update:modelValue`. Native `@focus`,
`@blur`, and `@keydown` attach through fallthrough on the spinbutton.

Template ref exposes:

- `element: HTMLInputElement | null` — the spinbutton field
- `focus(options?: FocusOptions): void`
- `blur(): void`
- `increment(): void` / `decrement(): void` — programmatic step. No-op while
  disabled or readonly; commits a pending draft first, like the buttons.

## State model

Value is `number | null` plus configuration flags. `data-state` precedence matches
`GhostInput`: `invalid`, then `disabled`, then `readonly`, else omitted.

The increment button is disabled while the value is at `max`, and the
decrement button while it is at `min`. A step that would overshoot a bound
clamps to it instead. An empty (`null`) value steps from `min` when defined,
otherwise from `0`: with `min` `5` and `step` `1`, the first increment gives
`6` and the first decrement gives `5`.

### Loading, empty, disabled, read-only, and error states

`null` is an empty spinbutton: `aria-valuenow` and `aria-valuetext` are both
omitted.

Disabled disables buttons and the text field. Readonly keeps focus but blocks
edits and button activation.

## Consumer data

The model is `number | null`. No mutation of caller-owned objects.

## Accessibility contract

### Semantics and relationships

Root `span.ghost-number-input` with `data-part="root"`. The text field is
`input[type="text"][role="spinbutton"]` with:

- `aria-valuemin`, `aria-valuemax` when bounds exist
- `aria-valuenow` when value is a number
- `aria-valuetext` from `Intl.NumberFormat` when value is a number

Buttons are `type="button"` with `data-part="decrement"` / `"increment"` and
`aria-label` from label props; their visible `−` / `+` glyphs are replaced by
that name. They are not in tab order (`tabindex="-1"`); keyboard users change
value from the spinbutton per APG. The accessible name of the spinbutton is
consumer-supplied (`GhostField`, `<label for>`, `aria-label`, or
`aria-labelledby`).

Follows [WAI-ARIA spinbutton pattern](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/).

### Keyboard interaction

On the spinbutton (enabled, not readonly):

- `ArrowUp` / `ArrowDown`: increment / decrement by `step`, clamped
- `Home` / `End`: jump to `min` / `max` when defined
- `PageUp` / `PageDown`: increment / decrement by `step * 10`, clamped
- `Home` / `End` without `min` / `max`: native caret movement
- `Shift+Home` / `Shift+End`: native text selection, never a jump
- `Enter`: commit the typed draft (parse, clamp, reformat). The key is not
  prevented, so an owning form still gets the browser's implicit submission
  after the commit.
- Keys pressed with Alt, Control, or Meta, and keys that belong to an active
  input method: native text editing, no step or commit. `Enter` with a modifier
  still commits
- Printable input follows native text editing until blur or `Enter` commits

Disabled: no edits. Readonly: focus and selection only; no key steps or
commits.

### Focus behavior

Tab targets the spinbutton only. Buttons are pointer/focus-programmatic
accessories. Focus ring styling targets the spinbutton and themed buttons.

## Rendering and customization

Styling hooks:

- Root: class `ghost-number-input`, `data-part="root"`, optional `data-state`
- Input: class `ghost-number-input__input`, `data-part="input"`
- Buttons: class `ghost-number-input__button`, `data-part="decrement"` | `"increment"`

The themed recipe draws [one frame](#number-frame-amendment) with the control tokens of `ghost-input`.

## Environment behavior

### SSR and hydration

Deterministic from props and model when `locale` is set. With `locale`
omitted, `Intl.NumberFormat` uses the runtime default, which can differ
between the server and the browser and then mismatches on hydration; pass
`locale` in server-rendered apps. Examples use stable locales where snapshots
require it.

### Mobile and touch

The spinbutton defaults to `inputmode="decimal"`. A fallthrough `inputmode`
replaces it, so a field that accepts negative numbers can use `text` on
platforms whose decimal keypad lacks a minus key.

## Performance

`Intl.NumberFormat` instances and parse rules are memoized per
locale/options key in module-level caches that are never evicted, so keep the
set of distinct `locale` / `formatOptions` values bounded. Each mounted
instance registers one bubble-phase `reset` listener on `document`, filtered
to its owner form and removed on unmount; there are no other global
listeners.

## Composition

`useGhostNumberInput` owns parsing, formatting, clamping, stepping, ARIA value
attributes, and reset reconciliation. `useNativeFormReset` (in the SFC)
resolves the owner form from the hidden form input. `GhostField` supplies
`id`, `disabled`, `invalid`, `required`, `aria-describedby`, and
`aria-invalid` through `GhostFieldControl` slot props; the `invalid` prop
decides the rendered `aria-invalid`.

## Test plan

- Vue tests: defaults, uncontrolled/control, min/max/step clamping, increment
  buttons, arrow/home/end keys, locale format and parse, disabled/readonly/
  invalid/required, `data-state`, form reset, controlled `nextTick` reconcile,
  exposed methods, fallthrough attrs on spinbutton, focus and blur without an
  edit.
- Browser tests: labeled playground and examples, keyboard stepping, axe on
  registry examples (light/dark). `ghost-number-input-keyboard.spec.ts`
  (`@cross-browser`) presses every documented key on the `bounds` example;
  the manifest maps each key to it.
  `ghost-number-input.spec.ts` tabs through rounded values and reads native form
  data.
- Type tests: props and exposed ref contracts.
- Visual: themed example baselines.

## Documentation plan

`docs/components/number-input.md` with API, Field composition, bounds, locale,
themed sizes, refs, accessibility, and styling hooks. Examples: basic, field,
bounds, locale, themed, composable, ref.

## Compatibility and release impact

Additive minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`.

## Open architectural questions

None blocking. Uses existing `data-part` / `data-state` hooks, not a new
styling-hooks contract.

## Range and steppers (approved) {#number-input-amendment}

> **Approved by zprue743 on 2026-12-25 for `0.9.0`** in
> [PR #1109](https://github.com/zprue743/ghostvue/pull/1109), design approval only. Where a part differs from the text above, it replaces it.
> All four parts are implemented.

| Part                                                        | What changes for a user                                        | New public API                    |
| ----------------------------------------------------------- | -------------------------------------------------------------- | --------------------------------- |
| [Steps keep their direction](#number-input-direction) (fix) | Increase never lowers a number                                 | None                              |
| [Out-of-range numbers](#number-input-out-of-range)          | A typed 150 can stay and be explained, not silently become 100 | `outOfRange`                      |
| [Stepper icons](#number-input-stepper-slots)                | The buttons can match the app's icons                          | `decrement` and `increment` slots |
| [Hold to repeat](#number-input-hold)                        | Holding a button keeps stepping                                | None                              |

### Steps keep their direction {#number-input-direction}

A supplied value may be outside the bounds until an edit or a step. Before `0.9.0` a step
clamped it, whatever the direction: with `max` `100` and a value of `150`, Increase gave
`100`.

- A step toward the range lands on the nearest bound: Decrease gives `100`.
- A step away from the range does nothing, for the button, the arrow and Page keys, and
  the exposed methods. Its button is disabled, as at the bound itself.
- `Home` and `End` still jump to the bounds.

### Out-of-range numbers {#number-input-out-of-range}

| Prop         | Type                | Default   |
| ------------ | ------------------- | --------- |
| `outOfRange` | `'clamp' \| 'keep'` | `'clamp'` |

It decides what blur and `Enter` do with a typed number beyond `min` or `max`.

- **`'clamp'`** is today's behavior: the nearest bound is committed. It fits a page size,
  where any valid number will do.
- **`'keep'`** commits the number as typed. It fits an amount or a quantity, where a changed
  number is a wrong answer that the user may not notice.
- **With `'keep'` the app must say what is wrong.** The number is emitted and submitted, and
  the component does not mark itself invalid. A `GhostForm` schema or `invalid` with a
  `GhostFieldError` does that, in the app's words.
- `min` and `max` keep their other jobs: `aria-valuemin`, `aria-valuemax`, `Home`, `End` and
  the end of stepping. A pending draft is committed first, as today, so typing 150 and
  pressing `ArrowUp` keeps 150. `aria-valuenow` is then 150 with an `aria-valuemax` of
  100, as for a supplied value outside the bounds today.
- An empty field still commits `null`, and text that is not a number still reverts.
- `useGhostNumberInput` takes the same option.

### Stepper icons {#number-input-stepper-slots}

```vue
<GhostNumberInput v-model="seats" aria-label="Seats">
  <template #decrement><MinusIcon /></template>
  <template #increment><PlusIcon /></template>
</GhostNumberInput>
```

- Each slot replaces the `−` or `+` inside the button. The button itself, its behavior and
  its position stay with the component. There are no slot props.
- The name is still `decrementLabel` or `incrementLabel`, so an icon needs no text.
- The themed wrapper passes both slots on. The slot must not contain a button or link.

This replaces the non-goal "No custom increment/decrement slot API in v1".

### Hold to repeat {#number-input-hold}

Holding an arrow key always repeated. Before `0.9.0` holding a button stepped once, on
release.

- A short press is unchanged: one step on `click`.
- After 500 ms of holding with the primary pointer button, the control steps, and then
  again every 75 ms. The `click` that ends a hold adds no step.
- It stops on release, when the pointer is canceled or leaves the button, when the window
  loses focus, when the control becomes disabled or read-only, on unmount, and as soon as
  a step changes nothing, for example at a bound or when the parent refuses the value.
- Each step emits as a key step does. An app that saves on every change should wait for a
  pause, which it already needs for a held arrow key.
- On touch screens a hold does not open the context menu or select text.
- There is no prop, and the timing cannot be configured. The composable's
  `decrementProps` and `incrementProps` carry the handlers, so it works there too.

### Not added {#number-input-not-added}

- **Mouse wheel.** People scroll a page with the pointer over a field and change a number
  without noticing. An app that wants it listens to `@wheel` on the component and calls
  the exposed `increment()` and `decrement()` while the field has focus.
- **Snapping typed numbers to `step`.** Same concern as clamping: it changes an answer.
  A schema can check it.
- **`name` and `form` as declared props.** They already work as attributes.

### Tests {#number-input-amendment-tests}

| Must hold                                                | Broken if                                               | Evidence                                                                               |
| -------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| No step moves a value against its direction              | Value 150, `max` 100, Increase gives 100                | Vue tests for buttons, keys and methods at both bounds                                 |
| `'keep'` commits once and exactly                        | 150 is emitted as 100, or twice                         | Vue tests: blur, `Enter`, a draft before a step, a decimal comma, `null`               |
| A parent that refuses the number gets its own value back | The field shows 150 while the model holds 20            | Vue test, controlled                                                                   |
| A kept number is explained                               | The form submits 150 without a message                  | Browser with `GhostForm`: `aria-invalid`, description, focus after submit              |
| Without the prop nothing changes                         | A default field stops clamping                          | Existing tests, unchanged                                                              |
| A hold steps to the bound and stops                      | It goes on after release, cancel, disable or unmount    | Browser with a held pointer and a controlled clock, mouse and touch, with custom icons |
| A short press is one step                                | A press of 600 ms steps once more on release            | The same test, counting emitted values                                                 |
| Custom icons keep the button's name                      | The button is announced as an image                     | Browser, role and name, axe                                                            |
| Keys, an external `form` and reset work as before        | Holding steals focus from the field or submits the form | Existing keyboard and owner-form tests                                                 |

### Compatibility {#number-input-amendment-compatibility}

Minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. Two things change without
opting in: a step away from the range does nothing, and a long press repeats. The headless
component is at 4.51 of 5.10 kB, so the parts are expected to fit its own budget. The
package total has to be raised together with the other `0.9.0` work.

### Approved decisions {#number-input-amendment-decisions}

1. `outOfRange="keep"`, with clamping as the default.
2. Two slots for the icons.
3. Holding a button repeats for everyone, without a prop.

## One frame (approved) {#number-frame-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1457](https://github.com/zprue743/ghostvue/pull/1457), and
> implemented in PR [#1467](https://github.com/zprue743/ghostvue/pull/1467).
> Where the text above differs, this section replaces it.

The two buttons are gray boxes with a gap on both sides of the input, so one field looks like three. This changes
the themed recipe only. Markup, order, names and the hidden input stay.

- One border and radius around the three parts, with a hairline between them. The frame looks like a
  `GhostInput` of the same size and is as tall.
- The signs are painted in CSS under rules 2 and 3 of [ADR 0013](../adr/0013-icon-strategy.md).
  Content in the [`decrement` and `increment` slots](#number-input-stepper-slots) replaces
  them. The headless part still renders `−` and `+`.
- Invalid, disabled and read-only show on the whole frame. The focus ring is around the frame
  while the input has focus, and around a button inside the frame while the button has it.
- With a coarse pointer each button is at least 44px by 44px. The field grows, the buttons do not shrink.
- The total width stays. The number gets the room of the two gaps.

| Must hold                                                       | Would break it                            | Evidence                                         |
| --------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------ |
| The frame is as tall as a `GhostInput` at each size and density | Borders of the parts add up to 2px more   | The size parity browser fixture                  |
| The largest formatted number in the examples is not cut off     | "$1,250.00" ends under the button         | Browser test of the scroll width of the input    |
| Only one ring shows, and it is not cut off by the frame         | A ring on the frame and one on the button | Browser test, screenshots in forced colors       |
| It fits a data grid cell and the query builder as before        | A second border inside the cell           | Their existing screenshots, looked at one by one |
| Content in a slot replaces the sign                             | An icon beside our minus                  | Browser test                                     |

**Compatibility.** Minor for `@ghostvue/themes`. An app that styles the buttons itself keeps its rules, since the theme sits in a layer.
