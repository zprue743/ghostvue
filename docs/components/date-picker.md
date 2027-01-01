# GhostDatePicker

`GhostDatePicker` combines ordinary text entry with an anchored **modal**
calendar for a single date or an inclusive date range. It follows the
WAI-ARIA APG [Date Picker Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/)
pattern. Import the parts from `@ghostvue/themes` to use the default styles,
including the calendar recipe. The themed inputs and trigger are one medium
control tall, so they line up with `GhostInput` and `GhostButton`, and every
target grows to 44px on coarse pointers. The themed surface has one header
row (the month title, then the previous, next, and close buttons) and shows
its status line under the month only while it has text.

Values are date-only [`CalendarDate`](https://react-spectrum.adobe.com/internationalized/date/CalendarDate.html)
objects (years 0001–9999), the same type `GhostCalendar` uses. JavaScript
`Date`, timestamps, time zones, and date-time values are not accepted.
For one known date, such as a birthday, or a simple filter, the device's own field may
be enough: [`GhostInput type="date"`](./input.md#date).
For a time of day, use [`GhostTimePicker`](./time-picker.md). For a date and a time as
one value, use [`GhostDateTimePicker`](./date-time-picker.md).

| Part                      | Renders                                  | Purpose                                                   |
| ------------------------- | ---------------------------------------- | --------------------------------------------------------- |
| `GhostDatePicker`         | hidden form inputs only                  | State, validation, and form-value owner                   |
| `GhostDatePickerInput`    | `<input type="text">`                    | Typed entry for `part="single"`, `"start"`, or `"end"`    |
| `GhostDatePickerTrigger`  | `<button type="button">`                 | Opens the calendar dialog                                 |
| `GhostDatePickerContent`  | `role="dialog"` with `aria-modal="true"` | Positioned modal surface with a Close control             |
| `GhostDatePickerCalendar` | `GhostCalendar` header, navigation, grid | Calendar bound to the picker; default content of the slot |

## Book a trip {#themed-use}

Type a departure and return date, or open **Choose trip dates** and select both
in the calendar. The example starts with a December itinerary you can revise.

<GhostExample id="date-picker/themed" />

## Basic use

Typing never changes the value until the text is committed with `Enter`
or by leaving the input. Text that is invalid or incomplete stays visible
with an error and never replaces the committed value. `Escape` in an edited
input restores the committed text.

By default the input accepts strict ISO `YYYY-MM-DD`: no whitespace, zero
padding required, and impossible dates such as `2023-02-29` are rejected
rather than adjusted.

### `today` and SSR

The picker never reads the client clock. Pass `today` for "today" styling
and as the focus fallback when the picker opens empty; otherwise an empty
picker opens on `defaultVisibleMonth`, then January 2024. When the date that
would take focus there is outside `minValue` or `maxValue`, the picker opens on
the month of that bound instead. Computing `today`
on the server and passing it down keeps SSR and hydration identical:

```ts
import { CalendarDate } from '@ghostvue/vue'

const now = new Date()
const today = new CalendarDate(
  now.getFullYear(),
  now.getMonth() + 1,
  now.getDate(),
)
```

## Range selection

The [trip booking example](#themed-use) shows a themed date range.

Set `selection-mode="range"` and render two inputs, one with `part="start"` and
one with `part="end"`. Moving focus between the two inputs keeps both drafts;
the pair is validated when focus leaves both or on `Enter`. Typed endpoints are
never swapped: an end before the start is an ordering error.

In the calendar, the first activation starts a pending range (the status
line says "Choose an end date") and the second activation commits both
endpoints at once, sorted, and closes the dialog. Activating the same day
twice commits a one-day range. `Escape`, Close, or an outside click discard
the pending range.

### Range inputs with `GhostField`

Give each endpoint its own `GhostField` (and so its own id and label), and
name the pair with a group. Never bind one `GhostFieldControl` id to both
inputs.

```vue
<div role="group" aria-labelledby="trip-label">
  <span id="trip-label">Trip dates</span>
  <GhostDatePicker v-model="trip" selection-mode="range" name="trip">
    <GhostField>
      <GhostFieldLabel>Departure</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInputGroup v-slot="control" v-bind="field">
          <GhostDatePickerInput v-bind="control" part="start" />
        </GhostInputGroup>
      </GhostFieldControl>
    </GhostField>
    <GhostField>
      <GhostFieldLabel>Return</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInputGroup v-slot="control" v-bind="field">
          <GhostDatePickerInput v-bind="control" part="end" />
          <GhostDatePickerTrigger />
        </GhostInputGroup>
      </GhostFieldControl>
    </GhostField>
    <GhostDatePickerContent />
  </GhostDatePicker>
</div>
```

Each date has its own frame, and the button belongs to the end date. So the button
never stands alone on a row when the dates wrap.

`disabled`, `invalid`, and `required` from `GhostFieldControl` combine with
the root's own state.

Picker errors flow into the field that holds each input, so a
`GhostFieldError` shows them without extra wiring. An error about one
endpoint goes to that endpoint's field. An error about the whole range, such as
a `validate-range` rejection, goes to the start field only, so it is announced
once. See [Use with `GhostForm`](#use-with-ghostform).

## Input and button in one frame {#frame}

Put the input and its button in a [`GhostInputGroup`](./input-group.md). They then look
and focus as one field, and the calendar opens at the edge of the frame:

```vue
<GhostFieldControl v-slot="field">
  <GhostInputGroup v-slot="control" v-bind="field">
    <GhostDatePickerInput v-bind="control" />
    <GhostDatePickerTrigger aria-label="Choose a due date" />
  </GhostInputGroup>
</GhostFieldControl>
```

Bind the slot props of the field to the group, and those of the group to the input. The
button stays on the line of the input at any width. Without a group, the two are separate
boxes, and your layout sets the space between them.

## Size and full width {#size}

Set `size` to `sm`, `md` (the default) or `lg` on the group to match a `GhostButton` or
`GhostInput` of the same size. The input and the button take the size of the group. The
calendar looks the same at every size. On touch screens every size keeps a 44px target.

```vue-html
<GhostInputGroup v-slot="control" size="sm">
  <GhostDatePickerInput v-bind="control" />
  <GhostDatePickerTrigger />
</GhostInputGroup>
```

Without a group, set the same `size` on both parts, because they do not read it from each
other.

A group is as wide as a date and its button, or as wide as the `GhostField` around it.
With `block` it fills any container:

<GhostExample id="date-picker/full-width" />

For a range, put the two fields in a flex row that wraps, with `flex: 1 1 0` on each
field, as in the example. They then share a line only while both dates fit.

## Presets and a clear button {#presets}

<GhostExample id="date-picker/presets" />

Presets are your own buttons. Pass the value to the root slot's `commit`, which
applies the same rules as choosing in the calendar:

- An accepted value clears typed drafts and their errors, closes the dialog, and
  emits `update:modelValue` once if it is different. `commit` returns `true`.
- A value that breaks a rule, such as `max-value` or `validate-range`, changes
  nothing and `commit` returns `false`. With the dialog open, the reason is
  shown and announced there. With it closed, say why next to your button.
- `commit` never shortens or sorts a range. End "This quarter" today yourself if
  later dates are not allowed.

Work the ranges out from the same `today` you give the picker. Both ends count,
so "Last 7 days" starts six days before today. Name the group of buttons, and
leave out a pressed state, because the same days can match two presets.

A clear button calls the slot's `clear()`. Render it only while there is a value
and the picker can be edited. Because it then disappears, move focus to the
input. Give it a name that says what it clears, such as "Clear dates".

## Date of birth {#date-of-birth}

<GhostExample id="date-picker/birthday" />

For a date many years back, put the
[month and year selects](./calendar.md#month-and-year) in the header and
set both bounds. The year list runs from `min-value` to `max-value`.

## Controlled value and open state

<GhostExample id="date-picker/controlled" />

`v-model` holds a `CalendarDate` in single mode, a start and end pair in range
mode, or `null` when empty. Its type follows `selection-mode`, and
`GhostDatePickerModelValue<'range'>` names it for a handler of your own. Leave
it unbound for uncontrolled use from the
default value; a bound `null` is a controlled empty value. The picker emits
proposals and shows whatever the parent keeps: an ignored proposal restores the
parent's value in the input and the hidden form inputs. Equal values are not
re-emitted. A changed external value replaces any typed drafts and cancels a
pending range.

`v-model:open` is independent. The effective state is
`open && !disabled && !readonly`: becoming disabled or readonly requests
close and removes the dialog at once, and re-enabling follows the `open`
prop again. If a parent ignores a close request, the dialog stays open.

The root slot exposes `{ value, open, pending, errors, commit, clear,
openCalendar, close }` for custom controls such as
[presets and a clear button](#presets).

## Validation, forms, and reset

<GhostExample id="date-picker/validation" />

The minimum and maximum dates are inclusive, and `is-date-disabled` marks
unavailable endpoints (they stay focusable in the grid but cannot be
selected). Both endpoints of a range are checked. **Dates inside a range
are allowed even when unavailable**, matching `GhostCalendar`. Reject them,
or enforce a maximum stay, with `validate-range`. Cap the length before
scanning so the check stays bounded:

```ts
function validateStay(range: GhostDatePickerRange): string | null {
  const nights = range.end.compare(range.start)
  if (nights > 14) return 'Stays are limited to 14 nights'
  for (let offset = 0; offset <= nights; offset += 1) {
    if (isBooked(range.start.add({ days: offset }))) {
      return 'This stay includes booked nights'
    }
  }
  return null
}
```

A rejected second calendar activation keeps the first endpoint and the
dialog open, and announces the message.

Form behavior:

- `name="due"` submits `due=2026-11-17`. An empty value submits an empty
  string.
- In range mode, `name="stay"` submits `stay[start]` and `stay[end]`. The start
  and end name props override each endpoint's name.
- Hidden inputs carry only the committed ISO value, never typed text, so
  display formatting never changes what is submitted. Use the root `form`
  prop for an external `<form>`; `name` and `form` on an input are ignored.
- Native constraint validation stays in sync while typing: an uncommitted
  draft ("Confirm this date"), an invalid draft, `required`, or `invalid`
  blocks submission, including `form.requestSubmit()`. Disabled pickers are
  omitted and not validated; readonly pickers submit and are exempt, as with
  native inputs.
- If the form is submitted while the calendar is open, the error summary
  inside the dialog receives focus instead of the inert input.
- A native form reset restores `default-value` (uncontrolled) or the current
  props (controlled, no event), clears drafts and errors, and closes the
  calendar. A cancelled reset is respected.

Each error carries a stable code. Translate the texts with `messages`, or replace
single ones with `validation-message`, which receives the error.

| Code               | Raised when                                                         |
| ------------------ | ------------------------------------------------------------------- |
| `parse`            | Typed text is not a valid date in the current format.               |
| `incomplete`       | Only one endpoint of a range is filled.                             |
| `min`              | A date is before the minimum.                                       |
| `max`              | A date is after the maximum.                                        |
| `unavailable`      | An endpoint is marked unavailable.                                  |
| `range-order`      | A typed end date is before the start date.                          |
| `range-validation` | Your range validator rejects the range.                             |
| `required`         | A required picker is empty.                                         |
| `external-invalid` | The `invalid` prop is set.                                          |
| `configuration`    | The minimum is after the maximum, or the value has the wrong shape. |
| `uncommitted`      | Typed text has not been committed yet.                              |

The picker never infers the selection mode from the value, so a range value
in single mode, or the reverse, is a configuration error.

## Use with `GhostForm` {#use-with-ghostform}

<GhostExample id="date-picker/form" />

Put each input in a `GhostField`, as in
[Range inputs with `GhostField`](#range-inputs-with-ghostfield). Picker errors
then flow into those fields and the surrounding `GhostForm` automatically. You
don't need to render slot `errors` beside the field; if you already do, remove
that copy so the message is not shown twice.

- **One message per field.** While the picker rejects the text on screen (an
  unparsable date, a date out of bounds, a rejected range, an uncommitted
  draft), the field shows the picker's reason, for example "Stays are limited
  to 14 nights", instead of the schema's message for an empty value. Once the
  text is fixed or `Escape` restores it, the form's message returns if it
  still applies. For `required` and `invalid`, the form's own message wins
  when it has one.
- **Routing.** An endpoint error goes to the field holding that input. A
  range error goes to the start field, or to the end field when the start
  input is not in a field. Errors shown only inside the open calendar stay
  there. Disabled and readonly pickers report nothing.
- **Announcements.** The field's `GhostFieldError` is the only live region.
  An input whose field shows its error links that error instead of the
  picker's own description. Without a `GhostFieldError`, or with
  `:invalid="false"` on the field, the input keeps the picker's description.
- **Submit.** Picker errors block submit and count in `isInvalid`,
  `fieldErrors`, `getFieldError`, and `issues` (after schema issues, with the
  field's name as `path`). A submit attempt, `validate()`, or
  `validateField()` reveals an uncommitted draft ("Confirm this date") and
  `required`, and `focusInvalidOnSubmit` moves focus to the first invalid
  input.
- **Ownership.** The picker owns its errors: `clearErrors` and
  `setFieldErrors` do not remove them. An imperative `reset()` keeps typed
  drafts, so an error about visible text stays; a native reset clears both.

The schema still sees only committed values. Keep date values in
`shallowReactive` (or `shallowRef`): `CalendarDate` has private fields, so a
deep `reactive` proxy breaks it.

Errors also flow into a `GhostField` without a form, or without a `name`,
which makes the field invalid and shows the message in `GhostFieldError`. A
picker outside any `GhostField` behaves as before.

## Custom formats and locale

<GhostExample id="date-picker/custom-format" />

Custom `parse` and `format` callbacks are synchronous and pure, and receive
the locale and the input part. The parser returns `null` for invalid text
(empty text is handled before it is called). The two must round-trip each
other. A parser that throws marks the draft invalid; a formatter that throws
falls back to ISO and logs [`GHOST004`](/warnings#ghost004) in development.
Custom callbacks never bypass bounds or availability checks. Update the format
hint so the linked format description matches.

The locale prop localizes calendar month and day labels, which are Gregorian
[in every locale](./calendar.md#locale). Built-in instructions
and messages are English. `messages` translates them: the names of the trigger,
the dialog and its close button, the range instruction, the format hint and every
error. A [`GhostConfigProvider`](./config-provider.md#messages) does it for all
pickers at once, and an error that is already on screen follows a new language.
The month buttons belong to the calendar; name them as shown in
[its docs](./calendar.md#locale).

## Right-to-left

<GhostExample id="date-picker/rtl" />

Arrow keys follow reading direction inside an RTL container.

## Inside a dialog

<GhostExample id="date-picker/nested-dialog" />

The calendar is its own modal layer: `Escape` closes only the top layer and
returns focus to the trigger inside the outer dialog. `Escape` in an edited
input reverts the text without closing the outer dialog.

The themed calendar scrolls internally when there is too little room to
display it at full height alongside the input. Moving focus reveals the
focused control within the calendar's scroll area.

## Content placement

The content anchors to the single or start input (or the trigger when there is no
input). It opens below the anchor, aligned to its start edge (6px away with the theme,
4px without), and flips and shifts to stay in view. Its placement, offset, positioning
strategy, and portal target are props; see the [content API](#content-api). Modal
semantics are fixed: the background is inert, focus is trapped, and the page does not
scroll while it is open. `GhostPopover` itself stays non-modal.

Without a slot, the content renders `GhostDatePickerCalendar`. Provide the
slot to add help text, or pass `GhostCalendar*` parts to
`GhostDatePickerCalendar` for a custom header.

## Accessibility

- Inputs are native text fields (not combobox or spinbutton) linked to the
  format hint and current errors with `aria-describedby`. Inside a
  `GhostField` with a `GhostFieldError`, the input links the field's error
  for the errors that field shows, so each message is announced once.
- The trigger is a native button with `aria-haspopup="dialog"` that reports
  whether the calendar is expanded and which dialog it controls. Its default
  name includes the selected date or range; translate it with `messages`, or
  replace it with `aria-label` or `aria-labelledby`.
- On open, focus moves to the selected date (or range start), else `today`
  when it is in the visible month, else the first day of that month, clamped
  to the bounds. If no date can take focus, the Close button does.
- Closing restores focus to the trigger, or to the input when the trigger is
  gone or disabled.

In the calendar grid:

| Key                               | Behavior                                         |
| --------------------------------- | ------------------------------------------------ |
| Arrow keys                        | Move by day and week (reversed in RTL).          |
| `Home` / `End`                    | Move to the start or end of the week.            |
| `Page Up` / `Page Down`           | Move by month.                                   |
| `Shift` + `Page Up` / `Page Down` | Move by year.                                    |
| `Enter` / `Space`                 | Select the focused date.                         |
| `Tab`                             | Cycles through the dialog with one stop in grid. |

Automated axe checks run with the dialog open and closed. Manual
screen-reader review is still required before this component is marked
stable.

## Advanced: headless customization

Import from `@ghostvue/vue` when you supply the input, trigger, and calendar
styles. The examples below show the same positioning and keyboard behavior
with custom CSS.

The headless layer positions the calendar surface but paints nothing. The
headless examples share one consumer stylesheet on the `date-picker-demo__*`
classes: an opaque, layered surface, a 7-column month grid whose weekday
header lines up with the weeks, and styles for each day state. Copy it once
per app, or use the themed parts.

While the calendar is open, `--ghost-date-picker-available-height` is the room on
its side of the input. The stylesheet caps the surface with it, so that all of a
calendar stays in reach in a low window or with large text:

```css
.my-picker-popup {
  box-sizing: border-box;
  max-block-size: var(--ghost-date-picker-available-height);
  overflow: auto;
}
```

Today, selected, in-range, outside-month, and unavailable days are styled from
`data-today`, `data-state`, `data-outside-month`, and `aria-disabled`.

### Single date with custom styles

<GhostExample id="date-picker/basic" />

### Date range with custom styles

<GhostExample id="date-picker/range" />

### Your own markup with `useGhostDatePicker` {#use-ghost-date-picker}

`useGhostDatePicker` from `@ghostvue/vue` holds the value, the text that is being
typed, the errors and the open state, by the same rules as `GhostDatePicker`. You
render the input and the dialog, and `GhostCalendar` can show the month:

```vue
<script setup lang="ts">
import { getLocalTimeZone, today } from '@internationalized/date'
import { useTemplateRef } from 'vue'
import {
  GhostCalendar,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarHeading,
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
  useFocusScope,
  useGhostDatePicker,
  useGhostId,
} from '@ghostvue/vue'

const popup = useTemplateRef<HTMLElement>('popup')
const errorId = useGhostId('due-error')
const now = today(getLocalTimeZone())
const {
  calendarValue,
  commitText,
  close,
  displayText,
  errors,
  initialVisibleMonth,
  isOpen,
  openCalendar,
  selectCalendarDate,
  setDraft,
} = useGhostDatePicker({ locale: 'en-US', today: now })

useFocusScope(popup, { trapped: true })

function onInput(event: Event) {
  setDraft('single', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <label>
    Due date
    <input
      :value="displayText('single')"
      :aria-invalid="errors.length > 0"
      :aria-describedby="errors.length > 0 ? errorId : undefined"
      @input="onInput"
      @change="commitText"
    />
  </label>
  <button
    type="button"
    aria-haspopup="dialog"
    :aria-expanded="isOpen"
    @click="openCalendar"
  >
    Choose a date
  </button>
  <p v-if="errors.length > 0" :id="errorId">{{ errors[0]?.message }}</p>
  <div
    v-if="isOpen"
    ref="popup"
    role="dialog"
    aria-label="Choose a date"
    tabindex="-1"
    @keydown.esc="close"
  >
    <GhostCalendar
      :model-value="calendarValue"
      locale="en-US"
      :today="now"
      :default-visible-month="initialVisibleMonth"
      @select="selectCalendarDate"
    >
      <GhostCalendarHeader>
        <GhostCalendarPrevButton />
        <GhostCalendarHeading />
        <GhostCalendarNextButton />
      </GhostCalendarHeader>
      <GhostCalendarGrid />
    </GhostCalendar>
  </div>
</template>
```

- Listen to `select` of the calendar and not to `update:modelValue`. The picker
  decides whether a chosen day becomes the value.
- With `selectionMode: 'range'`, the parts are `'start'` and `'end'` instead of
  `'single'`, and `errorsFor(part)` gives the errors of one input.
- Dates are typed as `2026-03-04`, unless you pass `parse` and `format`.
- Pass limits such as `minValue` and `isDateDisabled` to the composable and to the
  calendar.
- Call `applyFormReset()` from your own `reset` listener.

## Styling hooks

<!-- @generated docs-api:styling/ghost-date-picker begin -->

<!-- Source: styling in packages/vue/manifests/ghost-date-picker.manifest.json, packages/vue/manifests/ghost-date-picker-calendar.manifest.json, packages/vue/manifests/ghost-date-picker-content.manifest.json, packages/vue/manifests/ghost-date-picker-input.manifest.json, packages/vue/manifests/ghost-date-picker-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                | Hook                                   | Description                                                                                                                                                      |
| ------------------------ | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostDatePicker`        | `data-part="format-hint"`              | Visually hidden format description linked to every input.                                                                                                        |
| `GhostDatePicker`        | `data-part="error-description"`        | Visually hidden per-input error text linked while errors are shown.                                                                                              |
| `GhostDatePickerContent` | `data-part="content"`                  | The positioned modal dialog surface, rendered through GhostDialogContent.                                                                                        |
| `GhostDatePickerContent` | `data-part="close"`                    | The built-in Close button inside the dialog.                                                                                                                     |
| `GhostDatePickerContent` | `data-part="error-summary"`            | Focusable error summary shown after an invalid event while the dialog is open.                                                                                   |
| `GhostDatePickerContent` | `data-part="status"`                   | Polite status line for the range instruction and calendar validation feedback.                                                                                   |
| `GhostDatePickerContent` | `data-state="open"`                    | Applied on data-state while mounted and open.                                                                                                                    |
| `GhostDatePickerContent` | `data-state="closed"`                  | Applied on data-state while the surface plays its exit motion after logical close; the surface is also inert with inline pointer-events: none until it unmounts. |
| `GhostDatePickerContent` | `--ghost-date-picker-available-height` | Set by the component while open: room in pixels for the calendar on the side it opened on. Cap its max-block-size with it and let it scroll.                     |
| `GhostDatePickerInput`   | `data-part="input"`                    | The native text input; data-input-part names single, start or end.                                                                                               |
| `GhostDatePickerInput`   | `data-state="invalid"`                 | The input has errors or the consumer marked it invalid.                                                                                                          |
| `GhostDatePickerInput`   | `data-state="disabled"`                | The input is disabled.                                                                                                                                           |
| `GhostDatePickerInput`   | `data-state="readonly"`                | The input is readonly.                                                                                                                                           |
| `GhostDatePickerTrigger` | `data-part="trigger"`                  | The native button that opens the calendar dialog.                                                                                                                |
| `GhostDatePickerTrigger` | `data-state="open"`                    | The calendar dialog is open.                                                                                                                                     |
| `GhostDatePickerTrigger` | `data-state="closed"`                  | The calendar dialog is closed.                                                                                                                                   |

The components on this page also set `[aria-expanded]`, `[aria-invalid]`, `[aria-selected]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-date-picker end -->

## API

Inside a [config provider](./config-provider.md), an unset `locale` or `portalTo`
follows the provider, and a teleported surface carries the provider's `dir`.

See the [specification](/specs/date-picker) and the generated
[component references](/reference/). Manifests live in
`packages/vue/manifests/ghost-date-picker*.manifest.json` and
`packages/themes/manifests/ghost-date-picker.manifest.json`.

### `GhostDatePicker`

`GhostDatePicker` renders no element around its parts, only hidden form inputs
and descriptions beside them, and the themed root's `display: contents` scope
span takes no attributes either. `class`, `style` and other attributes on it
have nowhere to go and are dropped. Put them on `GhostDatePickerInput` or
another part, or wrap `GhostDatePicker` in your own element for layout. In
development, passing them logs [GHOST124](../warnings.md#ghost124).

<!-- @generated docs-api:vue/ghost-date-picker begin -->

<!-- Source: packages/vue/manifests/ghost-date-picker.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                  | Type                                                       | Default    | Description                                                                                                                                                                                     |
| --------------------- | ---------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defaultOpen`         | `boolean`                                                  | `false`    | Initial uncontrolled open state.                                                                                                                                                                |
| `defaultValue`        | `GhostDatePickerValue`                                     | `null`     | Initial uncontrolled value and uncontrolled form-reset target.                                                                                                                                  |
| `defaultVisibleMonth` | `CalendarDate`                                             | —          | Month shown when the picker opens empty.                                                                                                                                                        |
| `disabled`            | `boolean`                                                  | `false`    | Blocks all interaction and closes the calendar.                                                                                                                                                 |
| `endName`             | `string`                                                   | —          | Range end submission name override.                                                                                                                                                             |
| `form`                | `string`                                                   | —          | External `<form>` id for submission, validation, and reset.                                                                                                                                     |
| `format`              | `GhostDatePickerFormat`                                    | —          | Synchronous display formatter; defaults to ISO `YYYY-MM-DD`.                                                                                                                                    |
| `formatHint`          | `string`                                                   | —          | Format description linked to every input. Wins over `messages.formatHint`. Falls back to 'YYYY-MM-DD'.                                                                                          |
| `invalid`             | `boolean`                                                  | `false`    | Consumer-supplied invalid state (`external-invalid`).                                                                                                                                           |
| `isDateDisabled`      | `((date: CalendarDate) => boolean)`                        | —          | Unavailable endpoint dates (focusable, not selectable).                                                                                                                                         |
| `locale`              | `string`                                                   | —          | Calendar and formatting locale. When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.                                                                                        |
| `maxValue`            | `CalendarDate`                                             | —          | Inclusive upper bound.                                                                                                                                                                          |
| `messages`            | `Partial<GhostDatePickerMessages>`                         | —          | Built-in text of the picker and its parts. Members you leave out come from the nearest `GhostConfigProvider`, then keep their defaults.                                                         |
| `minValue`            | `CalendarDate`                                             | —          | Inclusive lower bound.                                                                                                                                                                          |
| `modelValue`          | `GhostDatePickerValue`                                     | —          | Controlled committed value; `undefined` is uncontrolled, `null` is controlled empty.                                                                                                            |
| `name`                | `string`                                                   | —          | Form name: `name` (single) or `name[start]` / `name[end]` (range).                                                                                                                              |
| `open`                | `boolean`                                                  | —          | Controlled requested open state.                                                                                                                                                                |
| `parse`               | `GhostDatePickerParse`                                     | —          | Synchronous parser; defaults to strict ISO `YYYY-MM-DD`.                                                                                                                                        |
| `readonly`            | `boolean`                                                  | `false`    | Keeps text focusable and selectable but prevents editing, clearing, and opening.                                                                                                                |
| `required`            | `boolean`                                                  | `false`    | Native required constraint on an empty committed value.                                                                                                                                         |
| `selectionMode`       | `GhostDatePickerSelectionMode` `'range' \| 'single'`       | `"single"` | `'single'` or `'range'`; fixed for the instance (remount with a new `key`). Sets the `update:modelValue` payload: a `CalendarDate`, or `{ start, end }` in range mode, and `null` when cleared. |
| `startName`           | `string`                                                   | —          | Range start submission name override.                                                                                                                                                           |
| `today`               | `CalendarDate`                                             | —          | Explicit current date for SSR-safe "today" styling and focus fallback.                                                                                                                          |
| `validateRange`       | `GhostDatePickerValidateRange`                             | —          | Whole-range business validation returning an error message or `null`.                                                                                                                           |
| `validationMessage`   | `((error: GhostDatePickerError) => string)`                | —          | Replaces error messages by code. `error.message` holds the text from `messages`.                                                                                                                |
| `weekStartsOn`        | `GhostDatePickerWeekday` `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6` | —          | Week start override (Sunday = `0`).                                                                                                                                                             |

| Slot      | Slot props                                                                                                                                                                                                                                | Description        |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| `default` | `clear: () => void`, `close: () => void`, `commit: (value: GhostDatePickerModelValue<Mode>) => boolean`, `errors: GhostDatePickerError[]`, `open: boolean`, `openCalendar: () => void`, `pending: boolean`, `value: GhostDatePickerValue` | Container content. |

<!-- @generated docs-api:vue/ghost-date-picker end -->

<!-- @generated docs-api:themes/ghost-date-picker begin -->

<!-- Source: packages/themes/manifests/ghost-date-picker.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostDatePicker` API, which it forwards.

<!-- @generated docs-api:themes/ghost-date-picker end -->

### `GhostDatePickerInput`

<!-- @generated docs-api:vue/ghost-date-picker-input begin -->

<!-- Source: packages/vue/manifests/ghost-date-picker-input.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type                                                 | Default    | Description                                                               |
| ---------- | ---------------------------------------------------- | ---------- | ------------------------------------------------------------------------- |
| `disabled` | `boolean`                                            | `false`    | Combines with the root `disabled` (for example from `GhostFieldControl`). |
| `invalid`  | `boolean`                                            | `false`    | Combines with root errors (for example from `GhostFieldControl`).         |
| `part`     | `GhostDatePickerPart` `'end' \| 'single' \| 'start'` | `"single"` | Which value this input edits; range pickers need `start` and `end`.       |
| `required` | `boolean`                                            | `false`    | Combines with the root `required` (for example from `GhostFieldControl`). |

<!-- @generated docs-api:vue/ghost-date-picker-input end -->

<!-- @generated docs-api:themes/ghost-date-picker-input begin -->

<!-- Source: packages/themes/manifests/ghost-date-picker-input.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostDatePickerInput` API, which it forwards:

| Prop    | Type                   | Default | Description                                                                      |
| ------- | ---------------------- | ------- | -------------------------------------------------------------------------------- |
| `block` | `boolean`              | `false` | Take the width that is left in the container instead of the width of a date.     |
| `size`  | `'sm' \| 'md' \| 'lg'` | `"md"`  | Control size. The default omits data-size so CSS can treat a missing hook as md. |

<!-- @generated docs-api:themes/ghost-date-picker-input end -->

### `GhostDatePickerTrigger`

<!-- @generated docs-api:vue/ghost-date-picker-trigger begin -->

<!-- Source: packages/vue/manifests/ghost-date-picker-trigger.manifest.json. Run pnpm docs:api:write after it changes. -->

| Slot      | Slot props | Description                                                      |
| --------- | ---------- | ---------------------------------------------------------------- |
| `default` | —          | Visible trigger content. Defaults to a decorative calendar icon. |

<!-- @generated docs-api:vue/ghost-date-picker-trigger end -->

<!-- @generated docs-api:themes/ghost-date-picker-trigger begin -->

<!-- Source: packages/themes/manifests/ghost-date-picker-trigger.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostDatePickerTrigger` API, which it forwards:

| Prop   | Type                   | Default | Description                                                                      |
| ------ | ---------------------- | ------- | -------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Control size. The default omits data-size so CSS can treat a missing hook as md. |

<!-- @generated docs-api:themes/ghost-date-picker-trigger end -->

### `GhostDatePickerContent` {#content-api}

<!-- @generated docs-api:vue/ghost-date-picker-content begin -->

<!-- Source: packages/vue/manifests/ghost-date-picker-content.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                 | Type                                                                                                                                                                             | Default          | Description                                                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `closeLabel`         | `string`                                                                                                                                                                         | —                | Accessible name of the built-in Close control. Wins over the root's `messages.close`. Falls back to 'Close date picker'.                          |
| `endDateInstruction` | `string`                                                                                                                                                                         | —                | Polite instruction announced after the first range activation. Wins over the root's `messages.chooseEndDate`. Falls back to 'Choose an end date'. |
| `flip`               | `boolean \| GhostPopoverFlipOptions`                                                                                                                                             | `true`           | Flip to the opposite side when overflowing. With `true`, it counts the last 8px before the edge as full.                                          |
| `offset`             | `boolean \| GhostPopoverOffsetOptions`                                                                                                                                           | `4`              | Distance or axis offsets between anchor and content.                                                                                              |
| `placement`          | `Placement` `'bottom' \| 'bottom-end' \| 'bottom-start' \| 'left' \| 'left-end' \| 'left-start' \| 'right' \| 'right-end' \| 'right-start' \| 'top' \| 'top-end' \| 'top-start'` | `"bottom-start"` | Preferred placement relative to the input (or trigger).                                                                                           |
| `portal`             | `boolean`                                                                                                                                                                        | `true`           | Teleport through `GhostPortal` when `true`; render inline when `false`.                                                                           |
| `portalTo`           | `GhostPortalTarget`                                                                                                                                                              | —                | Teleport target when `portal` is `true`. When not set, the nearest `GhostConfigProvider` decides, then `'body'`.                                  |
| `shift`              | `boolean \| GhostPopoverShiftOptions`                                                                                                                                            | `true`           | Shift along the cross axis to stay in view. With `true`, it stays 8px away from the edge.                                                         |
| `strategy`           | `Strategy` `'absolute' \| 'fixed'`                                                                                                                                               | `"absolute"`     | CSS positioning strategy.                                                                                                                         |

| Slot      | Slot props | Description                                                                      |
| --------- | ---------- | -------------------------------------------------------------------------------- |
| `default` | —          | Calendar and optional help/error content. Defaults to `GhostDatePickerCalendar`. |

<!-- @generated docs-api:vue/ghost-date-picker-content end -->

<!-- @generated docs-api:themes/ghost-date-picker-content begin -->

<!-- Source: packages/themes/manifests/ghost-date-picker-content.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostDatePickerContent` API, which it forwards.

<!-- @generated docs-api:themes/ghost-date-picker-content end -->

### `GhostDatePickerCalendar`

<!-- @generated docs-api:vue/ghost-date-picker-calendar begin -->

<!-- Source: packages/vue/manifests/ghost-date-picker-calendar.manifest.json. Run pnpm docs:api:write after it changes. -->

| Slot      | Slot props | Description                                                                                                                        |
| --------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `default` | —          | Custom `GhostCalendar*` part composition. Defaults to a header with previous/next month buttons and heading, followed by the grid. |

<!-- @generated docs-api:vue/ghost-date-picker-calendar end -->
