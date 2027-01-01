# GhostCalendar

`GhostCalendar` implements a locale-aware month grid for choosing one date, a range
or several dates, following the WAI-ARIA APG date-picker dialog grid keyboard model.
Import the compound parts from `@ghostvue/themes` for default surfaces. The
themed parts add styling only: selection, keyboard navigation, and labels come
from the headless parts in `@ghostvue/vue`. To style the grid yourself, see
[Advanced: headless composition](#advanced-headless-composition).

Values are [`CalendarDate`](https://react-spectrum.adobe.com/internationalized/date/CalendarDate.html)
objects from `@internationalized/date` (shipped as a runtime dependency of
`@ghostvue/vue` and re-exported by both packages). Use `date.toString()` for
ISO `YYYY-MM-DD` strings and `parseDate(iso)` when reading user input.

## Pick a release date {#themed-use}

<GhostExample id="calendar/themed" />

The themed `GhostCalendar` renders a `.ghost-themed-scope` container (consumer
`class` and `style` land on it), so the recipe styles every part without a
page-level `.ghost-theme`. Week rows and the weekday header share seven
equal-width columns; leading and trailing days from adjacent months fill the
first and last weeks in a muted color. Today, selected, range, hover,
focus-visible, unavailable (struck through), and outside-month dates each have
a distinct style, including in forced colors. Day cells and navigation buttons
are squares one small control tall (`control.size.sm.min`: 28, 32, or 36px by
[density](../themes/density.md)) and grow to 44px on coarse pointers. In a
container wider than the month, the columns share the spare width and each
day stays centered in its column. With very large text on a phone, a day keeps
room for two digits and the month scrolls sideways inside the calendar when it
does not fit. A range is one band per week. It stops at the edges of
the week, and at the first and last day of the month.

Themed `GhostCalendarPrevButton` and `GhostCalendarNextButton` render a
decorative chevron by default and keep their accessible names
(`Previous month`, `Next month`); pass slot content to replace the icon. The
example groups a Today button with the navigation inside
`GhostCalendarHeader` and binds `v-model:visible-month` so the button can
bring June back into view. Pass `today` when you need deterministic “today”
styling in SSR, tests, or snapshots. The today cell also carries
`aria-current="date"`. When `today` is omitted, no implicit runtime clock is
used during render.

## Month and year selects {#month-and-year}

<GhostExample id="calendar/month-year" />

For a birthday or an archive, put `GhostCalendarMonthSelect` and
`GhostCalendarYearSelect` in the header in place of the heading. Both are native
selects, so typing jumps to an entry and a phone shows its own picker. Order
them as your locale does.

- The years run from `min-value` to `max-value`. On a side without a bound the
  list goes 100 years from `today`, or from the first visible month.
- Months without a date inside the bounds are disabled. If the current month is
  not open in the year someone chooses, the calendar shows the nearest month
  that is, and a screen reader hears it.
- Choosing emits `update:visibleMonth`. It selects no date, and focus stays on
  the select.
- They are named “Month” and “Year”. Pass `aria-label` to translate them. The
  grid is then named by the month it shows, because no heading names it.

They work the same way in the header of a `GhostDatePickerCalendar`.

## Range selection

<GhostExample id="calendar/availability" />

Set `selection-mode="range"` and bind `v-model` to `{ start, end }`
(inclusive). The first activation starts a range, the second completes it, and
a third starts a new one. Activating a day before the start completes the
range in that order. The calendar treats a one-day value as an open start, so
the next activation after a one-day range extends it; the studio example
replaces that proposal to start a new booking instead.

The studio example combines the range with business rules. `min-value` keeps
past days out of reach, and `is-date-disabled` marks booked days as
unavailable: they are struck through and cannot be activated, though arrow
keys still move focus across them. A range can still span a booked day, so
the example checks the completed range for overlap before enabling **Request
booking**. Use `max-value` to cap how far ahead people can book.

### Two months side by side {#two-months}

<GhostExample id="calendar/two-months" />

Two calendars can share one range and one month. The second one shows the month
after the first, and passes its own month changes back one month earlier. A range
can start in one and end in the other, and arrow keys cross the month edge.

Leave out one navigation button in each header and hide the days of adjacent
months, so that no day is shown twice. Each grid is named by its heading and
keeps its own Tab stop. Where two grids do not fit, do not render the second,
and give the first header both buttons.

## Several dates {#several-dates}

<GhostExample id="calendar/multiple" />

Set `selection-mode="multiple"` for days that form no interval, such as days off
or workshop dates, and bind `v-model` to a `CalendarDate[]`. Activating a day
adds it, and activating it again removes it.

- The calendar emits a new array in date order, without duplicates, and never
  changes yours. Removing the last date emits `[]`.
- Dates stay chosen while other months are shown.
- A date you supply that is unavailable or out of bounds is shown as chosen, but
  cannot be toggled, and stays in the array until you remove it.
- The calendar opens on the earliest chosen date inside `min-value` and
  `max-value`. If all of them may be in the past, also pass
  `default-visible-month`.
- There is no limit prop. The example allows five days: it does not apply an
  update with a sixth, and says why.

`GhostDatePicker` does not have this mode, because its text fields hold one date
or two.

## Value types

The `v-model` type follows `selection-mode`: a single calendar emits a
`CalendarDate`, a range calendar emits `{ start, end }` with two `CalendarDate`
values, and a calendar for several dates emits a `CalendarDate[]`. A calendar
for one date or a range never emits an empty value, so
`shallowRef<CalendarDate | null>(null)` fits a single calendar that starts
empty. If the mode is only known at runtime, the type is the union of these. For a
handler of your own, `GhostCalendarModelValue<'range'>` names the emitted type.

Use `shallowRef` and not `ref`: `ref` unwraps the date class and loses its type.

## Activation events and controlled empty

`GhostCalendar` emits `select` with the activated `CalendarDate` once for every
accepted activation, after `update:modelValue`. It also fires when the date is
already selected, so a wrapper can tell the first range click from a completed
one-day range (both propose `{ start: day, end: day }`). The studio example
reads each activation this way to show “Choose the last day” while a range is
open. Disabled, unavailable, and outside-month dates emit nothing.
`useGhostCalendar` exposes the same hook as `onSelect`.

Bind `:model-value="null"` to keep the calendar controlled while empty.
`undefined` (or omitting the prop) still means uncontrolled. While the value is
`null`, `defaultValue` is ignored, slots report `modelValue` as `undefined`
(or `[]` for several dates),
and `update:modelValue` proposals change nothing until the parent applies
them. Resetting the bound value to `null` clears a pending range start, which
is how **Clear dates** works in the studio example.

With `useGhostCalendar`, set `calendar.modelValue.value = null` to clear a
single date or a range; `undefined` does the same. `onValueChange` then reports
`null`. Clear several dates with `[]`, which is also what it reports for them.
A `ref` that stores each report keeps the calendar controlled. Reading an empty
single date or range still gives `undefined`.

```vue
<GhostCalendar
  :model-value="display"
  selection-mode="range"
  @select="onActivate"
>
  <GhostCalendarGrid />
</GhostCalendar>
```

## Locale

<GhostExample id="calendar/office-locale" />

`locale` drives the `Intl` labels for the month heading, weekday header, and
day names, and the first day of the week (Sunday for `en-US`, Monday for
`en-GB`). Set `week-starts-on` (0 = Sunday) when the layout must not depend on
the locale. The example does this for each office.

Dates are always Gregorian. In a locale with another calendar, such as `fa-IR`,
the labels use its language with Gregorian months and days, so they match the
grid. `th-TH` keeps its own year (2569 for 2026).

The calendar does not translate your own copy. In a translated app, pass
localized `aria-label` values to `GhostCalendarPrevButton`,
`GhostCalendarNextButton` and the month and year selects, and set `lang` on an element around the calendar so
screen readers pronounce the localized names. The selected `CalendarDate`
carries no locale: switching offices relabels the grid, but the selected day
and its ISO string stay the same.

## Custom day cells {#custom-day-cells}

<GhostExample id="calendar/deadlines" />

Pass a `#cell` template to `GhostCalendarGrid` to change what each day shows.
The template replaces the cell's content only: the cell keeps its `gridcell`
role, state attributes, keyboard behavior, and accessible name (add
[the text of a day](#cell-text) to that name yourself). Render
`date.day` yourself when you still want the day number, then add markers next
to or under it.

```vue
<GhostCalendarGrid>
  <template #cell="{ date }">
    {{ date.day }}
    <span v-if="hasDeadline(date)" class="marker" aria-hidden="true" />
  </template>
</GhostCalendarGrid>
```

The `accessibleLabel` slot prop is the full localized date, such as “Saturday,
June 15, 2024”, that the cell's name (`aria-label`) starts with. It is not the
visible day, and the cell applies it for you; use it only to repeat the date
elsewhere, such as in a tooltip. Because the cell has its own name, a screen
reader does not announce text inside the template. Keep markers
`aria-hidden` and write the information they stand for somewhere readable, as
the example does in its status line. The older `formattedDate` slot prop is a
deprecated alias of `accessibleLabel`: it is still passed, and it will not be
removed before 1.0. See the [slot tables](#api) for every slot prop.

### Text in a day {#cell-text}

When a day shows words, such as the titles of its events, people who speak to
their computer say those words, and people who listen need them too. Return them
from `cellText`, and the day's name is the full date, a comma and your text:
“Wednesday, December 15, 2027, 15 Yoga Seniors lunch 2 more”.

```vue
<GhostCalendarGrid :cell-text="({ date }) => partsOf(date).join(' ')">
  <template #cell="{ date }">
    <span aria-hidden="true">
      {{ date.day }}
      <span v-for="part in partsOf(date).slice(1)" :key="part">{{ part }} </span>
    </span>
  </template>
</GhostCalendarGrid>
```

- **Return everything that can be read in the day, in the same order and as one
  piece,** the day number included. Otherwise the name does not contain what the
  day shows, which [WCAG 2.5.3](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html)
  asks for and axe reports as `label-content-name-mismatch`. Extra words go before
  or after it: a day that shows “15” and “4” can return “15 4 bookings”. Text that CSS hides
  at a narrow width may stay in the name.
- **Keep it short:** two titles and a count at most. A screen reader reads the
  whole name on each arrow key, so put the details of the chosen day below the
  calendar.
- Return `undefined` or an empty text for a day without words, and its name stays
  the date. The function gets the same props as the slot, `GhostCalendarCell`
  takes `cellText` too, and the shown content stays `aria-hidden`.

[A month with a day's agenda](./scheduler.md#month) is a complete example.

## Advanced: headless composition {#advanced-headless-composition}

The examples in this section are headless: they import the parts from
`@ghostvue/vue`, which ships behavior only. Each one brings the same small
block of consumer CSS, shown in its source, that lays out the month grid and
styles the today, selected, range, unavailable, and outside-month states
through the parts' `data-part` and `data-state` attributes. Copy that block
once per app when you write your own calendar styles.

### Basic use

<GhostExample id="calendar/basic" />

### Headless range

<GhostExample id="calendar/range" />

### Controlled month

<GhostExample id="calendar/controlled" />

`v-model:visible-month` controls which month is displayed. Combine with
`min-value` / `max-value` and `is-date-disabled` for business rules.

### Headless locale

<GhostExample id="calendar/locale" />

### Styling hooks

<!-- @generated docs-api:styling/ghost-calendar begin -->

<!-- Source: styling in packages/vue/manifests/ghost-calendar.manifest.json, packages/vue/manifests/ghost-calendar-cell.manifest.json, packages/vue/manifests/ghost-calendar-grid.manifest.json, packages/vue/manifests/ghost-calendar-header.manifest.json, packages/vue/manifests/ghost-calendar-heading.manifest.json, packages/vue/manifests/ghost-calendar-month-select.manifest.json, packages/vue/manifests/ghost-calendar-next-button.manifest.json, packages/vue/manifests/ghost-calendar-prev-button.manifest.json, packages/vue/manifests/ghost-calendar-year-select.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                  | Hook                        | Description                                                                                           |
| -------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------- |
| `GhostCalendar`            | `data-part="root"`          | Visually hidden polite live region that announces the visible month after navigation.                 |
| `GhostCalendar`            | `data-state="hidden"`       | Set on the live region while it is visually hidden.                                                   |
| `GhostCalendarCell`        | `data-part="cell"`          | The role=gridcell date control (a button by default); it also sets data-today and data-outside-month. |
| `GhostCalendarCell`        | `data-state="selected"`     | The date is the single selection, or both ends of a one-day range.                                    |
| `GhostCalendarCell`        | `data-state="range-start"`  | The date starts the selected range.                                                                   |
| `GhostCalendarCell`        | `data-state="range-middle"` | The date lies strictly inside the selected range.                                                     |
| `GhostCalendarCell`        | `data-state="range-end"`    | The date ends the selected range.                                                                     |
| `GhostCalendarCell`        | `data-state="none"`         | The date is not selected.                                                                             |
| `GhostCalendarGrid`        | `data-part="grid"`          | The role=grid element holding the weekday row and the week rows of cells.                             |
| `GhostCalendarHeader`      | `data-part="header"`        | The role=group navigation row that holds the heading and month buttons.                               |
| `GhostCalendarHeading`     | `data-part="heading"`       | The month and year label that names the grid.                                                         |
| `GhostCalendarMonthSelect` | `data-part="month-select"`  | The native select with the twelve months.                                                             |
| `GhostCalendarNextButton`  | `data-part="next"`          | The control that moves to the next month.                                                             |
| `GhostCalendarPrevButton`  | `data-part="prev"`          | The control that moves to the previous month.                                                         |
| `GhostCalendarYearSelect`  | `data-part="year-select"`   | The native select with the years.                                                                     |

The components on this page also set `[aria-selected]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-calendar end -->

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the provider.

See the [specification](/specs/calendar). Generated manifest data lives under
`packages/vue/manifests/ghost-calendar.manifest.json` and themed
`packages/themes/manifests/ghost-calendar.manifest.json`.

<!-- @generated docs-api:vue/ghost-calendar begin -->

<!-- Source: packages/vue/manifests/ghost-calendar.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                  | Type                                                             | Default    | Description                                                                                                                                                                                                               |
| --------------------- | ---------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defaultValue`        | `GhostCalendarValue \| readonly DateValue[]`                     | —          | Initial selection when `modelValue` is omitted.                                                                                                                                                                           |
| `defaultVisibleMonth` | `CalendarDate`                                                   | —          | Initial displayed month when `visibleMonth` is omitted. Defaults to the selected date's month, else January 2024; `today` does not affect it.                                                                             |
| `disabled`            | `boolean`                                                        | `false`    | Disables the whole calendar: every date and the month buttons are natively disabled and grid keys are ignored.                                                                                                            |
| `isDateDisabled`      | `((date: CalendarDate) => boolean)`                              | —          | Marks extra dates unavailable. They stay focusable, carry `aria-disabled="true"`, and cannot be selected. Must be pure.                                                                                                   |
| `locale`              | `string`                                                         | —          | BCP 47 locale for month, weekday, and full-date labels, and for the default week start. When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.                                                          |
| `maxValue`            | `CalendarDate`                                                   | —          | Latest selectable date. Later dates are natively disabled and keyboard moves stop at it.                                                                                                                                  |
| `minValue`            | `CalendarDate`                                                   | —          | Earliest selectable date. Earlier dates are natively disabled and keyboard moves stop at it.                                                                                                                              |
| `modelValue`          | `GhostCalendarValue \| null \| readonly DateValue[]`             | —          | Controlled selection: a `CalendarDate` in `single` mode, `{ start, end }` in `range` mode or an array in `multiple` mode. Omit for uncontrolled mode; `null` is a controlled empty selection that ignores `defaultValue`. |
| `selectionMode`       | `GhostCalendarSelectionMode` `'multiple' \| 'range' \| 'single'` | `"single"` | `single` selects one date; `range` selects an inclusive `{ start, end }` range over two activations; `multiple` adds and removes single dates in an array. Sets the type of the `update:modelValue` payload.              |
| `today`               | `CalendarDate`                                                   | —          | Date treated as today for `data-today`, `aria-current="date"`, and initial focus. Omitted means no today marking, which keeps SSR deterministic.                                                                          |
| `visibleMonth`        | `CalendarDate`                                                   | —          | Controlled displayed month (normalized to its first day). Omit for uncontrolled mode.                                                                                                                                     |
| `weekStartsOn`        | `number`                                                         | —          | First day of the week (`0` = Sunday … `6` = Saturday). Omit to use the locale's week start.                                                                                                                               |

| Event    | Payload        | Description                                                                                                                                                                                                |
| -------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `select` | `CalendarDate` | Fires once per accepted date activation, after `update:modelValue`, including repeat activation of the selected date and when a controlled parent ignores the proposal. Rejected activations emit nothing. |

| Slot      | Slot props                                                                                                            | Description        |
| --------- | --------------------------------------------------------------------------------------------------------------------- | ------------------ |
| `default` | `modelValue: GhostCalendarSelection<Mode>`, `selectionMode: GhostCalendarSelectionMode`, `visibleMonth: CalendarDate` | Container content. |

<!-- @generated docs-api:vue/ghost-calendar end -->

<!-- @generated docs-api:themes/ghost-calendar begin -->

<!-- Source: packages/themes/manifests/ghost-calendar.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostCalendar` API, which it forwards.

<!-- @generated docs-api:themes/ghost-calendar end -->

### GhostCalendarGrid

<!-- @generated docs-api:vue/ghost-calendar-grid begin -->

<!-- Source: packages/vue/manifests/ghost-calendar-grid.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type                       | Default | Description                                                                                                                                                                                                                                 |
| ---------- | -------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`       | `GhostCalendarGridElement` | `"div"` | Tag name or component rendered for the grid (default `div`).                                                                                                                                                                                |
| `cellText` | `GhostCalendarCellText`    | —       | Returns the text that a day shows, day number included, when the `#cell` slot adds more than the number. The day's name is then the full date, a comma and this text, so what people see is in the name (WCAG 2.5.3). Without side effects. |

| Slot      | Slot props                                                                                                                                                                                                         | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cell`    | `accessibleLabel: string`, `date: CalendarDate`, `disabled: boolean`, `focused: boolean`, `formattedDate: string`, `outsideMonth: boolean`, `selected: boolean`, `state: GhostCalendarCellState`, `today: boolean` | Replaces the content of every day cell; the cell keeps its role, state attributes, and accessible name (add the text that the content shows with `cellText`). Without it, the cell shows `date.day`. Props: `date` is the day (render `date.day` for the number); `accessibleLabel` is the full localized date that the cell's `aria-label` starts with, not the visible day; `disabled`, `selected`, `focused`, `today`, and `outsideMonth` report the cell's state, and `state` is its `data-state` value. `formattedDate` is a deprecated alias of `accessibleLabel`. |
| `default` | —                                                                                                                                                                                                                  | Custom week-row content. When omitted, the grid renders a `GhostCalendarCell` for each date (or the `cell` slot inside each one).                                                                                                                                                                                                                                                                                                                                                                                                                                        |

<!-- @generated docs-api:vue/ghost-calendar-grid end -->

### GhostCalendarCell

<!-- @generated docs-api:vue/ghost-calendar-cell begin -->

<!-- Source: packages/vue/manifests/ghost-calendar-cell.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type                       | Default    | Description                                                                                                                                                                                                                          |
| ---------- | -------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `as`       | `GhostCalendarCellElement` | `"button"` | Tag name or component rendered for the cell (default `button`).                                                                                                                                                                      |
| `cellText` | `GhostCalendarCellText`    | —          | Returns the text that the day shows, day number included, when a slot adds more than the number. The cell's name is then the full date, a comma and this text, so what people see is in the name (WCAG 2.5.3). Without side effects. |
| `date`     | `CalendarDate`             | Required   | Calendar day this cell represents.                                                                                                                                                                                                   |

| Slot      | Slot props                                                                                                                                                                                                         | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default` | `accessibleLabel: string`, `date: CalendarDate`, `disabled: boolean`, `focused: boolean`, `formattedDate: string`, `outsideMonth: boolean`, `selected: boolean`, `state: GhostCalendarCellState`, `today: boolean` | Content of this day cell; the cell keeps its role, state attributes, and accessible name (add the text that the content shows with `cellText`). Without it, the cell shows `date.day`. Props: `date` is the day (render `date.day` for the number); `accessibleLabel` is the full localized date that the cell's `aria-label` starts with, not the visible day; `disabled`, `selected`, `focused`, `today`, and `outsideMonth` report the cell's state, and `state` is its `data-state` value. `formattedDate` is a deprecated alias of `accessibleLabel`. |

<!-- @generated docs-api:vue/ghost-calendar-cell end -->

### Parts

| Part                      | Role       | Key attributes                         |
| ------------------------- | ---------- | -------------------------------------- |
| `GhostCalendar`           | —          | `v-model`, `selectionMode`, `locale`   |
| `GhostCalendarGrid`       | `grid`     | `aria-labelledby`, keyboard navigation |
| `GhostCalendarCell`       | `gridcell` | `date`, `aria-selected`, `data-state`  |
| `GhostCalendarPrevButton` | `button`   | Previous month                         |
| `GhostCalendarNextButton` | `button`   | Next month                             |

## Accessibility

Keyboard support on the grid includes arrow keys (day/week), Home/End (week
boundaries), Page Up/Down (month), and Shift+Page Up/Down (year); Enter or
Space selects the focused date. Each day is named by its full date, and by the
[text it shows](#cell-text) when you pass `cellText`. The grid is a single Tab stop: the focused
date uses roving `tabindex`. Dates run from 0001-01-01 to 9999-12-31; keys and
the month buttons stop there even without `minValue` / `maxValue`. See [the calendar specification](/specs/calendar#keyboard-interaction-on-grid-with-focus-inside).
