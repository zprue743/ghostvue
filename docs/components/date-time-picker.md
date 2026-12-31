# GhostDateTimePicker

`GhostDateTimePicker` joins a date field and a time field into one value, with or
without a time zone. The parts of [`GhostDatePicker`](./date-picker.md) and
[`GhostTimePicker`](./time-picker.md) work inside it. Import them from
`@ghostvue/themes` for the default look, or from `@ghostvue/vue` for headless use.

<GhostExample id="date-time-picker/local" />

Two separate pickers leave you to join their values, and that goes wrong on the days
when clocks change. This picker asks or explains instead of choosing for the person.

It does not take a range, seconds, or a time zone from the person. For a range, use
two pickers and compare them in your schema.

Importing from `@ghostvue/themes` loads every style the picker needs. If you import
from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/date-time-picker.css`,
with the recipes of the parts that you use. See
[which import each recipe needs](/themes/default#recipe-imports).

## Choose local or zoned {#local-or-zoned}

| The value is                                                                | Use            | Value              |
| --------------------------------------------------------------------------- | -------------- | ------------------ |
| One moment for people in different places, such as a meeting or a deadline  | `time-zone`    | `ZonedDateTime`    |
| What the clock on the wall shows, wherever that is, such as a daily routine | no `time-zone` | `CalendarDateTime` |

`time-zone` also decides the type of `v-model`, `min-value` and `max-value`, so
TypeScript reports a value of the other kind.

Values have private fields, which a deep `ref` or `reactive` breaks. Keep them in a
`shallowRef` or in a `shallowReactive` object.

### A local date and time

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostDateTimePicker,
  GhostInputGroup,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  parseDateTime,
  type CalendarDateTime,
} from '@ghostvue/themes'

const remindAt = shallowRef<CalendarDateTime | null>(
  parseDateTime('2027-06-08T09:00'),
)
</script>

<template>
  <GhostDateTimePicker v-model="remindAt" name="remindAt">
    <fieldset>
      <legend>Remind me</legend>
      <GhostInputGroup v-slot="control">
        <GhostDatePickerInput v-bind="control" aria-label="Date" />
        <GhostDatePickerTrigger />
      </GhostInputGroup>
      <GhostDatePickerContent />
      <GhostInputGroup v-slot="control">
        <GhostTimePickerInput v-bind="control" aria-label="Time" />
        <GhostTimePickerTrigger />
      </GhostInputGroup>
      <GhostTimePickerContent />
    </fieldset>
  </GhostDateTimePicker>
</template>
```

The picker renders no element of its own. Put the parts in a `fieldset` or a
[`GhostFieldset`](./fieldset.md), whose legend names the pair. A
[`GhostInputGroup`](./input-group.md) draws one frame around each input and its button. The triggers and the
content parts are optional.

### A moment in a time zone

<GhostExample id="date-time-picker/meeting" />

Show the zone, for example in the legend. The fields show the value in `time-zone`,
and new values are in that zone too.

Many servers store a moment as an ISO instant in UTC. Convert it on the way in and
on the way out:

```ts
import { parseAbsolute } from '@internationalized/date'

const zone = 'America/Chicago'
const startsAt = shallowRef(parseAbsolute('2027-06-08T14:00:00Z', zone))

// In the submit handler: "2027-06-08T14:00:00.000Z"
const instant = startsAt.value.toAbsoluteString()
```

`parseAbsolute` is the only part that needs `@internationalized/date` in your app.
`parseDateTime` and `parseZonedDateTime` are exported next to the picker.

When `time-zone` changes, the picker keeps the moment and shows it on the new clock.
To keep the clock time instead, set a new value yourself. To add or remove
`time-zone`, remount the picker with another `key`.

## When clocks change {#clock-changes}

<GhostExample id="date-time-picker/clock-changes" />

This applies only with `time-zone`.

- **Clocks go back.** In Chicago, 1:30 AM on November 7, 2027 happens twice.
  `GhostDateTimePickerOccurrence` then appears and asks which one is meant. Nothing
  is committed before the person answers. Put it after the time field. It renders
  nothing at any other time.
- **Clocks go forward.** 2:30 AM on March 14, 2027 does not happen. The text stays in
  the field with an error that names the times before and after the change.

