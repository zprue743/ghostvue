---
schemaVersion: 1.0.0
component: GhostCalendar
components:
  - GhostCalendar
  - GhostCalendarHeader
  - GhostCalendarHeading
  - GhostCalendarPrevButton
  - GhostCalendarNextButton
  - GhostCalendarMonthSelect
  - GhostCalendarYearSelect
  - GhostCalendarGrid
  - GhostCalendarCell
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: "Recorded on 2026-12-19 on behalf of zprue743 under the maintainer's standing approval for reviewed specs: the independent spec-versus-shipped review in PR #890 (https://github.com/zprue743/ghostvue/pull/890) recommended approval once its blocking defects were fixed, which PR #893 (https://github.com/zprue743/ghostvue/pull/893) did for the grid Tab stop and the PageUp/PageDown bounds. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 amendment on 2026-12-25, as written in PR #1138: https://github.com/zprue743/ghostvue/pull/1138. Design approval only. zprue743 approved the amendment for the text in the name of a day on 2026-12-28, as written in PR #1346: https://github.com/zprue743/ghostvue/pull/1346. Design approval only. On 2026-12-30 zprue743 approved the amendment for reporting `null`, as written in PR #1437: https://github.com/zprue743/ghostvue/pull/1437. Design approval only; not merge approval of any implementation. On 2026-12-31 zprue743 approved the amendment for a range as one band, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation."
manifests:
  - packages/vue/manifests/ghost-calendar.manifest.json
  - packages/vue/manifests/ghost-calendar-header.manifest.json
  - packages/vue/manifests/ghost-calendar-heading.manifest.json
  - packages/vue/manifests/ghost-calendar-prev-button.manifest.json
  - packages/vue/manifests/ghost-calendar-next-button.manifest.json
  - packages/vue/manifests/ghost-calendar-month-select.manifest.json
  - packages/vue/manifests/ghost-calendar-year-select.manifest.json
  - packages/vue/manifests/ghost-calendar-grid.manifest.json
  - packages/vue/manifests/ghost-calendar-cell.manifest.json
  - packages/themes/manifests/ghost-calendar.manifest.json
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
unresolvedQuestions:
  - question: 'The `GhostCalendarGrid` default slot is rendered once in every week row with no slot props, so it cannot render that week. Options: pass `{ week, rowIndex }`, or remove the slot and keep `#cell` as the only cell customization.'
    blocking: false
    reviewer: zprue743
  - question: 'Previous / next buttons stay enabled at `minValue` / `maxValue`, so they can show a month in which every date is disabled. Options: disable the buttons at the bounds, or keep them free and document it (current text).'
    blocking: false
    reviewer: zprue743
---

# GhostCalendar specification

