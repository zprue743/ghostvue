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
specStatus: proposed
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
unresolvedQuestions: []
---

# GhostCalendar specification

**Status:** Proposed. Reconciled with the shipped behavior on 2026-12-15;
approval is requested together with the rest of the disclosure and navigation
family.

## Purpose and user problems

`GhostCalendar` is a month-grid date surface for choosing one date or a range
without an attached text field or popover. Applications need locale-aware week
layout, min/max and custom disabled dates, keyboard navigation that matches the
WAI-ARIA APG **Date Picker Dialog** grid, and values that serialize predictably
for forms and APIs. The compound headless API mirrors other GhostVue families so
a future `GhostDatePicker` (GHO-103) can embed the same grid in an overlay.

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

- `GhostCalendar` (root state and context provider; renderless)
- `GhostCalendarHeader` (layout region for heading and navigation)
- `GhostCalendarHeading` (visible month/year label)
- `GhostCalendarPrevButton` (previous month control)
- `GhostCalendarNextButton` (next month control)
- `GhostCalendarGrid` (`role="grid"` month matrix with weekday headers)
- `GhostCalendarCell` (`role="gridcell"` date control)
- `useGhostCalendar` (composable returning navigation, selection, and helpers)
- Types: props, slot props, exposed refs, `GhostCalendarSelectionMode`,
  `GhostCalendarValue`, `UseGhostCalendarOptions`, `UseGhostCalendarReturn`, and
  re-exported `CalendarDate` usage notes (values are
  `@internationalized/date` `CalendarDate` instances).

Themed exports from `@ghostvue/themes`:

- All headless parts above (wrappers with `data-themed`) plus styles via
  `default.css`.

### Date values and consumer conversion

- Public `modelValue` / `defaultValue` use `CalendarDate` from
  `@internationalized/date` (single mode) or
  `{ start: CalendarDate; end: CalendarDate }` (range mode, both ends inclusive
  when complete).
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

| Prop                  | Type                              | Default     | Contract                                                                                                                        |
| --------------------- | --------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`          | `GhostCalendarValue \| null`      | `undefined` | Controlled selection. Omit for uncontrolled; `null` is a controlled empty selection (see below).                                |
| `defaultValue`        | `GhostCalendarValue`              | `undefined` | Initial selection when `modelValue` is omitted.                                                                                 |
| `selectionMode`       | `'single' \| 'range'`             | `'single'`  | Single date vs inclusive range.                                                                                                 |
| `minValue`            | `CalendarDate \| undefined`       | `undefined` | Dates before this are disabled.                                                                                                 |
| `maxValue`            | `CalendarDate \| undefined`       | `undefined` | Dates after this are disabled.                                                                                                  |
| `isDateDisabled`      | `(date: CalendarDate) => boolean` | `undefined` | Additional disabled dates.                                                                                                      |
| `locale`              | `string`                          | `'en-US'`   | `Intl` locale for weekday/month labels and default week start.                                                                  |
| `weekStartsOn`        | `0 \| 1 \| ... \| 6 \| undefined` | `undefined` | Override week start (Sunday = 0). When omitted, use locale preference.                                                          |
| `visibleMonth`        | `CalendarDate \| undefined`       | `undefined` | Controlled month anchor (first day of displayed month).                                                                         |
| `defaultVisibleMonth` | `CalendarDate \| undefined`       | `undefined` | Initial month when `visibleMonth` is omitted.                                                                                   |
| `today`               | `CalendarDate \| undefined`       | `undefined` | **Required for deterministic SSR/tests.** When omitted, `"today"` styling is not applied (no implicit `new Date()` during SSR). |
| `disabled`            | `boolean`                         | `false`     | Disables grid interaction.                                                                                                      |

#### `GhostCalendarHeader`, `GhostCalendarHeading`, nav buttons

| Part                      | Prop | Default    | Contract                                                                                                 |
| ------------------------- | ---- | ---------- | -------------------------------------------------------------------------------------------------------- |
| `GhostCalendarHeader`     | `as` | `'div'`    | `role="group"` with `aria-label="Calendar navigation"` unless the consumer passes one.                   |
| `GhostCalendarHeading`    | `as` | `'h2'`     | `id` (generated unless the consumer passes one) for `aria-labelledby` on the grid; `aria-live="polite"`. |
| `GhostCalendarPrevButton` | `as` | `'button'` | Previous month; `type="button"`, `aria-label="Previous month"` unless passed, default text `Previous`.   |
| `GhostCalendarNextButton` | `as` | `'button'` | Next month; `type="button"`, `aria-label="Next month"` unless passed, default text `Next`.               |

#### `GhostCalendarGrid`

| Prop | Type              | Default | Contract                                                                                                                                                                         |
| ---- | ----------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as` | element/component | `'div'` | Renders weekday header row and body rows inside the grid host (`role="grid"`). Default slot optional; when omitted, renders `GhostCalendarCell` for each date in the month grid. |

Host uses `role="grid"`, `aria-labelledby` → heading id when present,
`data-part="grid"`, and `aria-disabled="true"` while the root is `disabled`.
Consumer attributes fall through to the grid host and a consumer `class` is
merged with `ghost-calendar-grid`. The grid role, part hooks, and disabled
state stay component-owned; a consumer `aria-labelledby` applies only when no
`GhostCalendarHeading` is mounted.

