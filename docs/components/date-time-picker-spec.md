---
schemaVersion: 1.0.0
component: GhostDateTimePicker
components:
  - GhostDateTimePicker
  - GhostDateTimePickerOccurrence
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25 as written in PR #1087: https://github.com/zprue743/ghostvue/pull/1087, after an independent review whose blocking findings were applied. Its non-blocking choices stand as drafted. Design approval only; not merge approval of any implementation. On 2026-12-31 zprue743 approved the amendment for one frame around input and trigger, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-date-time-picker.manifest.json
  - packages/vue/manifests/ghost-date-time-picker-occurrence.manifest.json
  - packages/themes/manifests/ghost-date-time-picker.manifest.json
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

# GhostDateTimePicker specification

**Status:** Approved on 2026-12-25 by zprue743 for `0.9.0` (see
[Approval](#approval)). It builds on [GhostTimePicker](/specs/time-picker).

**Related:** [GhostDatePicker](/specs/date-picker) and the
[scheduler's time zone rules](/specs/scheduler).

> **Amendment (approved 2026-12-31 for 0.12.0, not implemented yet):** input and trigger in one frame. See
> [Date and time inputs in one frame](/specs/input-group#picker-frame-amendment) in the input group specification.

## Purpose and user problems

`GhostDateTimePicker` takes a date and a time as one value, with or without a
time zone.

Two separate pickers leave the app to join them, and the join goes wrong when
clocks change. In Chicago on November 7, 2027, 1:30 AM happens twice. On March
14, 2027, 2:30 AM does not happen. Common code picks an instant silently in both
cases and a meeting moves by an hour. This component asks or explains, by the
same rules that `GhostScheduler` uses.

## Non-goals

- Date-time ranges. Use two pickers and a schema rule.
- A time zone picker. The app supplies the zone and shows it.
- Seconds, and calendars other than Gregorian.
- One text field that parses a date and time together.
- One popup that holds the calendar and the times together.

## Public API

### Parts

`GhostDateTimePicker` is a renderless root. It provides the date picker and time
picker contexts, so the existing parts work inside it with the same markup, props
and keys:

- **Date:** `GhostDatePickerInput`, `GhostDatePickerTrigger`,
  `GhostDatePickerContent` and `GhostDatePickerCalendar`.
- **Time:** `GhostTimePickerInput`, `GhostTimePickerTrigger` and
  `GhostTimePickerContent`.
- **`GhostDateTimePickerOccurrence`** (new): the choice between the two
  occurrences of a repeated time. It renders nothing at any other time.

Inside, those parts change in one private way. Today the date input and trigger
ask their root to commit without saying why. Here **Enter** reports a missing half
and moving to the other half does not, so the parts tell the root whether it was
**Enter**, a blur or the trigger, and when focus leaves them. The date picker's
context is not exported, so no public API changes.

The root and the new part are in `@ghostvue/vue`, with themed wrappers in
`@ghostvue/themes`. `useGhostDateTimePicker` holds the behavior.
`CalendarDateTime`, `parseDateTime` and `ZonedDateTime` are re-exported beside
`CalendarDate`.

```vue
<GhostDateTimePicker
  v-model="startsAt"
  time-zone="America/Chicago"
  name="starts"
>
  <fieldset>
    <legend>Starts (Central Time)</legend>
    <GhostField name="starts">
      <GhostFieldLabel>Date</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostDatePickerInput v-bind="field" />
        <GhostDatePickerTrigger />
        <GhostDatePickerContent><GhostDatePickerCalendar /></GhostDatePickerContent>
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>
    <GhostField name="startsTime">
      <GhostFieldLabel>Time</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostTimePickerInput v-bind="field" />
        <GhostTimePickerTrigger />
        <GhostTimePickerContent />
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>
    <GhostDateTimePickerOccurrence />
  </fieldset>
</GhostDateTimePicker>
```

### Props and configuration

| Prop                                                          | Type                                                  | Default   | Contract                                                                             |
| ------------------------------------------------------------- | ----------------------------------------------------- | --------- | ------------------------------------------------------------------------------------ |
| `timeZone`                                                    | `string`                                              | omitted   | IANA zone. Set: the value is a `ZonedDateTime`. Omitted: it is a `CalendarDateTime`. |
| `modelValue`                                                  | `ZonedDateTime \| null` or `CalendarDateTime \| null` | omitted   | Controlled value.                                                                    |
| `defaultValue`                                                | same                                                  | `null`    | Initial value and form reset baseline.                                               |
| `minValue`, `maxValue`                                        | `ZonedDateTime` or `CalendarDateTime`                 | omitted   | Inclusive bounds. Zoned bounds compare as instants.                                  |
| `isDateDisabled`                                              | `(date: CalendarDate) => boolean`                     | omitted   | As on the date picker.                                                               |
| `isTimeDisabled`                                              | `(time: Time, date: CalendarDate) => boolean`         | omitted   | As on the time picker, with the chosen date. Not called before a date is known.      |
| `step`, `listStep`, `hourCycle`                               |                                                       |           | As on the time picker. Steps count from midnight.                                    |
| `weekStartsOn`, `today`, `defaultVisibleMonth`                |                                                       |           | As on the date picker.                                                               |
| `parseDate`, `formatDate`                                     | date picker `parse` and `format`                      | ISO       | Text of the date half.                                                               |
| `locale`                                                      | `string`                                              | `'en-US'` | Both halves.                                                                         |
| `disabled`, `readonly`, `required`, `invalid`, `name`, `form` |                                                       |           | As on the date picker, for the whole value.                                          |
| `messages`                                                    | `Partial<GhostDateTimePickerMessages>`                | `{}`      | Below.                                                                               |

**Types.** Whether `timeZone` is present decides the type of the model, the
bounds and the emitted value together. `v-model` with a
`Ref<ZonedDateTime | null>` compiles only with `time-zone`, and one with a
`Ref<CalendarDateTime | null>` only without. The kind is fixed for an instance:
remount with a new `key` to change it. The zone itself may change.

`GhostDateTimePickerMessages` holds the members of `GhostTimePickerMessages`,
which describe the time half except where the table says otherwise, the date
picker's texts (`dateFormatHint`, `dateParse`, `dateOutOfRange`,
`dateUnavailable`), and:

| Member              | Default text                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `required`          | "Enter a date and time." For the whole value.                                                                                                          |
| `externalInvalid`   | "Check this date and time." For the whole value.                                                                                                       |
| `dateUncommitted`   | "Confirm this date." `uncommitted` stays the time half's.                                                                                              |
| `dateMissing`       | "Enter a date."                                                                                                                                        |
| `timeMissing`       | "Enter a time."                                                                                                                                        |
| `skippedTime`       | "2:30 AM does not occur on Sunday, March 14 in Central Time. Clocks go forward from 2:00 AM to 3:00 AM. Choose a time before 2:00 AM or from 3:00 AM." |
| `occurrence`        | "Which 1:30 AM?"                                                                                                                                       |
| `occurrenceOption`  | "First 1:30 AM (UTC-5)" and "Second 1:30 AM (UTC-6)"                                                                                                   |
| `occurrenceMissing` | "Choose which 1:30 AM."                                                                                                                                |

The last four receive the date, time, zone and gap or occurrence they need as
arguments, with the scheduler's wording.

### v-model contracts

- **One value.** `update:modelValue` fires once, when both halves are complete,
  valid and name exactly one moment. A half-finished value is never emitted, and
  the last complete value stays in the model meanwhile.
- Clearing both halves commits `null`. Clearing one is `incomplete` and keeps
  the model, as a date range does.
- **Zoned display.** The halves show the value converted to `timeZone`. Emitted
  values are in `timeZone`.
- **Changing `timeZone`** keeps the instant, shows its new local date and time,
  and emits nothing. An unfinished draft is kept as text and read in the new
  zone.
- **Untouched values.** Focus and blur without an edit emit nothing, so a value
  with seconds, one in another zone, or the second 1:30 AM is never rewritten.
  After an edit, seconds are zero.
- **Form entry.** One hidden input, and the only entry: the radios of the
  Occurrence part have no form owner, so they are never in `FormData`. Local: `2027-03-01T09:05`, with seconds only
  when the value has them, as a native `datetime-local` input submits. Zoned:
  `ZonedDateTime#toString()`, such as
  `2027-11-07T01:30:00-06:00[America/Chicago]`, which `parseZonedDateTime` reads
  back to the same instant.

### Clock changes {#date-time-picker-clock-changes}

These apply only with `timeZone`. A local value has no clock changes, and 2:30 AM
is valid on every date.

- **Repeated time.** The Occurrence part appears, already while typing, as soon as
  both halves can be read, so it is there when **Tab** leaves the time input. It
  has neither option chosen, and
  the value is not committed until one is. Choosing commits it. When the date and
  time are those of the current value, its own occurrence is chosen already.
  Changing the date or time to another repeated one clears the choice.
- **Skipped time.** The text stays as typed and the Time field shows
  `skippedTime`. Nothing is shifted. Skipped times are disabled in the list. A
  date that a zone skipped entirely is disabled in the calendar.
- **In the list** a repeated time appears once. It is disabled only when both
  occurrences are out of range. When one is, the other is used without asking.
- The kind of a time is found as the
  [scheduler](/specs/scheduler) finds it: from the `earlier` and `later`
  conversions of `toZoned`. The `compatible` conversion is never used, because it
  picks an instant silently. The scheduler finds it only on leaving a field. That
  is too late here: the next stop would already be outside the picker.
- If a repeated time comes up and no Occurrence part is mounted, development logs
  a warning with a new GHOST code. The root slot also gives what is needed to
  build another control.

### Events, callbacks, slots, and exposed methods

- `update:modelValue`. There is no combined `open` model, because there are two
  popups.
- Root slot: `{ value, pending, errors, occurrences, chooseOccurrence, clear, openCalendar, openList, close }`.
  `occurrences` is empty, or the two `ZonedDateTime` candidates in time order.
- Errors are `{ code, part: 'date' | 'time' | 'both', message }`. Codes: those of
  both pickers, `incomplete`, `skipped-time` and `occurrence`.
- The Occurrence part exposes `element` and `focus()`.

## State model

The two drafts, the committed value and the occurrence choice are separate.

| Moment                                             | What happens                                                                                                                                       |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typing                                             | If both halves can be read, the time is classified as unique, repeated or skipped, and the Occurrence part appears or goes. No error is shown yet. |
| A half loses focus, or a date or time is picked    | That half is checked and shows its own error, `skipped-time` included.                                                                             |
| Both halves are valid and name one moment          | The value is committed when a date, time or occurrence is **picked**, on **Enter**, or when focus leaves the picker.                               |
| Focus leaves the picker or **Enter**, not complete | `incomplete` on the empty half, or `occurrence`. The model is unchanged.                                                                           |
| **Escape** in a half                               | Restores that half's committed text.                                                                                                               |
| Submit attempt                                     | Every remaining error is revealed, without committing.                                                                                             |

"Leaves the picker" counts both halves, both popups and the Occurrence part as
one group, so moving from Date to Time reports nothing about the empty time.

### Loading, empty, disabled, read-only, and error states

As on the date picker. `configuration` covers an unknown zone, a value or bound of
the other kind, and `minValue` after `maxValue`. With an unknown zone nothing can
be committed.

**Error routing** follows the
[date picker's rules](/specs/date-picker#field-and-form-error-flow-amendment):
`date` errors go to the field of the date input and `time` errors to the field of
the time input. `incomplete` goes to the empty half. `skipped-time` and
`occurrence` go to the time field. `out-of-range` goes to the date field when no time on that date is allowed, and
to the time field otherwise. The whole-value errors `required` and
`external-invalid` go to the date field.

In a `GhostForm`, give the date field the value's schema path, such as `starts`,
and the time field another name, such as `startsTime`. The second name does not
have to be in the schema. Without it, an unreadable time does not block the form
and the earlier value is submitted. With one name on both, each field shows the
other's errors.

### Async behavior

None.

## Consumer data

Values are never changed. JavaScript `Date`, strings and numbers are a type error
and a `configuration` error. The guide shows the conversion from and to an ISO
instant with `parseAbsolute`, which the app imports from
`@internationalized/date`. Hold values
in `shallowRef` or `shallowReactive`.

## Accessibility contract

### Semantics and relationships

- The app names the group: a native fieldset or
  [`GhostFieldset`](/specs/fieldset#fieldset-component-amendment). The
  root renders no element, so it cannot.
- With a `timeZone`, the zone must be visible. The guide puts it in the legend.
- The Occurrence part is a `GhostRadioGroup` fieldset with `messages.occurrence`
  as its legend. It has `aria-invalid` and is described by the message while
  `occurrence` is reported.

### Keyboard interaction

Each half keeps its own picker's keys. The Occurrence part has radio group keys,
and choosing with the arrow keys commits. **Enter** in a half commits the pair
when it is complete, and otherwise reports what is missing. It submits the form
only when nothing is unfinished.

### Focus behavior

Choosing a date returns focus to the date trigger, and choosing a time to the
time input. Focus never jumps from one half to the other. When the Occurrence
part disappears while it holds focus, focus goes to the time input.

### Assistive technology expectations

The Occurrence part appears after the time field in reading order. When it appears, a polite announcement reads its legend once typing pauses. If
focus has left the picker without a choice, the `occurrence` error on the time field is announced
instead, so the person hears one of them and never both.

## Rendering and customization

The Occurrence part has class `ghost-date-time-picker-occurrence` and `data-part`
`root`, `legend` and `option`. The other parts keep their hooks. The themed
wrapper styles the Occurrence part with the radio group recipe. It adds no layout
for the pair: the app or a card decides whether date and time share a row.

## Environment behavior

### SSR and hydration

The picker never reads the clock or the browser's zone. `timeZone` is always
explicit, so server and client agree. The zone rules come from each runtime's own
data. If those differ for a future date, the client's reading is shown after
hydration and nothing is emitted.

### Mobile and touch

As on the two pickers. The Occurrence options follow the coarse-pointer floor.

## Performance

Classifying a time costs two conversions. The list classifies its times, at most
288, only on dates whose UTC offset changes. Formatters are cached.

## Composition

The root builds on `useGhostDatePicker`, `useGhostTimePicker` and
`GhostRadioGroup`. The clock-change logic moves out of the scheduler's model into
a shared private module, so the two cannot drift. It is not exported.

Inside this root the halves submit nothing themselves, and a `modelValue` or
`name` belongs on this root only.

## Test plan

Fixtures: `America/Chicago` on 2027-03-14 and 2027-11-07, `Australia/Lord_Howe`
(half-hour change), `America/Santiago` (change at midnight), `Pacific/Apia` on
2011-12-30 (skipped date) and `UTC`.

| Invariant                                                        | Violating example                                          | Evidence                                    |
| ---------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------- |
| Both 1:30 AMs on 2027-11-07 can be chosen and differ by one hour | Only the first can be reached                              | Browser by keyboard; both form entries      |
| A repeated time is never committed without a choice              | Leaving the field saves the first one                      | Vue test, no update                         |
| **Tab** from the time input reaches the choice                   | It appears after focus has moved past it                   | Browser, typed and picked                   |
| The form has exactly one entry                                   | The radios add a second                                    | `FormData` with the part shown              |
| An unreadable time blocks `GhostForm`                            | The earlier value is submitted                             | Form test with the guide's names            |
| A skipped time is never shifted                                  | 2:30 AM becomes 3:30 AM                                    | Vue test per fixture, message and no update |
| A loaded second 1:30 AM survives focus, blur and submit          | It becomes the first one                                   | Vue test and `FormData`                     |
| Changing the zone keeps the instant and emits nothing            | 9:00 AM Chicago becomes 9:00 AM Tokyo                      | Vue test                                    |
| One complete edit gives one update                               | Picking a date emits a value at midnight                   | Vue test                                    |
| Moving from Date to Time reports no missing time                 | An error flashes on the time field                         | Browser                                     |
| Bounds compare as instants                                       | The second 1:30 AM is accepted before a bound of the first | Unit test                                   |
| The model type follows `timeZone`                                | A local ref compiles with a zone                           | Type tests in templates, both ways          |
| Date and time pickers used alone behave as before                | A context change breaks them                               | Existing tests, unchanged                   |

Also: both popups inside `GhostDialog`, reset, error routing with a schema, axe
with the Occurrence part shown, SSR and hydration, RTL and 320 CSS pixels.
Manual: NVDA with Firefox and VoiceOver with Safari through both Chicago dates.

## Documentation plan

`docs/components/date-time-picker.md` leads with choosing local or zoned: zoned
for a moment that people elsewhere must share, local for a time that means the
same on the wall everywhere. Examples: a local reminder, a zoned meeting, both
clock changes, and a `GhostForm`.

## Compatibility and release impact

Additive: minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. The date
picker keeps rejecting date-time values. `GhostScheduler` keeps its behavior when
its clock-change logic moves; its tests prove that.

## Open architectural questions

None. The approval settled two choices:

- **Requiring a choice** for a repeated time. It adds one step on one night a
  year, and matches
  `GhostScheduler`. A default of the earlier occurrence needs no step and is
  wrong half the time.
- **Keeping the instant** when the zone changes. It protects a saved meeting.
  An app
  that wants "same clock time, other city" sets a new value itself.

## Approval {#approval}

zprue743 approved this specification on 2026-12-25 as written in
[PR #1087](https://github.com/zprue743/ghostvue/pull/1087), after an independent
review whose blocking findings were applied. This is design approval only, not
merge approval of any implementation.