**Status:** Approved on 2026-12-19 on behalf of @zprue743 under the
maintainer's standing approval for reviewed specs, after the independent review
of the reconciliation (2026-12-15) in [PR #890](https://github.com/zprue743/ghostvue/pull/890)
and the fix of its blocking defects in [PR #893](https://github.com/zprue743/ghostvue/pull/893);
recorded in [PR #914](https://github.com/zprue743/ghostvue/pull/914).

> **Amendment (approved 2026-12-25, implemented):** month and year choice,
> several single dates, and `v-model` types that follow the mode. See the
> [amendment](#calendar-0-9-0-amendment), which also says what stays a recipe and
> what waits.

> **Amendment (approved 2026-12-28 for 0.10.0, implemented):** the text that an application
> shows in a day becomes part of that day's name. See
> [Text in the name of a day](#calendar-cell-text).

> **Amendment (approved 2026-12-30 for 0.12.0, implemented):** an empty calendar reports `null` from code. See
> [An empty calendar reports `null`](#calendar-null-amendment).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** a range reads as one band, and the date picker has a drawn close mark. See
> [A range as one band](#range-band-amendment).

## Purpose and user problems

`GhostCalendar` is a month-grid date surface for choosing one date, a range or
several dates without an attached text field or popover. Applications need locale-aware week
layout, min/max and custom disabled dates, keyboard navigation that matches the
WAI-ARIA APG **Date Picker Dialog** grid, and values that serialize predictably
for forms and APIs. The compound headless API mirrors other GhostVue families so
`GhostDatePicker` can embed the same grid in an overlay (see the
[DatePicker specification](/specs/date-picker)).

## Non-goals

- Text input, popover, or dialog chrome (`GhostDatePicker` / `GhostPopover`).
- Time-of-day or time-zone conversion (use `CalendarDate` only; no `Time` picker).
- Multi-month carousels, infinite scroll, or virtualization.
- iCalendar import/export or scheduling recurrence.
- Replacing consumer-owned business rules beyond `minValue`, `maxValue`, and
  `isDateDisabled`.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostCalendar` (root state and context provider; it renders no wrapper
  element, only its slot followed by one visually hidden live-region `span`)
- `GhostCalendarHeader` (layout region for heading and navigation)
- `GhostCalendarHeading` (visible month/year label)
- `GhostCalendarPrevButton` (previous month control)
- `GhostCalendarNextButton` (next month control)
- `GhostCalendarMonthSelect` and `GhostCalendarYearSelect` (native selects that
  replace the heading, see [month and year choice](#calendar-month-year))
- `GhostCalendarGrid` (`role="grid"` month matrix with weekday headers)
- `GhostCalendarCell` (`role="gridcell"` date control)
- `useGhostCalendar` (composable returning navigation, selection, and helpers)
- Types: props, slot props, exposed refs, `GhostCalendarSelectionMode`,
  `GhostCalendarValue`, `GhostCalendarRangeValue`, `GhostCalendarCellState`,
  `UseGhostCalendarOptions`, and `UseGhostCalendarReturn`.
- `CalendarDate` and `parseDate`, re-exported from `@internationalized/date`
  so consumers build values with the same class the calendar uses.

Themed exports from `@ghostvue/themes`:

- All headless parts above plus styles via `default.css`. The themed root
  renders a `.ghost-themed-scope` container; the other themed parts add
  `data-themed` to their own element. `CalendarDate` and `parseDate` are
  re-exported here too.

### Date values and consumer conversion

- Public `modelValue` / `defaultValue` use `CalendarDate` from
  `@internationalized/date` (single mode) or
  `{ start: CalendarDate; end: CalendarDate }` (range mode, both ends inclusive
  when complete). The exported `GhostCalendarValue` type is wider (it accepts
  any `DateValue`), but only `CalendarDate` is supported: single mode does not
  mark a `CalendarDateTime` or `ZonedDateTime` value as selected. Emitted
  values are always `CalendarDate`.
- Convert to ISO calendar string: `date.toString()` → `YYYY-MM-DD`.
- Parse ISO: `parseDate(iso)`.
- Convert to `Date` at local noon to avoid DST edges:
  `new Date(date.year, date.month - 1, date.day)`.
- Convert from `Date`: `new CalendarDate(d.getFullYear(), d.getMonth() + 1,
d.getDate())`.
- The library pins `@internationalized/date` as a runtime dependency of
  `@ghostvue/vue`; consumers must not assume a different major API.

### Props and configuration

#### `GhostCalendar` (root)

| Prop                  | Type                              | Default     | Contract                                                                                                                         |
| --------------------- | --------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`          | `GhostCalendarValue \| null`      | `undefined` | Controlled selection. Omit for uncontrolled; `null` is a controlled empty selection (see below).                                 |
| `defaultValue`        | `GhostCalendarValue`              | `undefined` | Initial selection when `modelValue` is omitted.                                                                                  |
| `selectionMode`       | `'single' \| 'range'`             | `'single'`  | Single date vs inclusive range.                                                                                                  |
| `minValue`            | `CalendarDate \| undefined`       | `undefined` | Dates before this are disabled.                                                                                                  |
| `maxValue`            | `CalendarDate \| undefined`       | `undefined` | Dates after this are disabled.                                                                                                   |
| `isDateDisabled`      | `(date: CalendarDate) => boolean` | `undefined` | Additional disabled dates.                                                                                                       |
| `locale`              | `string`                          | `'en-US'`   | `Intl` locale for weekday/month labels and default week start.                                                                   |
| `weekStartsOn`        | `0 \| 1 \| ... \| 6 \| undefined` | `undefined` | Override week start (Sunday = 0). When omitted, use locale preference. Typed as `number`; a value outside 0–6 is read as Sunday. |
| `visibleMonth`        | `CalendarDate \| undefined`       | `undefined` | Controlled month anchor. Any day of the month is accepted and normalized to its first day.                                       |
| `defaultVisibleMonth` | `CalendarDate \| undefined`       | `undefined` | Initial month when `visibleMonth` is omitted. See the fallback below.                                                            |
| `today`               | `CalendarDate \| undefined`       | `undefined` | **Required for deterministic SSR/tests.** When omitted, `"today"` styling is not applied (no implicit `new Date()` during SSR).  |
| `disabled`            | `boolean`                         | `false`     | Disables grid interaction.                                                                                                       |

**Initial visible month.** `visibleMonth`, else `defaultVisibleMonth`, else
the month of the initial selection (the range start in range mode), else
January 2024. The fixed fallback keeps server and client markup identical;
`today` does not choose the month. Pass `defaultVisibleMonth` (or
`visibleMonth`) whenever there is no initial selection.

#### `GhostCalendarHeader`, `GhostCalendarHeading`, nav buttons

| Part                      | Prop | Default    | Contract                                                                                               |
| ------------------------- | ---- | ---------- | ------------------------------------------------------------------------------------------------------ |
| `GhostCalendarHeader`     | `as` | `'div'`    | `role="group"` with `aria-label="Calendar navigation"` unless the consumer passes one.                 |
| `GhostCalendarHeading`    | `as` | `'h2'`     | `id` (generated unless the consumer passes one) for `aria-labelledby` on the grid; not a live region.  |
| `GhostCalendarPrevButton` | `as` | `'button'` | Previous month; `type="button"`, `aria-label="Previous month"` unless passed, default text `Previous`. |
| `GhostCalendarNextButton` | `as` | `'button'` | Next month; `type="button"`, `aria-label="Next month"` unless passed, default text `Next`.             |

The three default names (`Calendar navigation`, `Previous month`,
`Next month`) are English and do not follow `locale`; a translated app passes
its own `aria-label`. The navigation buttons move the visible month by one
and do not move focus. They are natively disabled only while the root is
`disabled` (or when the consumer passes `disabled`); they are not limited by
`minValue` / `maxValue`. A non-button `as` gets the click handler only: no
`role`, `tabindex`, or key handling is added, so keep a native button or a
component that renders one.

#### `GhostCalendarGrid`

| Prop | Type              | Default | Contract                                                                                                                                                                                      |
| ---- | ----------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as` | element/component | `'div'` | Renders weekday header row and body rows inside the grid host (`role="grid"`). With no slot, or with the `cell` slot, the grid renders a `GhostCalendarCell` for each date in the month grid. |

Host uses `role="grid"`, `aria-labelledby` → heading id when present,
`data-part="grid"`, and `aria-disabled="true"` while the root is `disabled`.
Consumer attributes fall through to the grid host and a consumer `class` is
merged with `ghost-calendar-grid`. The grid role, part hooks, and disabled
state stay component-owned; a consumer `aria-labelledby` applies only when no
`GhostCalendarHeading` is mounted. Without a heading the consumer must name
the grid with `aria-label` or `aria-labelledby`.

The grid also has a `default` slot. As shipped it replaces the cells of every
week row, is rendered once per row, and receives no slot props, so it cannot
render the dates of that row. Use the `cell` slot to customize cells; the
`default` slot's contract is an open question (see
[Open architectural questions](#open-architectural-questions)).

#### `GhostCalendarCell`

| Prop   | Type              | Default    | Contract                           |
| ------ | ----------------- | ---------- | ---------------------------------- |
| `as`   | element/component | `'button'` | Native button when `as="button"`.  |
| `date` | `CalendarDate`    | required   | Calendar day this cell represents. |

The cell owns `role`, `tabindex`, `aria-label`, `aria-selected`,
`aria-current`, `data-state`, and its other hooks; a consumer `tabindex` is
dropped. Other attributes and listeners fall through.

### v-model contracts

- `GhostCalendar` owns selection via `useControllableState` on `modelValue`.
- `update:modelValue` emits on user-driven selection changes; controlled parents
  that ignore the event keep the prior value.
- `visibleMonth` is independently controllable via `useControllableState`; emits
  `update:visibleMonth` when navigation changes the displayed month. The
  payload is the first day of the new month. Sources are the navigation
  buttons, grid keys that cross a month, and focusing an outside-month date.
- Range selection: first activation sets `start` with `end` equal to `start`;
  second activation on a later day sets `end`; second on earlier day resets
  `start`; third activation starts a new range.
- Single selection replaces the value on each activation.
- **Controlled empty (`null`)** — added for `GhostDatePicker`.
  `modelValue: null` keeps the calendar controlled while nothing is selected;
  `undefined` still means uncontrolled. `null` passes through the
  control-ownership check unchanged, then every selection reader (slot
  `modelValue`, `useGhostCalendar().modelValue`, cell state) normalizes it to
  the existing empty output, `undefined`. `defaultValue` is ignored for the
  initial selection, visible month, and focus while `modelValue` is `null`.
  Proposals emitted while controlled-empty use the existing payload types and
  have no effect until the parent applies them. Setting `modelValue` back to
  `null` clears a pending range start, so the next activation starts a new
  range. `GhostCalendarValue`, emitted payloads, and the `defaultValue`
  contract are unchanged.

### Events, callbacks, slots, and exposed methods

- `GhostCalendar` emits `update:modelValue`, `update:visibleMonth`, and
  `select`.
- `select(date: CalendarDate)` (composable: `onSelect`) fires exactly once for
  each accepted date activation, after the `update:modelValue` proposal and
  focus update. It fires for repeated activation of the same date and when a
  controlled parent ignores the proposal. Activations rejected because the
  date is outside `minValue` / `maxValue`, unavailable via `isDateDisabled`,
  outside the visible month, or the root is `disabled` emit nothing.
  A pending range start and a completed one-day range propose the same
  `{ start, end }` shape; consumers that must tell them apart (such as
  `GhostDatePicker`, which owns its own range anchor per the
  [DatePicker specification](/specs/date-picker#additive-dependency-contracts-calendar-and-dialog))
  count `select` activations instead of reading model proposals.
- Root default slot: `{ modelValue, visibleMonth, selectionMode }`.
- `GhostCalendarHeading` default slot: `{ label, visibleMonth }` (localized
  month/year string).
- `GhostCalendarGrid` optional `cell` slot (and the `GhostCalendarCell`
  default slot) for custom cell content, typed as
  `GhostCalendarGridCellSlotProps`: `date`, `disabled`, `selected`,
  `focused`, `today`, `outsideMonth`, `state`, `accessibleLabel`, and the
  deprecated `formattedDate`. Slot content replaces only the visible
  content; the cell keeps its role, state attributes, and `aria-label`. The
  fallback content is `date.day`, so a template that wants the day number
  renders `date.day` itself.
  - `accessibleLabel` is the localized full date that the cell's accessible
    name (`aria-label`) starts with; [`cellText`](#calendar-cell-text) can add
    the text of the day after it. It is not the visible day number.
  - `formattedDate` is **deprecated**: a same-value alias of
    `accessibleLabel`. Its name read as display text, so templates rendered
    the full date in every cell. Maintainer decision: add `accessibleLabel`,
    keep passing `formattedDate` with a `@deprecated` JSDoc tag in
    `GhostCalendarGridCellSlotProps`, mark it deprecated in the manifests and
    docs, and remove it no earlier than 1.0.
  - Themed `GhostCalendarGrid` and `GhostCalendarCell` declare the same slot
    props, and `@ghostvue/themes` re-exports
    `GhostCalendarGridCellSlotProps`.
  - `selected` is `true` for a selected single date and for a range start or
    end, and `false` for the dates between them; read `state` (or the cell's
    `aria-selected`) to include `range-middle`. `disabled` is `true` whenever
    the date cannot be selected, including outside-month dates.
- Parts expose `{ element, focus, blur }`. `GhostCalendarGrid.focus()` focuses
  the roving date (the grid itself before a cell renders). The root
  exposes only `element`, which is always `null` because the root renders no
  wrapper element. The themed parts forward `{ element, focus, blur }` from
  the headless parts. The themed root does render an element, its
  `.ghost-themed-scope` container, so its `element` is that container.

## State model

- **Visible month** — `visibleMonth` normalized to the first day of that month.
- **Focused date** — internal roving focus target within the grid; initialized
  from selection or `visibleMonth` on mount.
- **Selection** — `data-state="selected" | "range-start" | "range-end" |
"range-middle" | "none"` on cells.
- **Outside month** — dates shown for layout padding use `data-outside-month`
  and are disabled for selection (still focusable unless disabled). Focusing
  one, by pointer or keyboard, changes the visible month to that date's
  month. A date is never selectable while it is outside the visible month.
  Browsers that do not focus a button on click (Safari) do not change the
  month on click.

### Loading, empty, disabled, read-only, and error states

- Root `disabled` disables all cells and navigation buttons, and the grid
  ignores its keys.
- `minValue` / `maxValue` are hard bounds: those dates cannot receive focus and
  keyboard moves stop at the bound. Month and year moves (`PageUp` /
  `PageDown`, with or without `Shift`) that would pass a bound land on it.
- Years 0001–9999 are the supported range and act as built-in bounds with or
  without `minValue` / `maxValue`: keys stop at 0001-01-01 and 9999-12-31, and
  the navigation buttons do nothing past January 0001 and December 9999. The
  padding date before 0001-01-01 is rendered but natively disabled. No date
  exists after 9999-12-31, so the last week of December 9999 can have fewer
  than seven cells.
- `isDateDisabled` marks **unavailable** dates: they remain focusable, expose
  `aria-disabled`, and cannot be selected (React Aria / APG unavailable dates).
- Outside-month padding days are not selectable (`aria-disabled`) but remain
  focusable for grid continuity unless out of min/max bounds.

## Consumer data

- `CalendarDate` objects are treated as immutable values (`@internationalized/date`).
- `isDateDisabled` must be pure; the component does not cache across months beyond
  the rendered grid.

## Accessibility contract

Follows [WAI-ARIA APG Date Picker Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/) grid behavior.

### Semantics and relationships

- Grid: `role="grid"`, labeled by heading when mounted.
- Weekday row: `role="row"` with `role="columnheader"` cells.
- Date row: `role="row"`; each date is a focusable control (default `button`)
  that itself carries `role="gridcell"`, with `aria-label` = full spoken date.
  `aria-selected` is always present: `"true"` for the selected date and for
  every date of a selected range (start, middle, and end), `"false"`
  otherwise. `aria-disabled="true"` marks unavailable and outside-month dates;
  native `disabled` is used only for min/max and root-disabled dates. The
  `today` date also carries `aria-current="date"`.
- Visually hidden live region (`aria-live="polite"`, class
  `ghost-calendar-live`) rendered by the root announces month changes when
  `visibleMonth` updates from grid keys or the navigation buttons. It stays
  silent when a date in another month is focused directly and when a
  controlled parent changes `visibleMonth`.
- One announcement per month change: the root region is the only announcer.
  `GhostCalendarHeading` is not a live region, so it does not repeat the label
  or announce the changes the root region deliberately skips.
- Stable `data-part`, `data-ghost-calendar`, `.ghost-calendar-*` classes.

### Keyboard interaction (on grid with focus inside)

| Key                   | Behavior                                                 |
| --------------------- | -------------------------------------------------------- |
| `Tab` / `Shift+Tab`   | Enter / leave the grid on its single roving tab stop.    |
| `ArrowRight` / `Left` | Next / previous day (RTL swaps horizontal).              |
| `ArrowDown` / `Up`    | Next / previous week.                                    |
| `Home` / `End`        | Start / end of week (respect `weekStartsOn`).            |
| `PageDown` / `PageUp` | Next / previous month (moves focus).                     |
| `Shift+PageDown/Up`   | Next / previous year.                                    |
| `Enter` / `Space`     | Select focused date unless unavailable or out of bounds. |

Grid keys are ignored while the root is `disabled`. RTL follows the
shared [text direction rule](../architecture/focus.md#text-direction): the grid's
computed CSS `direction`, read on each key press. `GhostCalendar` has no `dir`
prop, so set `dir` on the grid or a wrapper.

Keyboard moves land on every in-bounds calendar day, including unavailable dates.
Only `minValue` / `maxValue` and the supported years 0001–9999 stop them, for
every key in the table. Month changes
announce the new month label; month-sized moves clamp to the length of the
target month (e.g. Jan 31 + 1 month → last day of February). After a move
that changes the month, focus lands on the new date as soon as the new grid
has rendered, so the next key of a fast repeat still reaches the grid.

### Focus behavior

- Roving `tabindex`: focused date `0`, every other cell `-1`; with the root
  `disabled`, no cell is a tab stop. The grid is one Tab stop: Tab and
  Shift+Tab leave it in one step, and returning focuses the date the keys last
  moved to.
- Tab into grid focuses the selected date when present, else `today` when
  provided, else the first day of `visibleMonth`.
- The grid has exactly one tab stop while the root is enabled and the
  visible month contains at least one date inside `minValue` / `maxValue`.
  When the roving date is not in the rendered month (after the navigation
  buttons or a controlled `visibleMonth` change, or when the initial month
  does not contain the selection or `today`), the tab stop is a focusable
  date in the visible month. When every date of the visible month is outside
  the bounds (navigation is not constrained, so a consumer can show such a
  month), every date is disabled, the grid has no tab stop, and `Tab` moves
  past it to the next control.
- That fallback tab stop is the same day number as the roving date, clamped to
  the month length; when it is outside `minValue` / `maxValue`, it is the
  in-bounds date of the visible month nearest to it. An adjacent-month padding
  date is not used, because focusing it would change the month. The roving date
  itself is remembered, so returning to its month restores it as the tab stop.
  Keys move from the date that has the tab stop.
- Prev/next buttons are in normal tab order before/after the grid per composition.

With the root `disabled`, no cell is a tab stop: the default `<button>` cells
are natively disabled, and a cell rendered with a non-button `as` gets
`tabindex="-1"`, carries `aria-disabled="true"`, and ignores activation.

### Assistive technology expectations

- Heading reflects visible month; the month change is announced once, by the
  root live region.
- A selected single date and every date of a selected range (start, middle,
  and end) carry `aria-selected="true"`.

## Rendering and customization

- Classes: `ghost-calendar-header`, `ghost-calendar-heading`,
  `ghost-calendar-prev`, `ghost-calendar-next`, `ghost-calendar-grid`,
  `ghost-calendar-weekdays` (weekday row), `ghost-calendar-weekday`,
  `ghost-calendar-week` (date row), `ghost-calendar-cell`, and
  `ghost-calendar-live` (live region). There is no `ghost-calendar` root
  class because the headless root renders no wrapper element.
- `data-part`: `header`, `heading`, `prev`, `next`, `grid`, `cell`. Every part
  also carries `data-ghost-calendar`.
- `data-state`, `data-outside-month`, `data-today`, and
  `data-ghost-calendar-date="YYYY-MM-DD"` on cells.
- Consumer `class` on parts is merged with the part class, never replaced.
- Themed CSS uses existing `--ghost-*` tokens only. The themed root renders a
  `.ghost-themed-scope` container so every part (weekday header, week rows,
  cells) matches the recipe; week rows and the weekday header share one
  7-column template. Themed previous/next buttons default to a decorative CSS
  chevron and keep their `aria-label` as the accessible name.

## Environment behavior

### SSR and hydration

- Pass explicit `today` for stable today highlighting in SSR and tests.
- No `document`/`window` during setup; grid keyboard listeners attach in
  `onMounted`.
- Date labels name the calendar day itself, independent of the client time
  zone. Years below 100 include the era ("January 1 AD"), so the year is not
  read as a day of the month.
- Date labels use the Gregorian month and day the grid shows, also in a locale
  whose calendar has other months (`fa-IR`, `-u-ca-hebrew`); a locale that only
  counts years differently (`th-TH`) keeps its own year.
- `Intl` and `@internationalized/date` are pure; locale and pinned dates are
  deterministic. With no `visibleMonth`, `defaultVisibleMonth`, or initial
  selection, the calendar shows January 2024 on both server and client (see
  the initial visible month rule).
- RTL is resolved in the browser on each key press, not during setup.

### Mobile and touch

- Pointer activation on cells selects dates; buttons activate month navigation.

## Performance

- One month matrix (~42 cells) per grid; no virtualization.
- Global listeners only on the grid element while mounted.

## Composition

- Reuses `useControllableState`, `useGhostId`, patterns from `GhostTabs` /
  `GhostSelect` for context injection and attr merging.
- `@internationalized/date` for calendar arithmetic; `Intl.DateTimeFormat` for
  labels.

## Test plan

- Unit: selection single/range, min/max bounds vs `isDateDisabled` unavailable
  focus, controlled ignore, `select` ordering/repeat/disabled suppression,
  controlled-empty `null` (ignored proposals, clearing a pending range),
  month navigation, keyboard moves, roving tabindex,
  disabled root, locale week
  start, SSR no document listeners.
- Integration: `expectSsrHydration` compound tree.
- Integration: themed wrappers (`tests/integration/ghost-calendar-themed.test.ts`):
  grid ref, exposed members of the other parts and of the root,
  controlled-empty `null`, `select`, scope container, default chevrons.
- E2e: basic example keyboard + pointer + Axe. Real-focus grid navigation and
  RTL arrow mirroring are tagged `@cross-browser` and also run in Firefox and
  WebKit. `ghost-calendar-keyboard.spec.ts` covers the single Tab stop. The
  manifest maps every declared key to these tests.
- Unit: consumer attributes and classes reach the grid host without replacing
  its role or heading label.
- Visual baselines via `pnpm test:visual:docker` for registered examples.
- Type: `#cell` slot props (`accessibleLabel`, and the deprecated
  `formattedDate` alias) are checked through `pnpm typecheck` and the typed
  examples. There is no dedicated consumer type fixture for the calendar yet.
- E2e (`ghost-calendar-keyboard.spec.ts`, `@cross-browser`): `Tab` into the
  grid after the navigation buttons, after a controlled `visibleMonth` change,
  and with `today` outside the initial month; `PageDown` / `PageUp` (and with
  `Shift`) at `minValue` / `maxValue`; and a month with no in-bounds date.
- Unit: the fallback tab stop, and a single month announcement with a heading
  mounted.
- Unit (`calendar-date-limits.test.ts`): complete, weekday-aligned grids,
  labels, keys, and navigation buttons at 0001-01-01 and 9999-12-31, and a
  `GhostDatePicker` that opens and selects there. E2e: the same limits with
  real focus.
- Unit: `#cell` content keeps the cell `aria-label`; `accessibleLabel` equals
  it and `formattedDate` stays the same value.

## Documentation plan

- `docs/components/calendar.md` API and a11y section.
- Examples: `calendar/basic`, `calendar/range`, `calendar/controlled`,
  `calendar/locale`, `calendar/office-locale`, `calendar/unselected`,
  `calendar/availability`, `calendar/themed`, and `calendar/deadlines`
  (themed `#cell` template that keeps the day number and adds a marker).

## Compatibility and release impact

- New `@ghostvue/vue` and `@ghostvue/themes` surface; Changeset **minor** for
  new `GhostCalendar` family and new runtime dependency
  `@internationalized/date@3.12.4`.
- `accessibleLabel` cell slot prop: additive. `formattedDate` keeps its value
  and type while deprecated, so existing `#cell` templates are unaffected;
  Changeset **minor** for `@ghostvue/vue` and `@ghostvue/themes` (typed themed
  slots and the re-exported slot props type).

## Open architectural questions

The `@internationalized/date` dependency choice is settled.

Recorded in the frontmatter as non-blocking:

- **`GhostCalendarGrid` default slot.** Rendered once per week row with no
  slot props. Passing `{ week, rowIndex }` makes it usable for custom rows;
  removing it leaves `#cell` as the single supported customization. Until
  decided, treat the slot as unsupported.
- **Navigation buttons at the bounds.** They stay enabled at `minValue` /
  `maxValue`, so a reader can page into months where every date is disabled.
  Disabling them at the bounds prevents that; leaving them free is the
  shipped behavior.

## Month and year choice, multiple dates and typed models amendment {#calendar-0-9-0-amendment}

> [!IMPORTANT] **Approved by @zprue743 on 2026-12-25 for `0.9.0`**, as written in
> [PR #1138](https://github.com/zprue743/ghostvue/pull/1138).
> **Implemented** in full. Where a part that ships differs from the text above
> this section, this section replaces it.

### What changes

| Need                                  | Answer                                                     | Cost               |
| ------------------------------------- | ---------------------------------------------------------- | ------------------ |
| Emitted ranges hold only date values  | [Fix](#calendar-range-values)                              | A conversion       |
| A grid without a heading has a name   | [Fix](#calendar-grid-name)                                 | One attribute      |
| `v-model` types that follow the mode  | [Fix](#calendar-model-types), types only                   | None at runtime    |
| Jump to a month or a year             | [Addition](#calendar-month-year): two opt-in parts         | Only when imported |
| Choose several single dates           | [Addition](#calendar-multiple): `selectionMode="multiple"` | Logic in the root  |
| Show two months                       | [Recipe](#calendar-two-months), with today's API           | Documentation      |
| Week numbers, a built-in month layout | [Not now](#calendar-not-now)                               | None               |

### Emitted ranges hold `CalendarDate` {#calendar-range-values}

The contract says that emitted values are always `CalendarDate`. A range
calendar breaks this today: with a one-day `CalendarDateTime` range as its
value, choosing a later day emits a `CalendarDateTime` start with a
`CalendarDate` end. Both ends become `CalendarDate`. Supplied values are not
changed.

### Name of a grid without a heading {#calendar-grid-name}

Without a `GhostCalendarHeading`, and without `aria-label` or `aria-labelledby`
from the consumer, the grid has no name today. It then takes the text that the
heading would show, such as "March 2026", as its `aria-label`. A mounted heading
and the consumer's own name keep their precedence. The
[parts below](#calendar-month-year) replace the heading, so they need this.

### Model types {#calendar-model-types}

`update:modelValue` is typed as every shape a calendar can hold, and
`undefined`, although a calendar never emits an empty value: only its slot and
composable report one. As for
[`GhostSlider`](/specs/slider#narrowed-model-typing-amendment), the emitted type
follows `selectionMode`:

| `selectionMode`               | Emitted type                                 |
| ----------------------------- | -------------------------------------------- |
| omitted or `'single'`         | `CalendarDate`                               |
| `'range'`                     | `{ start: CalendarDate; end: CalendarDate }` |
| `'multiple'` (new, see below) | `CalendarDate[]`                             |
| only known at runtime         | The union of the possible types              |

The type is exported as `GhostCalendarModelValue<Mode>`. Props keep accepting
the wide types, so an existing wide ref still compiles. An empty ref is
`shallowRef<CalendarDate | null>(null)`: `null` is the controlled empty value,
and `ref` would unwrap the class and lose its type.

`selectionMode` stays the only name for the mode. `multiple` and `type` are not
added as aliases, by the
[shared conventions](../standards/public-api.md#convention-selection).

### Month and year choice {#calendar-month-year}

A birthday thirty years back takes thirty presses of `Shift+PageUp` today, and
360 of the previous button. Two new parts go in the header, in place of the
heading:

```vue
<GhostCalendarHeader>
  <GhostCalendarPrevButton />
  <GhostCalendarMonthSelect />
  <GhostCalendarYearSelect />
  <GhostCalendarNextButton />
</GhostCalendarHeader>
```

Each is a native `<select>`. That gives typing to jump, the phone's own picker
and no second popup inside a date picker dialog. The application orders them for
its locale. They work the same inside
[`GhostDatePickerCalendar`](/specs/date-picker#ghostdatepickercalendar).

- **`GhostCalendarMonthSelect`** lists the twelve months of the visible year. A
  month without a date inside `minValue` and `maxValue` is disabled.
- **`GhostCalendarYearSelect`** lists the years from `minValue` to `maxValue`.
  On a side without a bound it goes 100 years from `today`, or without `today`
  from the first visible month, after moving that date inside the bounds. So an
  archive that ends in 1918 lists 1818 to 1918. The visible year is always
  listed, also when the buttons have moved past the end of the list, and no year
  is outside 0001 to 9999.
- **Props:** none of their own. Native attributes and listeners fall through,
  except `value` and `multiple`. The default names are "Month" and "Year",
  replaced with `aria-label` as on the navigation buttons. They expose
  `element`, `focus()` and `blur()`, and carry `data-part` `month-select` and
  `year-select`.
- **Text** follows the heading: the locale's month names and its own count of
  years.
- **Choosing** emits `update:visibleMonth` once and selects no date. If the
  visible month has no date inside `minValue` and `maxValue` in the chosen year,
  the nearest month that has one is shown. `isDateDisabled` plays no part in
  this. The value of a select always shows the visible month, also when a
  controlled parent refuses the change.
- **Focus** stays on the select. The grid's Tab stop follows the
  [existing rule](#focus-behavior): the same day number, limited to the length
  of the month and to the bounds. From February 29, 2028, the year 2027 gives
  February 28, and going back to 2028 gives February 29 again.
- **Announcement:** the select reads its own new value. The live region speaks
  only when a year also changed the month.
- They are disabled with the root.

### Several dates {#calendar-multiple}

`selectionMode="multiple"` is for days that form no interval: days off, delivery
days, workshop dates.

- `modelValue` and `defaultValue` also accept `readonly DateValue[]`. As in the
  other modes, only `CalendarDate` is supported. `undefined` is uncontrolled,
  and `null` and `[]` are both empty. A single date or a range is read as empty
  in this mode, and an array is read as empty in the others.
- Activating a date adds it, and activating a chosen date removes it. The
  calendar emits a new array in date order without duplicates. The supplied
  array is never changed.
- Dates stay chosen while other months are shown. A supplied date that is
  unavailable or out of bounds is shown as chosen, cannot be toggled, and stays
  in the array when others change. The application removes it if it should go.
- Chosen cells have `data-state="selected"` and `aria-selected="true"`, and the
  grid has `aria-multiselectable="true"`. Keys do not change, and there is no
  selection with `Shift`.
- The first Tab stop and the initial month come from the earliest chosen date
  inside `minValue` and `maxValue`. Without one, the rules for no selection
  apply.
- `select(date)` fires for each accepted activation, whether it adds or removes.
- The composable and slot types include the array only in this mode, so code for
  the other modes sees the types it has today.
- `GhostDatePicker` does not get this mode. Its text field holds one date or
  two.

There is no limit prop. An application that allows five dates ignores the update
that adds a sixth and says why.

### Two months side by side {#calendar-two-months}

Two calendars can share one range and one month today. This was checked in
Chromium while drafting: a range can start in one and end in the other, and
arrow keys cross from March 31 to April 1 with focus.

```vue
<GhostCalendar
  v-model="stay"
  v-model:visible-month="month"
  selection-mode="range"
/>
<GhostCalendar
  v-model="stay"
  :visible-month="month.add({ months: 1 })"
  selection-mode="range"
  @update:visible-month="month = $event.subtract({ months: 1 })"
/>
```

This becomes the example `calendar/two-months`, with the previous button in the
first header, the next button in the second, each grid named by its own heading,
and the padding days hidden so that no date is shown twice. Each grid keeps its
own Tab stop. Below the width of two grids the second one is not rendered, and
the first header then has the next button too.

### Not now {#calendar-not-now}

- **A prop for several months.** The recipe covers a standalone calendar. Inside
  the date picker it would double the dialog, and seven 44 px columns already
  fill a 320 px phone.
- **Week numbers.** An eighth column does not fit that phone either, countries
  count weeks differently, and a row header is read out for every week. The
  extra column waits for an application that needs it.
- **Grids of months and years** to click through. They need their own keyboard
  rules and do not beat a native select.
- **A maximum number of dates.** See above.

### Evidence {#calendar-0-9-0-evidence}

| Invariant                                                                          | Violating example                                                         | Evidence                                                                                        |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Every emitted date is a `CalendarDate`                                             | A range starts with a `CalendarDateTime`                                  | Vue, single, range and multiple                                                                 |
| The emitted type matches the mode                                                  | `shallowRef<CalendarDate \| null>` compiles with `selection-mode="range"` | Strict-template fixture for both packages, with an expected error per row                       |
| A grid always has a name                                                           | Selects replace the heading and the grid is read as "grid"                | Vue and axe, also in server markup                                                              |
| A jump lands on a month with a day inside the bounds and leaves one valid Tab stop | A year with only January to March open shows December with no stop        | Browser: leap day, `minValue` and `maxValue` inside a year                                      |
| The selects show the visible month                                                 | A refused change leaves "2031" in the select over a 2026 grid             | Vue, controlled parent; browser, after the buttons and `PageDown`                               |
| Choosing a month or year moves no focus and selects nothing                        | Focus jumps into the grid and the next letter does nothing                | Browser, three engines, standalone and in the date picker dialog                                |
| A calendar with chosen dates in the past opens on a usable month                   | Dates before `minValue` open January, where `Tab` skips the grid          | Browser: past and future dates, and only past dates                                             |
| Dates in several months stay chosen                                                | Paging to the next month and choosing a day clears the first              | Browser                                                                                         |
| An unavailable date is never added                                                 | `Space` on a disabled day puts it in the array                            | Vue and browser                                                                                 |
| The array is new, sorted and without duplicates                                    | The supplied array grows, or a date appears twice                         | Vue                                                                                             |
| Single and range calendars behave as before                                        | A single value becomes an array of one                                    | Existing tests, unchanged                                                                       |
| Two calendars show one range                                                       | The second calendar starts a new range                                    | Browser, on the example: pointer and keys, both directions, RTL, and paging both ways at 320 px |

Manual, before `stable`: the selects and multiple dates with NVDA in Firefox and
VoiceOver in Safari and on iOS.

### Compatibility and release

- Minor for both packages. The two parts, the mode and the type are additive.
  The parts cost nothing until they are imported, but they count toward the
  `@ghostvue/vue` total, which is close to its budget.
- A grid that had no name gets one.
- `GhostCalendarSelectionMode` gains `'multiple'`. An application that lists
  every mode in a `Record` or an exhaustive `switch` adds it.
- `InstanceType<typeof GhostCalendar>` stops resolving for the headless export,
  as it did for `GhostSlider`. `GhostCalendarExposed` replaces it. The Changeset
  says so.
- The two selects take their names from `aria-label`, like the family's buttons.
  This is an exception to the
  [messages convention](../standards/public-api.md#convention-messages), which
  asks for one `messages` prop: the calendar has none yet, and two of its parts
  alone would work differently from the rest. Review when it gets one.

### Approved choices

1. Native selects for month and year.
2. Two months and week numbers stay out of the component.
3. Multiple dates exist in the calendar only.
4. The selects are named with `aria-label`, as an exception to the messages
   convention.

## Text in the name of a day (approved) {#calendar-cell-text}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-28 for `0.10.0`**, as written in
> [PR #1346](https://github.com/zprue743/ghostvue/pull/1346). Design approval only. Implemented in
> [PR #1350](https://github.com/zprue743/ghostvue/pull/1350). The manual checks at the end of the
> [evidence](#calendar-cell-text-evidence) are not done yet.

### User problem

A month of bookings shows the first titles in each day: "15, Yoga, Seniors lunch,
2 more". Someone who controls the page by voice says "click Yoga", and nothing
happens, because the day is named "Wednesday, December 15, 2027". Someone who listens
to the page doesn't hear that the day has bookings at all until they choose it.

The day's name is an `aria-label` that the cell sets itself, so an application can't
fix either. Text that people see and the name doesn't have also fails
[WCAG 2.5.3, Label in Name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html)
(level A), and axe reports each such day (`label-content-name-mismatch`).
`aria-hidden` on the text doesn't change that, because the rule is about what people
see. A day with only a dot, as in the deadlines example, has no such text and is fine.

### API {#calendar-cell-text-api}

One optional prop with the same name on `GhostCalendarGrid` and, for manual
composition, on `GhostCalendarCell`. The grid passes it to its cells. The themed parts
take it too.

```ts
/** The text that a day shows, for its name. Empty or missing adds nothing. */
export type GhostCalendarCellText = (
  cell: GhostCalendarGridCellSlotProps,
) => string | undefined

interface GhostCalendarGridProps {
  // … existing props …
  /** @default undefined */
  cellText?: GhostCalendarCellText
}
```

```vue
<GhostCalendarGrid :cell-text="({ date }) => partsOf(date).join(' ')">
  <template #cell="{ date }">
    <span aria-hidden="true">
      <span>{{ date.day }}</span>
      <template v-for="part in partsOf(date).slice(1)">
        {{ ' ' }}<span class="title">{{ part }}</span>
      </template>
    </span>
  </template>
</GhostCalendarGrid>
```

- **The name** is the full date, a comma and the text: "Wednesday, December 15, 2027, 15
  Yoga Seniors lunch 2 more". The component writes the date, so an application can't leave it
  out, and no development warning is needed.
- **The function gets** the same object as the `cell` slot, so both can use one helper.
  It has no side effects and is called again when something it reads changes.
- **`undefined` or `''`** keeps today's name. So does leaving the prop out, and then nothing
  in the markup changes.
- **`accessibleLabel`** in the slot props stays the full date alone. Its description
  changes from "the name of the cell" to "the date that the cell's name starts with".

### The rule for the application {#calendar-cell-text-rule}

The text has everything that people can read in the day, in the same order and in one
piece, with the day number too if it is shown. Extra words go before or after it, not in
between: a day that shows "15" and "4" can have the text "15 4 bookings". The guide says so
next to the example.

The component can't check this cheaply. axe does, and the guide shows the rule's name so that
people recognize the report. In a narrow layout that hides the titles, the name may keep them.

### What a screen reader user hears {#calendar-cell-text-speech}

|                 | Today                          | With the text                                                |
| --------------- | ------------------------------ | ------------------------------------------------------------ |
| A day with four | "Wednesday, December 15, 2027" | "Wednesday, December 15, 2027, 15 Yoga Seniors lunch 2 more" |
| A day without   | "Thursday, December 16, 2027"  | The same as today                                            |

- **The date comes first,** so someone who looks for a date hears what they hear today and can
  press the next key. WCAG advises, but doesn't require, that a name starts with the visible
  text. A calendar is read by date, so the date wins here.
- **Two titles and a count is the limit that the guide recommends.** The name is read on every
  arrow key, a month has up to 42 days, and a day's height has room for about that much.
  Everything else belongs in the list of the chosen day.
- The chosen day's count stays in a status text, as in the deadlines example.
- What the day shows stays `aria-hidden`, so it isn't read twice.

### Modes, date pickers and locales

- Single, range and multiple calendars use the same cells. `aria-selected` and
  `aria-current` say the state, as before.
- `GhostDatePickerContent` gets no prop. An application that puts its own
  `GhostCalendarGrid` in it can use the prop there. The default calendar of the date
  picker shows only numbers.
- The date part follows the calendar's `locale`. The text is the application's, in its own
  language. The comma between them is the same in every locale: it is a pause, not a word.

### Left out

- **A function for the whole name.** It could put the text first, but an application can then
  lose the date or its language, and the component would need a warning for that.
- **Reading the name from the cell's content.** It needs no prop, but it changes the names of
  calendars that exist, needs one more element in each cell, and does nothing for content that is
  `aria-hidden`, which is what the guide asks for today.
- **Marks instead of titles.** No new API is needed, and the deadlines example stays the
  way to do it. A month of titles is a different request.
- **Buttons or links in a day.** The day is a button itself.

### Evidence {#calendar-cell-text-evidence}

| Invariant                                           | A violation                              | Evidence                                                        |
| --------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------- |
| Without the prop, the markup is the same            | A trailing comma in every name           | Unit: the existing tests, and server markup                     |
| The date is always in the name                      | "15 Yoga" alone                          | Unit: text, `''`, `undefined`, and a locale other than `en-US`  |
| The name follows the data                           | A moved booking is still in the old name | Unit: the function's data changes                               |
| Both ways to build a grid work, headless and themed | The prop ends up as an attribute         | Unit, and a strict-template fixture for both packages           |
| Visible text is in the name                         | axe reports the crowded day              | Browser: axe on the month example, wide and narrow, light, dark |
| Keys and choosing work as before                    | A cell gets a new Tab stop               | Browser: existing calendar tests, unchanged                     |

Manual, before `stable`: "click Yoga" with a voice control program, and the arrow keys over a
busy week with NVDA and VoiceOver.

**Tried so far,** in throwaway code: the month example of the
[scheduler](/specs/scheduler#scheduler-additions-0-10-examples) with this prop. Without it, axe
reports all nine days with bookings. With it, axe reports none at 900 and 320 pixels, in light and
dark mode.

### Compatibility and size

- Minor for `@ghostvue/vue` and `@ghostvue/themes`: one optional prop and one exported type.
- Measured in the same code, compressed: `GhostCalendarCell` from 1.75 to 1.82 kB,
  `GhostCalendarGrid` from 2.71 to 2.80 kB, and the calendar in the date picker from 10.24 to
  10.33 kB. Only the budget of `GhostCalendarCell` rises, from 1.8 to 1.9 kB.

### Approved decision

**Give a day's visible text to its name, with the date first.** Without it, the month example
of the scheduler can show marks but no titles, or is left out of 0.10.0.

## An empty calendar reports `null` (approved) {#calendar-null-amendment}

> [!IMPORTANT]
> **Approved 2026-12-30 for 0.12.0** by @zprue743 in
> [PR #1437](https://github.com/zprue743/ghostvue/pull/1437).
> Implemented. It changes a type, so it is a breaking change for some strict
> apps.

**User task.** An app has a "Clear" button beside a calendar that it built with `useGhostCalendar`.

**Problem.** The app keeps the date in a `ref` and holds the calendar empty with `null`. When it clears the
selection with `calendar.modelValue.value = undefined`, `onValueChange` gets `undefined`. The app
stores that, and `undefined` means [uncontrolled](#v-model-contracts). The calendar then stops following the
app, and development reports [GHOST001](../warnings.md#ghost001). `GhostDatePicker` reports `null`, as the
[conventions](../standards/public-api.md) ask.

### Contract {#calendar-null-contract}

- **`onValueChange` of `useGhostCalendar` gets `null`** when the selection becomes empty in `single` or `range` mode. In
  `multiple` mode it still gets `[]`.
- **`modelValue` of `useGhostCalendar` can be set to `null`** to clear it. `undefined` still does the same.
- **Reading does not change.** `calendar.modelValue.value`, the slot prop `modelValue` and the cells' state are
  `undefined` for an empty calendar, as before.
- **`GhostCalendar` does not change.** People cannot clear a date in it, so `update:modelValue` never reports an empty value, and its
  type stays the same. The date picker and the date-time picker do not change either.
- Clearing an empty calendar reports nothing, as before.

### Evidence {#calendar-null-evidence}

| Must hold                                                                     | Would break it                                | Evidence                                      |
| ----------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------- |
| A controlled calendar that is cleared from code stays controlled and is empty | GHOST001, and the next choice ignores the app | Vue test with a `ref` that stores each report |
| `single` and `range` report `null` once, and `multiple` reports `[]`          | Two reports, or `null` in place of a list     | Unit                                          |
| Setting `undefined` and `null` both clear                                     | One of them throws or is ignored              | Unit                                          |
| `update:modelValue` of `GhostCalendar` keeps its type                         | Strict templates of every app get an error    | Strict-template fixture, both packages        |
| Date picker and date-time picker report as before                             | A cleared field reports twice                 | Existing tests, unchanged                     |

### Compatibility {#calendar-null-compatibility}

Minor for `@ghostvue/vue`, marked as breaking in the Changeset and on the upgrade page. An `onValueChange` whose parameter is typed
without `null` gets a type error in a strict app, and code that compares the value with `undefined` has to compare
with `null`. Only apps that call `useGhostCalendar` themselves are affected.

### Decision for review {#calendar-null-decision}

**Only the report changes.** Alternative: also read `null` from `modelValue` and the slot. It is more uniform, but it breaks
every app that draws its own calendar from the slot, for no gain in behavior.

## A range as one band (approved) {#range-band-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1457](https://github.com/zprue743/ghostvue/pull/1457). Implemented in
> [PR #PRNUM](https://github.com/zprue743/ghostvue/pull/PRNUM). Where the text above differs, this section replaces it.

The days of a range are single squares with gaps between them. This changes the themed recipe only.

- The days between start and end are joined into one band per week. Start and end keep their
  strong fill and round only their outer corners. The band stops at the edges of a week row, and at the first and last
  day of the month. In RTL it is mirrored.
- The highlighted, disabled, unavailable and focused looks still show on top of the band. In forced
  colors the band has an outline.
- The size of a day and the target size stay.
- The close button of the [date picker](/specs/date-picker) shows a cross painted in CSS, as on
  `GhostTag`, instead of the character `×`, under rules 2 and 3 of [ADR 0013](../adr/0013-icon-strategy.md).
  Its name stays.

| Must hold                                                                   | Would break it                            | Evidence                                       |
| --------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------- |
| No gap between neighboring days of a range over three weeks, in LTR and RTL | A 2px line of background between two days | Browser test of the painted boxes, screenshots |
| Today, a disabled day and a focused day can be told apart inside the band   | The band covers the mark of today         | Screenshots in light, dark and forced colors   |
| A single date looks as it does today                                        | A square corner on a single date          | Existing screenshots, unchanged                |

**Compatibility.** Minor for `@ghostvue/themes`. No markup changes.