#### `GhostCalendarCell`

| Prop   | Type              | Default    | Contract                           |
| ------ | ----------------- | ---------- | ---------------------------------- |
| `as`   | element/component | `'button'` | Native button when `as="button"`.  |
| `date` | `CalendarDate`    | required   | Calendar day this cell represents. |

### v-model contracts

- `GhostCalendar` owns selection via `useControllableState` on `modelValue`.
- `update:modelValue` emits on user-driven selection changes; controlled parents
  that ignore the event keep the prior value.
- `visibleMonth` is independently controllable via `useControllableState`; emits
  `update:visibleMonth` when navigation changes the displayed month.
- Range selection: first activation sets `start` with `end` equal to `start`;
  second activation on a later day sets `end`; second on earlier day resets
  `start`; third activation starts a new range.
- Single selection replaces the value on each activation.
- **Controlled empty (`null`)** — added in GHO-208 for `GhostDatePicker`.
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
- Default slot: `{ modelValue, visibleMonth, selectionMode }`.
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
- Parts expose `{ element, focus, blur }`. `GhostCalendarGrid.focus()` focuses
  the roving date (the grid itself before a cell renders). The renderless root
  exposes only `element`, which is always `null`.

## State model

- **Visible month** — `visibleMonth` normalized to the first day of that month.
- **Focused date** — internal roving focus target within the grid; initialized
  from selection or `visibleMonth` on mount.
- **Selection** — `data-state="selected" | "range-start" | "range-end" |
"range-middle" | "none"` on cells.
- **Outside month** — dates shown for layout padding use `data-outside-month`
  and are disabled for selection (still focusable unless disabled).

### Loading, empty, disabled, read-only, and error states

- Root `disabled` disables all cells and navigation buttons.
- Root `disabled` disables the entire calendar.
- `minValue` / `maxValue` are hard bounds: those dates cannot receive focus and
  keyboard moves stop at the bound.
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
- Visually hidden live region (`aria-live="polite"`) on the root announces month
  changes when `visibleMonth` updates from keyboard or buttons. Focusing a date
  in another month by pointer does not announce. `GhostCalendarHeading` also
  carries `aria-live="polite"`; whether screen readers announce the month
  twice is left to the assistive-technology review.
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

Grid keys are ignored while the root is `disabled`. RTL is read from the
nearest `dir` attribute, then the document element.

Keyboard moves land on every in-bounds calendar day, including unavailable dates.
Only `minValue` / `maxValue` stop arrow, home/end, and week moves. Month changes
announce the new month label; month-sized moves clamp (e.g. Jan 31 + 1 month →
last day of February).

### Focus behavior

- Roving `tabindex`: focused date `0`, every other cell `-1`; with the root
  `disabled`, no cell is a tab stop. The grid is one Tab stop: Tab and
  Shift+Tab leave it in one step, and returning focuses the date the keys last
  moved to.
- Tab into grid focuses the selected date when present, else `today` when
  provided, else the first day of `visibleMonth`.
- Prev/next buttons are in normal tab order before/after the grid per composition.

### Assistive technology expectations

- Heading reflects visible month; live region repeats month on page navigation.
- Selected range announced via `aria-selected` on endpoints and selected singles.

## Rendering and customization

- `ghost-calendar`, `ghost-calendar-header`, `ghost-calendar-heading`,
  `ghost-calendar-prev`, `ghost-calendar-next`, `ghost-calendar-grid`,
  `ghost-calendar-cell` classes.
- `data-state`, `data-outside-month`, `data-today` on cells.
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
- `Intl` and `@internationalized/date` are pure; locale and pinned dates are
  deterministic.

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
- Themed ref smoke test (scaffold).
- E2e: basic example keyboard + pointer + Axe. Real-focus grid navigation and
  RTL arrow mirroring are tagged `@cross-browser` and also run in Firefox and
  WebKit. `ghost-calendar-keyboard.spec.ts` covers the single Tab stop. The
  manifest maps every declared key to these tests.
- Unit: consumer attributes and classes reach the grid host without replacing
  its role or heading label.
- Visual baselines via `pnpm test:visual:docker` for registered examples.
- Type tests for consumer inference, including `#cell` slot props
  (`accessibleLabel`, and the deprecated `formattedDate` alias).
- Unit: `#cell` content keeps the cell `aria-label`; `accessibleLabel` equals
  it and `formattedDate` stays the same value.

## Documentation plan

- `docs/components/calendar.md` API and a11y section.
- Examples: `calendar/basic`, `calendar/range`, `calendar/controlled`,
  `calendar/locale`, `calendar/themed`, and `calendar/deadlines` (themed
  `#cell` template that keeps the day number and adds a marker).

## Compatibility and release impact

- New `@ghostvue/vue` and `@ghostvue/themes` surface; Changeset **minor** for
  new `GhostCalendar` family and new runtime dependency
  `@internationalized/date@3.12.4`.
- `accessibleLabel` cell slot prop: additive. `formattedDate` keeps its value
  and type while deprecated, so existing `#cell` templates are unaffected;
  Changeset **minor** for `@ghostvue/vue` and `@ghostvue/themes` (typed themed
  slots and the re-exported slot props type).

## Open architectural questions

None; dependency choice recorded in GHO-102 (Zac, Nov 13, 2026).
