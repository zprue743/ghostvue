---
schemaVersion: 1.0.0
component: GhostTimePicker
components:
  - GhostTimePicker
  - GhostTimePickerInput
  - GhostTimePickerTrigger
  - GhostTimePickerContent
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25 as written in PR #1087: https://github.com/zprue743/ghostvue/pull/1087, after an independent review whose blocking findings were applied. Its non-blocking choices stand as drafted. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 size amendment on 2026-12-26, as written in PR #1210: https://github.com/zprue743/ghostvue/pull/1210. Design approval only. zprue743 approved the available height amendment, written in the date picker specification, on 2026-12-27, as written in PR #1321: https://github.com/zprue743/ghostvue/pull/1321. Implemented in PR #1326: https://github.com/zprue743/ghostvue/pull/1326. On 2026-12-31 zprue743 approved the amendment for one frame around input and trigger, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-time-picker.manifest.json
  - packages/vue/manifests/ghost-time-picker-input.manifest.json
  - packages/vue/manifests/ghost-time-picker-trigger.manifest.json
  - packages/vue/manifests/ghost-time-picker-content.manifest.json
  - packages/themes/manifests/ghost-time-picker.manifest.json
  - packages/themes/manifests/ghost-time-picker-input.manifest.json
  - packages/themes/manifests/ghost-time-picker-trigger.manifest.json
  - packages/themes/manifests/ghost-time-picker-content.manifest.json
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

# GhostTimePicker specification

