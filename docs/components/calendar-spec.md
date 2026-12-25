---
schemaVersion: 1.0.0
component: GhostCalendar
components:
  - GhostCalendar
  - GhostCalendarHeader
  - GhostCalendarHeading
  - GhostCalendarPrevButton
  - GhostCalendarNextButton
  - GhostCalendarGrid
  - GhostCalendarCell
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: "Recorded on 2026-12-19 on behalf of zprue743 under the maintainer's standing approval for reviewed specs: the independent spec-versus-shipped review in PR #890 (https://github.com/zprue743/ghostvue/pull/890) recommended approval once its blocking defects were fixed, which PR #893 (https://github.com/zprue743/ghostvue/pull/893) did for the grid Tab stop and the PageUp/PageDown bounds. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation."
manifests:
  - packages/vue/manifests/ghost-calendar.manifest.json
  - packages/vue/manifests/ghost-calendar-header.manifest.json
  - packages/vue/manifests/ghost-calendar-heading.manifest.json
  - packages/vue/manifests/ghost-calendar-prev-button.manifest.json
  - packages/vue/manifests/ghost-calendar-next-button.manifest.json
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

## Purpose and user problems

`GhostCalendar` is a month-grid date surface for choosing one date or a range
without an attached text field or popover. Applications need locale-aware week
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
  - `accessibleLabel` is the localized full date the cell already uses as its
    accessible name (`aria-label`). It is not the visible day number.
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