A saved value keeps its occurrence: the second 1:30 AM stays the second one when
people open the form and submit it without a change.

Always add `GhostDateTimePickerOccurrence` when you set `time-zone`. Without it, a
repeated time cannot be committed, and development logs
[GHOST176](../warnings.md#ghost176).

## When the value changes

`update:modelValue` fires once, when both fields are filled in, allowed, and name one
moment. That happens when a date, a time or an occurrence is picked, on **Enter**, or
when focus leaves the picker.

A half-finished value is never emitted. The model keeps the last complete value, and
the empty field says what is missing once focus leaves the picker. Clearing both
fields gives `null`.

## Use with `GhostForm` {#use-with-ghostform}

Give the date field the path of the value in your schema, such as `starts`, and the
time field another name, such as `startsTime`:

```vue
<GhostField name="starts"><!-- date parts --></GhostField>
<GhostField name="startsTime"><!-- time parts --></GhostField>
```

The second name does not have to be in the schema. It lets a time that the picker
rejects block the submit. Without it, the form would submit the earlier value.

Each field shows the errors of its own half. An error about the whole value, such as
the one of `required` or of your schema, is on the date field.

## Limit the dates and times

| Prop                   | Use                                                                          |
| ---------------------- | ---------------------------------------------------------------------------- |
| `minValue`, `maxValue` | The first and the last allowed moment. With a zone they compare as instants. |
| `step`                 | The minutes between allowed times, counted from midnight                     |
| `isDateDisabled`       | Single dates that are not available                                          |
| `isTimeDisabled`       | Single times that are not available. It gets the time and the date.          |
| `listStep`             | The minutes between times in the list. It does not limit what people type.   |

`isDateDisabled` also decides the calendar's days. Without a date, the list shows the
times of a whole day.

## Submit the value

With a `name`, one hidden input submits the value:

| Value              | Text                                         |
| ------------------ | -------------------------------------------- |
| `CalendarDateTime` | `2027-03-01T09:05`                           |
| `ZonedDateTime`    | `2027-11-07T01:30:00-06:00[America/Chicago]` |
| `null`             | an empty string                              |

`parseZonedDateTime` reads the second form back as the same moment. Seconds in a value
stay until the person commits another date or time.

## Locale and messages

`locale` sets the text of the times and the names in the calendar and in messages.
Dates are typed as `YYYY-MM-DD` in every locale. Set `parse-date` and `format-date`
together for
[another format](./date-picker.md#custom-formats-and-locale), and say what it is in
`messages.dateFormatHint`.

The picker's own texts are English. Replace them with `messages`:

```vue
<GhostDateTimePicker
  v-model="startsAt"
  time-zone="America/Chicago"
  :messages="{
    dateMissing: 'Choose the day of the meeting.',
    occurrence: (time) => `Clocks go back that night. Which ${time}?`,
  }"
>
```

`GhostDateTimePickerMessages` holds the texts of both fields. The ones for the time
have the names that [`GhostTimePicker`](./time-picker.md) uses, and the ones for the
date start with `date`.

## Accessibility

- Give the pair a legend, and each input a label with [`GhostField`](./field.md) or
  `aria-label`.
- When the choice between two occurrences appears, a screen reader announces its
  question once typing pauses.
- When the choice disappears while it has focus, focus goes to the time input.

| Key           | Behavior                                                                     |
| ------------- | ---------------------------------------------------------------------------- |
| `Enter`       | In an input, commits both fields, or shows what is missing. Then submits     |
| `Escape`      | In an input, restores its last committed text                                |
| `Down` / `Up` | In the time input, opens the list. In the choice, commits the other time     |
| `Tab`         | Moves to the next field, and from the time input to the choice when it shows |

The calendar has the keys of [`GhostDatePicker`](./date-picker.md#accessibility), and
the list those of [`GhostTimePicker`](./time-picker.md#accessibility).

NVDA, VoiceOver and phone keyboard checks have not been recorded yet. See the
[GhostDateTimePicker specification](/specs/date-time-picker) for the full contract.

## Advanced: headless use

<GhostExample id="date-time-picker/headless" />

The slot of `GhostDateTimePicker` has what you need to build your own choice between
two occurrences: `occurrences` holds both moments in order, or nothing, and
`chooseOccurrence(moment)` commits one.

### Composable

`useGhostDateTimePicker` holds the value and the rules for markup of your own. It
takes the props of `GhostDateTimePicker` as values, refs or getters, except `name`
and `form`, and calls `onValueChange`.

```ts
const { date, time, errors, occurrences, commit } = useGhostDateTimePicker({
  timeZone: 'America/Chicago',
})
```

`date` and `time` hold the text and the popup of each field. Call `checkHalf('date')`
or `checkHalf('time')` when a field loses focus, and `commit()` on **Enter** and when
focus leaves the pair. `commit()` returns `false` when something is missing or wrong.

### Component refs

The ref of `GhostDateTimePickerOccurrence` exposes `element`, which is `null` while
there is nothing to choose, and `focus(options?)`.

### Styling hooks

<!-- @generated docs-api:styling/ghost-date-time-picker begin -->

<!-- Source: styling in packages/vue/manifests/ghost-date-time-picker.manifest.json, packages/vue/manifests/ghost-date-time-picker-occurrence.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                       | Hook                            | Description                                                             |
| ------------------------------- | ------------------------------- | ----------------------------------------------------------------------- |
| `GhostDateTimePicker`           | `data-part="format-hint"`       | Visually hidden format of the date. It describes the date input.        |
| `GhostDateTimePicker`           | `data-part="error-description"` | Visually hidden errors that no GhostField shows, one element per input. |
| `GhostDateTimePicker`           | `data-part="announcement"`      | Visually hidden status that asks which occurrence is meant.             |
| `GhostDateTimePickerOccurrence` | `data-part="root"`              | The fieldset around the two occurrences.                                |
| `GhostDateTimePickerOccurrence` | `data-part="legend"`            | The question, such as "Which 1:30 AM?".                                 |
| `GhostDateTimePickerOccurrence` | `data-part="option"`            | The label around one radio and its text.                                |
| `GhostDateTimePickerOccurrence` | `data-state="invalid"`          | The picker needs a choice, after focus has left it or a submit.         |
| `GhostDateTimePickerOccurrence` | `data-state="disabled"`         | The picker is disabled or read-only.                                    |

The components on this page also set `[aria-invalid]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-date-time-picker end -->

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the
provider, as do the strings that `messages` leaves out. The calendar and the list
follow its `portalTo` and `dir`.

### `GhostDateTimePicker`

<!-- @generated docs-api:vue/ghost-date-time-picker begin -->

<!-- Source: packages/vue/manifests/ghost-date-time-picker.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                  | Type                                                       | Default | Description                                                                                                                                                                    |
| --------------------- | ---------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `defaultValue`        | `GhostDateTimePickerValue<Zone>`                           | —       | Initial uncontrolled value and form-reset target.                                                                                                                              |
| `defaultVisibleMonth` | `CalendarDate`                                             | —       | Month shown when the calendar opens empty.                                                                                                                                     |
| `disabled`            | `boolean`                                                  | `false` | Disables every part and omits the field from form submit.                                                                                                                      |
| `form`                | `string`                                                   | —       | ID of the owner form when it is not an ancestor.                                                                                                                               |
| `formatDate`          | `GhostDatePickerFormat`                                    | —       | Synchronous formatter of the date text. Defaults to ISO YYYY-MM-DD.                                                                                                            |
| `hourCycle`           | `GhostTimePickerHourCycle` `'h12' \| 'h23'`                | —       | 12-hour or 24-hour text. Omitted, the locale decides.                                                                                                                          |
| `invalid`             | `boolean`                                                  | `false` | Consumer-owned validity of the whole value. Adds the external-invalid error.                                                                                                   |
| `isDateDisabled`      | `((date: CalendarDate) => boolean)`                        | —       | Marks single dates unavailable. Synchronous and pure.                                                                                                                          |
| `isTimeDisabled`      | `((time: Time, date: CalendarDate) => boolean)`            | —       | Marks single times of the chosen date unavailable. Synchronous and pure. Not called before there is a date.                                                                    |
| `listStep`            | `number`                                                   | `30`    | Minutes between times in the list. Rounded up to a multiple of step, and at least 5.                                                                                           |
| `locale`              | `string`                                                   | —       | Language of the calendar, the time text and the dates in messages. When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.                                    |
| `maxValue`            | `GhostDateTimePickerDateTime<Zone>`                        | —       | Latest value, inclusive. Zoned bounds compare as instants.                                                                                                                     |
| `messages`            | `Partial<GhostDateTimePickerMessages>`                     | —       | Localized text of the errors, the hint, the list and the choice between two occurrences. Omitted entries use the English defaults.                                             |
| `minValue`            | `GhostDateTimePickerDateTime<Zone>`                        | —       | Earliest value, inclusive. Zoned bounds compare as instants.                                                                                                                   |
| `modelValue`          | `GhostDateTimePickerValue<Zone>`                           | —       | Controlled value. undefined is uncontrolled and null is empty.                                                                                                                 |
| `name`                | `string`                                                   | —       | Name of the hidden input that submits the value.                                                                                                                               |
| `parseDate`           | `GhostDatePickerParse`                                     | —       | Synchronous parser of the date text. Defaults to ISO YYYY-MM-DD.                                                                                                               |
| `readonly`            | `boolean`                                                  | `false` | The text can be focused and copied, but not edited, and both popups stay closed.                                                                                               |
| `required`            | `boolean`                                                  | `false` | Applies the native required constraint to both inputs.                                                                                                                         |
| `step`                | `number`                                                   | `1`     | Allowed minutes between times, counted from midnight. A whole number from 1 to 720.                                                                                            |
| `timeZone`            | `string`                                                   | —       | IANA zone, such as America/Chicago. Set, the value is a ZonedDateTime. Omitted, it is a CalendarDateTime. The zone can change, but remount with a new key to add or remove it. |
| `today`               | `CalendarDate`                                             | —       | Current date for the calendar. The picker never reads the clock.                                                                                                               |
| `weekStartsOn`        | `GhostDatePickerWeekday` `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6` | —       | First day of the week in the calendar, with Sunday as 0. Omitted, the locale decides.                                                                                          |

| Slot      | Slot props                                                                                                                                                                                                                                                                               | Description              |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| `default` | `chooseOccurrence: (occurrence: ZonedDateTime) => void`, `clear: () => void`, `close: () => void`, `errors: GhostDateTimePickerError[]`, `occurrences: ZonedDateTime[]`, `openCalendar: () => void`, `openList: () => void`, `pending: boolean`, `value: GhostDateTimePickerValue<Zone>` | The parts of the picker. |

<!-- @generated docs-api:vue/ghost-date-time-picker end -->

The slot gives `value`, `pending`, `errors`, `occurrences`, `chooseOccurrence`,
`clear`, `openCalendar`, `openList` and `close`.

Each error is `{ code, part, message }`, where `part` is `date`, `time` or `both`.
The codes are those of [`GhostTimePicker`](./time-picker.md#api) and `incomplete`,
`skipped-time` and `occurrence`.

`configuration` means an unknown `time-zone`, a value or bound of the other kind, or
a `min-value` after `max-value`. The popups then stay closed, and development logs
[GHOST177](../warnings.md#ghost177).

### `GhostDateTimePickerOccurrence`

<!-- @generated docs-api:vue/ghost-date-time-picker-occurrence begin -->

<!-- Source: packages/vue/manifests/ghost-date-time-picker-occurrence.manifest.json. Run pnpm docs:api:write after it changes. -->

No props, events, or slots.

<!-- @generated docs-api:vue/ghost-date-time-picker-occurrence end -->

It takes no props. Other attributes go to its `fieldset`.

### Themed parts

<!-- @generated docs-api:themes/ghost-date-time-picker begin -->

<!-- Source: packages/themes/manifests/ghost-date-time-picker.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostDateTimePicker` API, which it forwards.

<!-- @generated docs-api:themes/ghost-date-time-picker end -->

The props of the date and time parts are on the pages of
[`GhostDatePicker`](./date-picker.md#api) and
[`GhostTimePicker`](./time-picker.md#api). Inside this picker, set the value, the name
and the limits on `GhostDateTimePicker` only.