**Status:** Approved on 2026-12-25 by zprue743 for `0.9.0` (see
[Approval](#approval)).

> **Amendment (approved 2026-12-26 for `0.9.0`, implemented):** a themed `size` on
> `GhostTimePickerTrigger`, to match the input. See
> [Size and width](/specs/date-picker#date-picker-size-amendment) in the date picker's
> specification.

> **Amendment (approved 2026-12-27, implemented):** a public name,
> `--ghost-time-picker-available-height`, for the height the open list has. See the
> [Available height amendment](/specs/date-picker#available-height-amendment) in the
> date picker's specification.

**Related:** [GhostDatePicker](/specs/date-picker),
[GhostCombobox](/specs/combobox) and
[GhostDateTimePicker](/specs/date-time-picker).

> **Amendment (approved 2026-12-31 for 0.12.0, not implemented yet):** input and trigger in one frame. See
> [Date and time inputs in one frame](/specs/input-group#picker-frame-amendment) in the input group specification.

## Purpose and user problems

`GhostTimePicker` takes a time of day. People type it the way they write it
(`2:30 PM`, `230p`, `14:30`) or pick it from a list of times.

Apps use `GhostInput` with their own parser today, or a `GhostSelect` with 48
options. The first repeats locale and AM/PM rules in each app. The second does
not allow 9:07. The native `<input type="time">` follows the browser's language
and not the app's, and cannot mark a booked slot.

It is the time half of the date picker family: the same draft and commit rules,
error flow, form behavior and part names.

## Non-goals

- Dates, time zones and clock changes. See
  [GhostDateTimePicker](/specs/date-time-picker).
- Durations. `1:30` here is half past one.
- Time ranges. Use two pickers and a schema rule.
- Entering seconds.
- Natural language ("noon", "in 2 hours"), clock faces and scroll wheels.
- Separate hour, minute and AM/PM segments.
- Custom `parse` and `format` callbacks. The built-in rules are localized, and
  callbacks can be added later without a break.

## Public API

### Parts

In `@ghostvue/vue`, with themed wrappers of the same names in
`@ghostvue/themes`:

- **`GhostTimePicker`**: renderless root. Owns the value, draft, errors and the
  hidden form input.
- **`GhostTimePickerInput`**: the text field.
- **`GhostTimePickerTrigger`**: optional button that opens the list.
- **`GhostTimePickerContent`**: optional popup with the list of times.

`useGhostTimePicker` holds the behavior. `Time` and `parseTime` are re-exported
from `@internationalized/date`, as `CalendarDate` and `parseDate` are, so an app
needs no second copy.

```vue
<GhostTimePicker v-model="startsAt" name="startsAt" :min-value="new Time(8)">
  <GhostField name="startsAt">
    <GhostFieldLabel>Start time</GhostFieldLabel>
    <GhostFieldControl v-slot="field">
      <GhostTimePickerInput v-bind="field" />
      <GhostTimePickerTrigger />
      <GhostTimePickerContent />
    </GhostFieldControl>
    <GhostFieldError />
  </GhostField>
</GhostTimePicker>
```

### Props and configuration

#### `GhostTimePicker`

| Prop                                          | Type                               | Default   | Contract                                                                                             |
| --------------------------------------------- | ---------------------------------- | --------- | ---------------------------------------------------------------------------------------------------- |
| `modelValue`                                  | `Time \| null`                     | omitted   | Controlled value. `null` is empty.                                                                   |
| `defaultValue`                                | `Time \| null`                     | `null`    | Initial value and form reset baseline.                                                               |
| `open`                                        | `boolean`                          | omitted   | Controlled list visibility.                                                                          |
| `defaultOpen`                                 | `boolean`                          | `false`   | Initial visibility.                                                                                  |
| `minValue`                                    | `Time`                             | omitted   | Earliest time, inclusive.                                                                            |
| `maxValue`                                    | `Time`                             | omitted   | Latest time, inclusive. Earlier than `minValue` means the range runs through midnight.               |
| `step`                                        | `number`                           | `1`       | Allowed minutes between values, counted from `minValue`, or from midnight. An integer from 1 to 720. |
| `listStep`                                    | `number`                           | `30`      | Minutes between times in the list. Rounded up to a multiple of `step`, and at least 5.               |
| `isTimeDisabled`                              | `(time: Time) => boolean`          | omitted   | Marks single times unavailable. Synchronous and pure.                                                |
| `locale`                                      | `string`                           | `'en-US'` | Text format and accepted AM/PM words.                                                                |
| `hourCycle`                                   | `'h12' \| 'h23'`                   | omitted   | 12-hour or 24-hour text. Omitted, the locale decides.                                                |
| `disabled`, `readonly`, `required`, `invalid` | `boolean`                          | `false`   | As on [`GhostDatePicker`](/specs/date-picker#props-and-configuration).                               |
| `name`, `form`                                | `string`                           | omitted   | Name and owner form of the hidden input.                                                             |
| `messages`                                    | `Partial<GhostTimePickerMessages>` | `{}`      | Built-in text, below.                                                                                |

#### Other parts

- **Input** accepts the `GhostFieldControl` slot props, which combine with the
  root state. Other native attributes fall through, except `name`, `form` and
  `value`. `inputmode` defaults to `numeric` with 24-hour text, where `1430`
  needs no other key, and to `text` with 12-hour text. The themed Input has
  `size` and `block`, as on `GhostInput`.
- **Trigger** is a `<button type="button">` named by `messages.trigger`.
- **Content** takes the placement and portal props of
  [`GhostComboboxContent`](/specs/combobox), with `placement` `bottom-start`. With
  the theme, `offset` defaults to `6`; see [Popup position](../standards/public-api.md#convention-popup-position).
  Slot `option`: `{ time: Time, text: string, selected: boolean, disabled: boolean }`.

```ts
interface GhostTimePickerMessages {
  /** Name of the trigger. "Choose a time" */
  trigger: string
  /** Name of the list. "Times" */
  list: string
  /** "Enter a time like 2:30 PM." `example` is written in the locale. */
  parse: (example: string) => string
  /** "Add AM or PM." */
  dayPeriod: string
  /** "Choose a time from 8:00 AM to 6:00 PM." One bound may be missing. */
  outOfRange: (min: string | undefined, max: string | undefined) => string
  /** "Choose a time in steps of 15 minutes, like 9:15 AM." */
  step: (minutes: number, example: string) => string
  /** "This time is not available." */
  unavailable: string
  /** "Enter a time." */
  required: string
  /** "Check this time." */
  externalInvalid: string
  /** "Confirm this time." */
  uncommitted: string
}
```

### v-model contracts

`Time` is a wall-clock time from midnight to 23:59. The picker emits a new
`Time` with zero seconds, and never changes the one it was given.

- Emits happen only on a **commit** that changes the value: once, with
  `update:modelValue`.
- A supplied value with seconds shows without them, and keeps them until the
  person commits a different time. Focus and blur without an edit emit nothing.
- A supplied value outside the rules is shown and marked with the matching error.
  It is never changed.
- `v-model:open` works as on the date picker: visibility is
  `open && !disabled && !readonly`.
- The hidden input submits `HH:mm`, or `HH:mm:ss` when the value has seconds, as
  a native time input does, whatever the locale. An empty value submits `""`.

### Accepted text {#time-picker-text}

Surrounding spaces and letter case are ignored, and digits of the locale's own
numbering system and full-width digits are accepted.

| Text                                                  | Meaning                                                               |
| ----------------------------------------------------- | --------------------------------------------------------------------- |
| `9`, `14`                                             | Hour                                                                  |
| `930`, `0930`, `1430`                                 | Last two digits are minutes                                           |
| `9:30`, `9.30`, `9h30`, or the locale's own separator | Hour and minutes. Minutes need two digits.                            |
| Any of these with a day period, before or after       | `AM`, `PM`, `a.m.`, `a` and `p` in every locale, and the locale's own |

- **With a day period** the hour must be 1 to 12. `12 AM` is midnight and
  `12 PM` is noon.
- **Without one, in 24-hour text,** the hour is 0 to 23 as written.
- **Without one, in 12-hour text,** hour 0 and hours 13 to 23 are as written. For 1 to 12 both readings are compared with `minValue` and `maxValue`:
  - One is in range: it is used.
  - Neither is in range: the error is `out-of-range`.
  - Both are in range: the error is `day-period`, or `step` when both break
    `step`. The picker asks and does not guess, because "2:30" saved as 2:30 AM is
    an error nobody sees until later.

  `step` and `isTimeDisabled` never choose a reading. They are checked once the
  reading is known, so a booked 2:30 PM does not turn "2:30" into 2:30 AM.

- Anything else, including `24:00`, `13 PM` and seconds, is a `parse` error.

After a commit the text is rewritten in the locale's short form, with a plain
space where the formatter returns a narrow or no-break space.

### Events, callbacks, slots, and exposed methods

- `update:modelValue`, `update:open`.
- Root slot: `{ value, open, pending, errors, clear, openList, close }`, with the
  date picker's meanings.
- Errors are `{ code, message }`. Codes: `parse`, `day-period`, `out-of-range`,
  `step`, `unavailable`, `uncommitted`, `required`, `external-invalid` and
  `configuration`.
- Input, Trigger and Content expose `element`, `focus()` and `blur()`.

## State model

Value and draft are separate, as in the
[date picker state model](/specs/date-picker#state-model). Invalid text never
replaces the value and is never cleared, clamped or rounded.

| Action                           | Result                                                                       |
| -------------------------------- | ---------------------------------------------------------------------------- |
| Type                             | Changes the draft only.                                                      |
| Blur, or focus leaves the picker | Tries to commit the draft. Moving to the picker's own list or trigger waits. |
| **Enter** on a changed draft     | Tries to commit and does not submit the form.                                |
| **Enter** without a change       | Submits the form natively.                                                   |
| Choose from the list             | Commits that time, closes the list and focuses the input.                    |
| Commit an empty draft            | Commits `null`. `required` then applies.                                     |
| **Escape**, list open            | Closes the list and keeps the draft.                                         |
| **Escape**, list closed          | Restores the committed text and clears the draft's error.                    |
| Value changed by the app         | Replaces the draft.                                                          |
| Form reset                       | As on the date picker.                                                       |

### The list {#time-picker-list}

Times run from `minValue` to `maxValue` in steps of `listStep`, through midnight
when the range does. Without bounds they run from midnight. `maxValue` is listed
only when it is on a step. Unavailable times stay in the list, marked disabled.

Only an enabled time that the input's text names exactly is highlighted, on
opening and while typing. For any other text, an empty one included, the list
opens scrolled to the nearest time with nothing highlighted, and the first **Down**
or **Up** highlights the nearest enabled time after or before the text's time.
So **Enter never replaces typed text with a time the person did not move to**.

### Loading, empty, disabled, read-only, and error states

Disabled and read-only follow the date picker: both close the list, and
read-only text stays focusable. A picker with no enabled time opens a list of
disabled times. `configuration` covers a `step` outside its range and bounds or
values of another type; it logs a development warning and disables the list.

Errors reach `GhostField` and `GhostForm` by the
[date picker's rules](/specs/date-picker#field-and-form-error-flow-amendment).
`required` and `external-invalid` describe the value; every other code describes
the draft. So a rejected draft blocks `GhostForm` instead of submitting the
earlier time.

### Async behavior

None. When constraints change, the current draft or value is checked again and
the list is updated.

## Consumer data

Values are `Time` objects. Strings, `Date` and date-time objects are a type error
and a `configuration` error. In a `reactive` form object, hold the value in
`shallowReactive` or a `shallowRef`, as the guide shows for `CalendarDate`.

## Accessibility contract

### Semantics and relationships

- The input is `role="combobox"` with `aria-expanded`, `aria-controls`,
  `aria-haspopup="listbox"`, `aria-autocomplete="none"` and
  `aria-activedescendant` while a time is highlighted. Without a Content part it is a plain text input with none of these. The Input
  renders before the Content, so server markup is the plain input and these
  attributes are added on hydration.
- The list is `role="listbox"` named by `messages.list`. Its options have
  `aria-selected` for the committed time and `aria-disabled` when unavailable.
- Trigger: `aria-expanded`, `aria-controls` and `tabindex="-1"`, because the
  arrow keys on the input open the same list.
- The value is the input's own text, so it is read in the locale's words.

### Keyboard interaction

On the input:

- **Down** or **Up** opens the list, as does **Alt + Down**. While it is open they
  move the highlight over enabled times and stop at the ends.
- **Enter** with a highlight commits it. The other uses are in the state model.
- **Escape** as in the state model. It does not close a dialog around the picker
  while it closes the list or restores text.
- **Tab** closes the list, commits the draft and moves on. It does not choose the
  highlight.
- **Alt + Up** closes the list.
- **Home**, **End**, **Left**, **Right** and typing edit the text.

This is the
[ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) with
no autocomplete.

### Focus behavior

Focus stays on the input while the list is open. The trigger moves focus to the
input. Clicking the input does not open the list. On a touch screen the trigger can also
bring up the keyboard, as `GhostComboboxTrigger` does, and the list then fits the
space that is left.

### Assistive technology expectations

A field error is announced once by `GhostFieldError`. When a commit rewrites the
text there is no announcement; the new text is read when the person returns to
the field.

## Rendering and customization

Hooks: classes `ghost-time-picker-input`, `-trigger` and `-content`;
`data-part` `input`, `trigger`, `content`, `listbox` and `option`;
`data-state` `open` or `closed` on the trigger and content, `checked` or
`disabled` on an option, `data-highlighted` on the active one. The themed parts
reuse the date picker's input and trigger recipe and the combobox list recipe.

## Environment behavior

### SSR and hydration

The component never reads the clock, so it has no "now". The server and browser
can carry different locale data, for example `p. m.` and `p.m.`. The plain-space
rule removes the common difference. Any other is corrected in the input on
hydration. The list is not in server markup unless `defaultOpen` is set.

### Mobile and touch

Options and trigger follow the coarse-pointer size floor. The list scrolls inside
itself and stays in the viewport.

## Performance

At most 288 options. They are built when the list opens and when a constraint
changes, not on each key. `Intl` formatters are cached per locale and hour cycle.

## Composition

`useControllableState`, `useNativeFormReset`, `useGhostId`, the floating and
dismiss layers of the combobox, and the existing private error bridge.
`GhostCombobox` itself is not reused: its value must be one of its options, and
free text is a [non-goal](/specs/combobox) there. `Time` arithmetic comes from
`@internationalized/date`, which is already a dependency.

## Test plan

| Invariant                                                             | Violating example                                  | Evidence                                            |
| --------------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------- |
| Formatted text always parses back to the same time                    | Text with Arabic digits is rejected in `ar-EG`     | Unit test, every hour in 12 locales and both cycles |
| An ambiguous 12-hour time is never saved silently                     | `2:30` becomes 2:30 AM because 2:30 PM is booked   | Unit tests with bounds, `step` and `isTimeDisabled` |
| AM or PM is asked for only when it can help                           | Hours 9:00 to 18:00 and `8` asks for AM or PM      | Unit tests                                          |
| Enter keeps typed text when no time was moved to                      | Typing 9:07, opening the list and Enter saves 9:30 | Browser, also from an empty field                   |
| Off-step, out-of-range and unavailable text is rejected, not adjusted | `9:07 AM` becomes 9:15 AM                          | Vue test per code                                   |
| A range through midnight accepts both sides                           | 22:00 to 06:00 rejects 01:00                       | Unit tests of the check and of the list order       |
| The form entry is `HH:mm` in every locale                             | `2:30 PM` is submitted                             | `FormData` in `en-US`, `de-DE` and `ar-EG`          |
| A rejected draft blocks `GhostForm`                                   | The earlier time is submitted                      | Form test, as for the date picker                   |
| Focus and blur without an edit emit nothing                           | A value with seconds loses them                    | Vue test                                            |
| Escape closes one layer at a time                                     | The surrounding dialog closes                      | Browser, inside `GhostDialog`                       |

Also: every documented key in three engines, controlled parents that ignore an
update, reset, composition, field routing, SSR and hydration in `en-US` and
`es-MX`, axe open and closed, RTL, forced colors, and type tests that reject
strings and `Date`. Manual: NVDA with Firefox, VoiceOver with Safari, and typing
on iOS and Android.

## Documentation plan

`docs/components/time-picker.md` with a basic field, opening hours, 15-minute
appointment slots with booked times, a night shift, a 24-hour locale with
English labels, and a `GhostForm`. The date picker guide links here.

## Compatibility and release impact

Additive: minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. New
exports include `Time` and `parseTime`. The picker uses one `messages` prop where
the date picker has `validationMessage` and `closeLabel`, by the
[shared conventions](../standards/public-api.md).

## Open architectural questions

None. The approval settled two choices:

- **Free text with a list**, not segments. It matches the date picker, works
  with a phone keyboard and paste, and is one tab stop. Segments prevent a wrong
  format but need three or four stops and their own rules for paste and screen
  readers.
- **Asking for AM or PM**, not assuming one. It costs a second edit when
  someone types a bare `2:30`.
  Assuming one is quicker and is sometimes wrong without a sign.

## Approval {#approval}

zprue743 approved this specification on 2026-12-25 as written in
[PR #1087](https://github.com/zprue743/ghostvue/pull/1087), after an independent
review whose blocking findings were applied. This is design approval only, not
merge approval of any implementation.
