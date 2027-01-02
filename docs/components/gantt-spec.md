---
schemaVersion: 1.0.0
component: GhostGantt
components:
  - GhostGantt
  - GhostGanttBars
  - GhostGanttDivider
  - GhostGanttEditor
  - GhostGanttGrid
  - GhostGanttLinks
  - GhostGanttRoot
  - GhostGanttTable
  - GhostGanttTimeline
  - GhostGanttView
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-04, accepting each of the contract decisions D1–D8 as written; recorded in PR #767: https://github.com/zprue743/ghostvue/pull/767. Design approval only; not merge approval of any implementation. No implementation release is assigned by this approval. On 2026-12-27 zprue743 approved the 0.10.0 additions with D14–D19 as written; recorded in PR #1323: https://github.com/zprue743/ghostvue/pull/1323. Design approval only; not merge approval of any implementation. On 2026-12-31 zprue743 approved the timeline room amendment, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation. On 2027-01-01 zprue743 approved the 0.12.0 additions with D20–D30 and the shared timeline note, as written in PR #1481: https://github.com/zprue743/ghostvue/pull/1481. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-gantt.manifest.json
  - packages/vue/manifests/ghost-gantt-bars.manifest.json
  - packages/vue/manifests/ghost-gantt-divider.manifest.json
  - packages/vue/manifests/ghost-gantt-editor.manifest.json
  - packages/vue/manifests/ghost-gantt-grid.manifest.json
  - packages/vue/manifests/ghost-gantt-links.manifest.json
  - packages/vue/manifests/ghost-gantt-root.manifest.json
  - packages/vue/manifests/ghost-gantt-table.manifest.json
  - packages/vue/manifests/ghost-gantt-timeline.manifest.json
  - packages/vue/manifests/ghost-gantt-view.manifest.json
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

# GhostGantt specification

> [!IMPORTANT]
> **Status:** Approved. The maintainer approved this specification on
> 2026-12-04, accepting each of the decisions in
> [Decisions for review](#gantt-decisions) as written. The
> [implementation gate](#gantt-implementation-gate) records the order of the
> dependent implementation work. Approval does not assign an implementation
> release.

> **Amendment (approved 2026-12-25, implemented):** a gesture follows horizontal
> scrolling of the page and of scrolling ancestors, so the bar stays under the
> pointer. See day snapping and edge auto-scroll under the
> [gesture rules](#gantt-gestures).

> **Additions (approved 2026-12-25):** `portalTo`, `defaultSelected`,
> `taskAttrs`, the time scales, the dependency types with lag, non-working days,
> progress and baseline are implemented. See
> [0.9.0 additions](#gantt-additions).

> **Additions (approved 2026-12-27 for 0.10.0):** drawing links and first
> dates, application columns, long charts, and functions for slack, cascades and
> roll-ups are implemented. See [0.10.0 additions](#gantt-additions-0-10).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** more room for the timeline and shorter rows. See
> [More room for the timeline](#timeline-room-amendment).

> **Additions (approved 2027-01-01 for 0.12.0, not built yet):** live planning, float and the critical path, a table
> with cells to edit, a divider, people, undo and parts for own layouts. See
> [0.12.0 additions](#gantt-additions-0-12).

## Purpose and user problems

A planner needs to see which tasks overlap, what blocks a milestone, and what
would happen if a task moved. `GhostGantt` is a headless Vue Gantt chart that
renders a **schedule supplied by the application** and lets the planner
**propose** date edits. It aligns a hierarchical task list with a calendar-day
time axis, date bars, milestones, and finish-to-start dependency connectors.

The chart never decides a schedule. It reads app-owned tasks and dependencies,
previews a planner's edit locally, and emits one edit request when the edit is
complete. The application accepts the request by supplying a revised schedule,
or rejects it with a reason. Scheduling policy, persistence, parent roll-ups,
dependency validation, and any downstream recalculation stay with the
application. A future scheduling engine can consume the same requests as an
ordinary application, so the chart stays usable with either.

The first delivery covers:

- A **read-only view**: stable task IDs, hierarchical rows with
  expand/collapse, app-supplied parent spans, date bars with an inclusive
  finish, explicit milestones, unscheduled tasks, and typed finish-to-start
  dependencies with a keyboard-readable description, including a dependency
  whose other task is missing.
- An **accessible Edit dates action**, the keyboard and precise-entry path for
  every date change.
- **Direct manipulation**: moving a bar, and resizing its start or finish edge
  with pointer and touch, with calendar-day snapping and edge auto-scroll.

The [worked fixture](#gantt-fixture) and [traces](#gantt-traces) show dates,
focus, and announcements for a successful move, a milestone shift, a rejected
edit, a dangling dependency, and selection during editing.

## Non-goals

The [0.12.0 additions](#gantt-additions-0-12) narrow this list: scheduling, creating, deleting and ordering tasks, converting
milestones, working calendars, zoom levels, virtualized columns, moving by cells, and undo with pending state.

- **Scheduling.** No automatic rescheduling, dependency enforcement, slack or
  critical-path calculation, cycle detection, resource levelling, or parent
  roll-up. Linked tasks that overlap are displayed as supplied. A scheduling
  engine is a separate future design that would emit or consume the
  [edit request](#gantt-edit-request).
- **Timed work.** Every value is a calendar date (`CalendarDate`). Hours,
  instants, time zones, and DST-sensitive durations are left for a later design
  ([Compatibility](#compatibility-and-release-impact) keeps room for it).
- **Dependency types** other than the [four named ones](#gantt-additions-dependencies),
  and any check that the dates satisfy a link. (Narrowed on 2026-12-25; the first
  delivery had only `finish-to-start`, without lag.)
- **Creating or deleting tasks or dependencies**,
  reparenting, or reordering rows. Hierarchy and order are app data. (Narrowed on 2026-12-27:
  people can [draw a link](#gantt-additions-0-10-links), which the application adds.)
- **Converting** a task to a milestone or back, and unscheduling a task.
  Those are app actions outside the chart.
- **Working calendars.** Snapping and durations use calendar days, including
  weekends. (Narrowed on 2026-12-25: the chart [shades and counts](#gantt-additions-non-working)
  the days that the application names as not worked.)
- **Zoom levels** other than the four [time scales](#gantt-additions-scale), such
  as hours or years. (Narrowed on 2026-12-25; the first delivery had only days.)
- **Virtualized columns.** Every row in the visible hierarchy is
  mounted ([Performance](#performance)). (Narrowed on 2026-12-27: a [row window](#gantt-additions-0-10-rows)
  mounts only the rows near the visible ones.)
- **Cell-by-cell navigation, typeahead, and range selection.** Rows are the
  focus unit in the first delivery ([D1](#gantt-decisions)).
- **A themed `GhostGantt` component in `@ghostvue/themes`.** This is the
  headless contract and no themed wrapper is planned. An opt-in recipe
  stylesheet for the headless chart is approved separately; see the
  [themed recipe amendment](#gantt-themed-recipe-amendment).
- **Undo, optimistic display, and pending-save UI.** The application may supply
  optimistic dates itself or render pending state through the `task` slot.

## Public API

### Exports

| Export                               | Package         | Role                                                                 |
| ------------------------------------ | --------------- | -------------------------------------------------------------------- |
| `GhostGantt`                         | `@ghostvue/vue` | Headless component that renders the task list, timeline, and editor. |
| `GanttTask`, `GanttEditRequest`, `…` | `@ghostvue/vue` | Public types listed in [Types](#gantt-types).                        |

The composable behind the component stays internal in the first delivery
([D8](#gantt-decisions)). Dates are `CalendarDate` values from
`@internationalized/date`, which `@ghostvue/vue` already depends on for
`GhostCalendar` and `GhostDatePicker`.

### Types (exact contracts) {#gantt-types}

```ts
import type { CalendarDate } from '@internationalized/date'

/** Stable task identity. Never an array index or DOM position. */
export type GanttTaskId = string

/**
 * Calendar dates a task occupies. `finish` is inclusive: June 1–3 occupies
 * three days. A one-day task has `start` equal to `finish` and is still a
 * span, distinct from a milestone.
 */
export interface GanttSpan {
  readonly kind: 'span'
  readonly start: CalendarDate
  readonly finish: CalendarDate
}

/** A zero-duration point on one calendar date. */
export interface GanttMilestone {
  readonly kind: 'milestone'
  readonly date: CalendarDate
}

/** A task without dates. It has a row but no bar. */
export interface GanttUnscheduled {
  readonly kind: 'unscheduled'
}

export type GanttScheduledDates = GanttSpan | GanttMilestone
export type GanttSchedule = GanttScheduledDates | GanttUnscheduled

/** One app-owned row. Read by reference; never cloned or mutated. */
export interface GanttTask {
  /** Unique, stable ID. Identity for focus, selection, gestures, and errors. */
  readonly id: GanttTaskId
  /** Parent task ID, or `null`/omitted for a root row. */
  readonly parentId?: GanttTaskId | null
  /** Plain text title. Row name and announcement subject. */
  readonly title: string
  /**
   * App-supplied dates. A parent's span is supplied by the app (a roll-up or
   * an independently committed window); the chart never derives it.
   */
  readonly schedule: GanttSchedule
  /** Whether Edit dates and gestures are available for this row. @default false */
  readonly editable?: boolean
  /** Opaque consumer metadata; the chart never reads it. */
  readonly meta?: Readonly<Record<string, unknown>>
}

/** Explicit, never implied. Three more since 2026-12-25 (see "0.9.0 additions"). */
export type GanttDependencyType = 'finish-to-start'

export interface GanttDependency {
  /** Unique, stable ID. */
  readonly id: string
  readonly type: GanttDependencyType
  /** Task that must finish first. May name a task that is not in `tasks`. */
  readonly predecessorId: GanttTaskId
  /** Task that starts after it. May name a task that is not in `tasks`. */
  readonly successorId: GanttTaskId
}

/** Inclusive visible date range of the timeline. App-owned. */
export interface GanttRange {
  readonly start: CalendarDate
  readonly finish: CalendarDate
}

/**
 * What the planner changed, derived from the authoritative schedule and the
 * proposed dates (see "Intent derivation").
 */
export type GanttEditIntent =
  'move' | 'change-start' | 'change-finish' | 'change-dates' | 'schedule'

/** The single proposal emitted for a completed, changed edit. */
export interface GanttEditRequest {
  readonly taskId: GanttTaskId
  readonly intent: GanttEditIntent
  /** Proposed dates; the same `kind` as the authoritative schedule, or a span for `schedule`. */
  readonly proposed: GanttScheduledDates
}

/**
 * App-controlled rejection or validation message for one task. Entries are
 * compared by object identity: a new entry object is a new rejection, even
 * when its message text repeats an earlier one.
 */
export interface GanttTaskError {
  readonly taskId: GanttTaskId
  /** Complete, localized sentence. Shown visibly; announced once per entry object. */
  readonly message: string
}

/** The kind of gesture an announcement is about. */
export type GanttGestureKind = 'move' | 'change-start' | 'change-finish'

/**
 * Localizable text. Every member has an English default. This is the only
 * label override path: every string the chart renders or announces itself
 * comes from one of these members, and the `task`, `bar`, and `empty` slots
 * cover app content.
 */
export interface GanttMessages {
  /** Column headers. Defaults: "Task", "Dates", "Dependencies". */
  columnTask: string
  columnDates: string
  columnDependencies: string
  /** Editor dialog title. Default: "Edit dates: Build". */
  editDates: (task: GanttTask) => string
  /** Row Edit dates button accessible name (`aria-label`). Default: "Edit dates for Build". */
  editDatesButton: (task: GanttTask) => string
  /** Row Edit dates button visible text. Default: "Edit dates". */
  editDatesButtonLabel: string
  /** Editor field labels. Defaults: "Start", "Finish", "Date". */
  fieldStart: string
  fieldFinish: string
  fieldDate: string
  /** Editor buttons. Defaults: "Save", "Cancel". */
  save: string
  cancel: string
  /** Structural validation errors shown on editor fields. */
  dateRequired: (field: 'start' | 'finish' | 'date') => string
  finishBeforeStart: string
  dates: (schedule: GanttSchedule, format: GanttDateFormatter) => string
  dependencyBefore: (context: GanttDependencyTextContext) => string
  dependencyAfter: (context: GanttDependencyTextContext) => string
  /** Gesture canceled by an external date change. Default ends with "Move canceled." or "Resize canceled." */
  changedDuringEdit: (
    task: GanttTask,
    gesture: GanttGestureKind,
    format: GanttDateFormatter,
  ) => string
  editorRefreshed: (task: GanttTask, format: GanttDateFormatter) => string
  /**
   * The focused or edited task is no longer in `tasks` (deleted, filtered
   * out, or otherwise absent; the chart cannot tell which). Default:
   * "Design is no longer shown."
   */
  noLongerShown: (title: string) => string
  /** Gesture canceled because the task became read-only. Default: "Move canceled." or "Resize canceled." */
  canceled: (title: string, gesture: GanttGestureKind) => string
  scheduleUpdated: (task: GanttTask, format: GanttDateFormatter) => string
}

export type GanttDateFormatter = (date: CalendarDate) => string

export interface GanttDependencyTextContext {
  readonly dependency: GanttDependency
  /** The task at the other end, or `undefined` when it is not in `tasks`. */
  readonly other: GanttTask | undefined
  /** The other task's ID, always available, for a missing endpoint. */
  readonly otherId: GanttTaskId
  /**
   * When the other task exists but is inside a collapsed parent: the visible,
   * collapsed ancestor row that contains it (the one to name, as in "hidden
   * in Release"). `undefined` when the other task is visible or missing.
   * Computed from the chart's current expansion, controlled or not.
   */
  readonly otherHiddenIn: GanttTask | undefined
}

export interface GanttTaskSlotProps {
  readonly task: GanttTask
  /** 1-based hierarchy level. */
  readonly level: number
  readonly expanded: boolean | undefined
  readonly selected: boolean | undefined
  /** Preview dates while this task is being edited by a gesture. */
  readonly preview: GanttScheduledDates | undefined
  readonly error: string | undefined
}

export interface GanttExposed {
  /** Focuses a visible row and makes it the Tab target. `false` if hidden or absent. */
  focusTask: (id: GanttTaskId) => boolean
  /** Sends a polite message through the chart's status element. */
  announce: (message: string) => void
}
```

`CalendarDate` values are compared with `compare()` and never converted to
`Date` for layout, so a date never shifts across time zones or DST
transitions ([Date model](#gantt-date-model)).

### Props and configuration

| Prop              | Type                              | Default     | Contract                                                                                                                            |
| ----------------- | --------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `tasks`           | `readonly GanttTask[]`            | required    | Sibling order is array order. Never sorted, filtered, cloned, or mutated.                                                           |
| `dependencies`    | `readonly GanttDependency[]`      | `[]`        | Rendered as supplied, including overlapping and dangling dependencies.                                                              |
| `range`           | `GanttRange`                      | required    | Inclusive visible dates. Required so server and client markup agree; the chart never derives it from `today`.                       |
| `expanded`        | `readonly GanttTaskId[]`          | `undefined` | Controlled expanded parent IDs (`v-model:expanded`). Omit for uncontrolled.                                                         |
| `defaultExpanded` | `readonly GanttTaskId[] \| 'all'` | `'all'`     | Initial expanded parents when `expanded` is omitted.                                                                                |
| `selected`        | `readonly GanttTaskId[]`          | `undefined` | Controlled selection (`v-model:selected`). Without it and `defaultSelected`, rows have no selection state ([D6](#gantt-decisions)). |
| `selectionMode`   | `'single' \| 'multiple'`          | `'single'`  | Used only when `selected` is bound or `defaultSelected` is supplied.                                                                |
| `taskErrors`      | `readonly GanttTaskError[]`       | `[]`        | App-controlled messages; the chart never adds or clears entries.                                                                    |
| `today`           | `CalendarDate`                    | `undefined` | Optional today marker. Never computed with `new Date()`.                                                                            |
| `locale`          | `string`                          | `'en-US'`   | `Intl` locale for date text. Explicit so SSR and hydration format identically.                                                      |
| `dir`             | `'ltr' \| 'rtl'`                  | `undefined` | Timeline and arrow direction. When omitted, read from the root's computed `direction` in the browser.                               |
| `messages`        | `Partial<GanttMessages>`          | English     | Overrides for labels, descriptions, and announcements.                                                                              |

- **Accessible name.** `aria-label` and `aria-labelledby` are fallthrough
  attributes applied to the `treegrid` element (`inheritAttrs: false`).
  `class` and `style` go to the root. Development builds warn once when
  neither name attribute is present. The element named by `aria-labelledby`
  is the **schedule heading** used by [focus recovery](#gantt-focus-recovery).
- **Validation in development.** The chart warns once per duplicate task or
  dependency ID (first occurrence wins), per `parentId` that names a missing
  task or forms a cycle (the row renders at the root), per span whose `finish`
  is before `start` (rendered as unscheduled), and when `range.finish` is
  before `range.start` (no timeline is rendered). A dependency endpoint that
  is missing is **not** warned about: it is a valid state
  ([dangling dependencies](#gantt-dangling)).

### v-model contracts

- **`v-model:expanded`.** Emits the full next array when a parent is expanded
  or collapsed by key or pointer. Uncontrolled mode starts from
  `defaultExpanded`. IDs that are not parents, or not in `tasks`, are kept in
  the emitted array unchanged, so filtering does not forget expansion.
- **`v-model:selected`.** Emits the full next array on an explicit selection
  action ([Keyboard](#gantt-keyboard)). The chart never prunes an ID because
  its row is hidden, filtered out, or absent: absence is not evidence of
  deletion. After the application confirms a deletion it removes that ID from
  `selected` itself, which clears only that ID.
- There is **no** v-model for dates. `tasks` is app state that the chart
  proposes changes to and never writes.

### Events, callbacks, slots, and exposed methods

**`edit-request` (payload `GanttEditRequest`).**

- Emitted **at most once** per completed edit, and only when the proposed dates
  differ from the authoritative schedule at completion. An unchanged result
  emits nothing.
- Completion is `Save` in the Edit dates editor, or pointer release after an
  activated gesture. Cancellation, interruption, removal, or an external date
  change never emits ([State model](#state-model)).
- The editor closes and returns focus to the row **before** emitting, so a
  handler that changes `tasks` runs with the chart in navigation state
  ([D2](#gantt-decisions)). A gesture removes its preview before emitting.
- The handler's return value is ignored and not awaited. The application
  validates, saves, and then either supplies revised `tasks` (acceptance,
  possibly with other tasks' dates changed by its own policy) or sets a
  `taskErrors` entry (rejection).
- The editor and gestures produce identical payloads for the same dates. For
  example, dragging Design's finish edge from June 3 through June 4 and June 5
  to June 6 emits the same request as setting Finish to June 6 in the editor.
  There is no `source` field.

**`update:expanded`, `update:selected`.** See v-model contracts.

**Slots.**

- `task` (`GanttTaskSlotProps`): title cell content. Default: `task.title`.
  The slot must render text; the row's name is read from this cell.
- `bar` (`GanttTaskSlotProps`): optional visual label inside a bar. It is
  `aria-hidden` like the rest of the timeline and must not contain focusable
  content.
- `empty`: content of the empty chart. Development builds warn when `tasks`
  is empty and no `empty` slot is provided.

**Exposed methods** (`GanttExposed`):

- `focusTask(id)` moves real focus to a visible row and makes it the Tab
  target. It returns `false` and does nothing for a hidden or missing row. It
  never opens the editor and never cancels a gesture on another row.
- `announce(message)` sends a polite message through the chart's status
  element, so an application can describe downstream changes it made (for
  example a milestone moved by its own policy) without a second live region.

### Edit request {#gantt-edit-request}

#### Intent derivation

The intent is derived from the authoritative schedule `A` at completion and
the proposed dates `P`, so the editor and gestures agree:

| `A`         | `P` compared with `A`                          | Intent          |
| ----------- | ---------------------------------------------- | --------------- |
| unscheduled | any span                                       | `schedule`      |
| milestone   | different date                                 | `move`          |
| span        | start and finish shifted by the same day count | `move`          |
| span        | only `start` differs                           | `change-start`  |
| span        | only `finish` differs                          | `change-finish` |
| span        | both differ and the inclusive duration changes | `change-dates`  |
| any         | identical dates                                | no request      |

A gesture on a bar body can only produce `move`, and a gesture on the start or
finish edge can only produce `change-start` or `change-finish`. The editor can
produce any intent.

#### Worked examples

Design is June 1–3, 2027 (three days). Build is June 4–6 and depends on Design
finish-to-start.

- **Move.** Design to June 3–5:
  `{ taskId: 'design', intent: 'move', proposed: { kind: 'span', start: 2027-06-03, finish: 2027-06-05 } }`.
  The duration stays three days.
- **Change a boundary.** Design to June 1–5:
  `{ taskId: 'design', intent: 'change-finish', proposed: { kind: 'span', start: 2027-06-01, finish: 2027-06-05 } }`.
  The duration becomes five days.
- **Build.** In both cases Build stays June 4–6 until the application supplies
  a revised schedule. After the move, Design (June 3–5) overlaps Build; the
  chart draws both bars and the connector as supplied and reports no conflict.

Dates in these examples are `CalendarDate` values, written in ISO form.

## State model

The chart has three interaction states per instance. Only one can be active.

- **Navigation.** A row (or the empty chart) is the Tab target.
- **Editing.** The Edit dates editor is open for one task ID. It holds a draft.
- **Gesture.** A pointer or touch gesture is pending activation or active on
  one task ID. An active gesture holds the preview dates.

| From       | Trigger                                                                                  | To         | Emits   | Focus                                                             |
| ---------- | ---------------------------------------------------------------------------------------- | ---------- | ------- | ----------------------------------------------------------------- |
| Navigation | `Enter` / `F2` on an editable row, or its Edit dates button                              | Editing    | nothing | Editor's first field                                              |
| Editing    | Save with valid, changed dates                                                           | Navigation | once    | The row (by ID)                                                   |
| Editing    | Save with unchanged dates                                                                | Navigation | nothing | The row                                                           |
| Editing    | Cancel, `Escape`                                                                         | Navigation | nothing | The row                                                           |
| Editing    | Task's authoritative dates change                                                        | Editing    | nothing | Stays or new first field; draft reset ([D3](#gantt-decisions))    |
| Editing    | Task removed                                                                             | Navigation | nothing | [Recovery](#gantt-focus-recovery)                                 |
| Editing    | Task becomes not editable                                                                | Navigation | nothing | The row, or the visible collapsed ancestor row if it is hidden    |
| Editing    | Row hidden by an ancestor collapsing                                                     | Editing    | nothing | Stays in the editor; on close, the visible collapsed ancestor row |
| Navigation | Primary press on an editable bar, body, or edge                                          | Gesture    | nothing | Unchanged until activation                                        |
| Gesture    | Movement past threshold (pointer) or 500 ms hold (touch)                                 | Gesture    | nothing | The row (activated)                                               |
| Gesture    | Touch movement before hold activation                                                    | Navigation | nothing | Unchanged; page or chart scrolls normally                         |
| Gesture    | Release with changed preview                                                             | Navigation | once    | The row                                                           |
| Gesture    | Release with unchanged preview, or release before activation                             | Navigation | nothing | The row on a click; otherwise unchanged                           |
| Gesture    | `Escape`, `pointercancel`, lost capture, window blur, hidden page, second touch, unmount | Navigation | nothing | The row if it held focus                                          |
| Gesture    | Task's authoritative dates change                                                        | Navigation | nothing | The row; cancellation announced                                   |
| Gesture    | Task removed                                                                             | Navigation | nothing | [Recovery](#gantt-focus-recovery) if it held focus                |
| Gesture    | Task becomes not editable                                                                | Navigation | nothing | The row                                                           |
| Gesture    | Row hidden by an ancestor collapsing                                                     | Navigation | nothing | Visible collapsed ancestor row if the row held focus              |
| Any        | Title change, reorder, insertion, other tasks' dates change                              | Same       | nothing | Same task by ID                                                   |

### Date model {#gantt-date-model}

- All dates are `CalendarDate` values. The chart never reads a time, an
  instant, or the viewer's time zone. June 1–3 occupies three day columns in
  every viewing time zone, including days that contain a DST transition.
- Inclusive duration is `finish.compare(start) + 1` days. A bar's inline start
  is `start.compare(range.start)` day columns and its width is its duration.
- A one-day span (`start` equal to `finish`) renders a bar one day column
  wide, is described as "1 day", and has start and finish edges. A milestone
  renders a marker centred in its date's column, has no edges, and is
  described as "Milestone". They differ in kind, shape, text, and data
  attribute (`data-kind="span"` or `"milestone"`).
- Dates are formatted with `Intl.DateTimeFormat` on `toDate('UTC')` with
  `timeZone: 'UTC'`, so formatting cannot shift a date either.
- A span or milestone that is partly or wholly outside `range` keeps its full
  dates in the task list. Its bar is clipped to the range with
  `data-clipped-start` / `data-clipped-finish`; a bar wholly outside renders no
  timeline element.

### Gestures {#gantt-gestures}

- **Targets.** An editable span has three distinct targets: the body (move),
  the start edge, and the finish edge (resize). Edges are separate elements
  that never overlap each other. A milestone has only a body. Non-editable
  bars have no gesture targets. An edge outside `range` (a clipped edge) has
  no resize target, and a body with no valid move offset (see
  range clamping below) has no move target. Edit dates
  stays available for those tasks, with no range restriction.
- **Pointer (mouse, pen).** A primary-button press on a target becomes active
  after 4 CSS pixels of horizontal movement. Less movement is a click, which
  focuses the row. On activation the chart captures the pointer.
- **Touch.** Press and hold anywhere on the editable body, or on an edge, for
  500 ms with less than 8 CSS pixels of movement to activate. Movement of 8
  pixels or more before activation abandons the hold and the browser scrolls
  normally. Bars use `touch-action: pan-x pan-y` so that scrolling is never
  blocked before activation; after activation a non-passive `touchmove`
  listener prevents page and chart scrolling until release. A long press does
  not open the browser's callout or context menu on an editable bar.
- **Day snapping.** The day width is measured once at activation from the
  rendered timeline. The preview offset is
  `Math.round(horizontalDelta / dayWidth)` days, where `horizontalDelta`
  includes chart scroll since activation, minus how far the treegrid itself has moved on screen since
  activation, and is negated in RTL. The treegrid moves on screen when the page
  or a scrolling ancestor scrolls. Scrolling the treegrid, the page or a
  scrolling ancestor by other means during an active gesture (a wheel, a
  trackpad, or the application) updates the preview without pointer movement,
  and release uses the scroll positions at that moment. The chart follows page
  and ancestor scrolling itself; the shared pointer drag session does not
  change. Moving shifts both dates (or a milestone's date) by the offset.
  Resizing shifts one edge, clamped so that `start` never passes `finish`
  (minimum one day). Snapping stays in calendar days; weekends are ordinary
  days.
- **Range clamping.** Gestures never change a
  duration to fit the range. For a move, with authoritative dates `s`–`f`
  (`s` equal to `f` for a milestone), the day offset is clamped to
  `[min(0, range.start − s), max(0, range.finish − f)]`. A task inside the
  range can therefore move until either date reaches a range boundary, and a
  clipped task can move back towards the range but never further out of it.
  The preview keeps the authoritative duration at every offset, so a body
  gesture can only produce `move`. When both bounds are `0` (for example, a
  span longer than `range` that covers it, or one clipped at both ends), there
  is no valid move offset and the body has no move target. For a resize, the
  dragged edge is clamped to `range` and to the other edge. The application
  extends `range` when it wants dates beyond it reachable by dragging.
- **Preview.** While active, the bar renders at the preview dates with
  `data-state="previewing"`, the row's Dates cell shows the preview dates
  visibly, and connectors attached to the task follow it. Nothing outside the
  chart changes.
- **Edge auto-scroll.** While a gesture is active and the pointer is within 32
  CSS pixels of the visible timeline's inline-start or inline-end edge (inside
  the sticky task-list columns, not the page edge), the chart scrolls its own
  treegrid horizontally, faster closer to the edge, on animation frames. The
  preview updates as new days come into view. Scrolling stops when the pointer
  leaves the edge zone, on release, and on cancellation. At the container's
  scroll limit it stops; it never scrolls the page or an ancestor, and never
  hands off to page scrolling. The edges are measured from where the treegrid is
  on screen now, not at activation, and a page scroll alone does not start
  auto-scroll.
- **Release.** If the preview dates differ from the authoritative dates, the
  chart removes the preview and emits one request. The bar then shows the
  authoritative dates until the application supplies new ones; the chart does
  not display a proposal as if it were accepted.
- **Cancellation and interruption.** `Escape`, `pointercancel`, the treegrid
  losing pointer capture (a bar's implicit touch capture moving to the
  treegrid at activation is not an interruption), window blur, the page
  becoming hidden, a second touch point, or the chart unmounting discards the
  preview, stops auto-scroll, releases listeners, and emits nothing. `Escape` is default-prevented only while a
  gesture is active, so an enclosing dialog stays open.
- **Source data changes mid-gesture.** On every `tasks` update the active
  task is looked up by ID:
  - Its schedule changed (kind or any date): cancel, announce
    `changedDuringEdit` (for example "Design changed to June 2 to June 4. Move
    canceled."), and show the updated dates. The later release emits nothing.
  - Only its title, position, siblings, or other tasks changed: the gesture
    continues and still addresses the same ID. A changed release emits exactly
    one request.
  - It is no longer in `tasks`: cancel and announce `noLongerShown`; recover
    focus if the row held focus.
  - Its row became hidden because an ancestor collapsed (for example through
    controlled `expanded`): cancel and announce `canceled`; if the row held
    focus, focus moves to the visible collapsed ancestor row.
  - It became non-editable: cancel and announce `canceled`.

  Both cancellation messages receive the gesture kind (`move`,
  `change-start`, or `change-finish`), so a resize is never announced as a
  move.

### Edit dates editor {#gantt-editor}

- The editor is a modal `GhostDialog` titled by `messages.editDates(task)`
  ("Edit dates: Build"). A span shows Start and Finish fields; a milestone
  shows one Date field; an unscheduled task shows empty Start and Finish
  fields. Fields are `GhostDatePicker` single-date inputs with the chart's
  `locale`.
- The draft opens from the authoritative dates. Save validates structurally
  only: both span fields present and `finish` not before `start`. A failed
  check shows a field error through the date picker's error flow, keeps the
  editor open, and emits nothing. All other policy (for example a freeze date)
  belongs to the application's rejection.
- Save derives the intent ([Intent derivation](#gantt-edit-request)), closes the
  editor, returns focus to the row, and then emits if the dates changed.
- **External change while open** ([D3](#gantt-decisions)): when the task's
  authoritative schedule changes, the draft resets to the new dates and the
  editor shows and announces `editorRefreshed` ("Build changed to June 5 to
  June 7. Review the dates and save again."). It never announces a
  cancellation, because editing continues. If the new schedule changes the
  field set (a span or unscheduled task becomes a milestone, or a milestone
  becomes a span or unscheduled) while focus is in a field that is replaced,
  focus moves to the new set's first field (Date, or Start); otherwise focus
  stays where it was. A title change or reorder does not touch the draft.
  Removal closes the editor and applies focus recovery. Becoming non-editable
  closes the editor and returns focus as Cancel does.
- **Row hidden while editing.** If an ancestor collapses while the editor is
  open (for example the application changes a controlled `expanded`), the
  editor stays open with its draft, and Save still emits for the task ID.
  When the editor closes by Save, Cancel, or `Escape`, or because the task
  became non-editable, focus goes to the task's row if it is visible again,
  otherwise to the visible collapsed ancestor row that contains it. The chart
  does not expand the ancestor.
- **Errors in the editor.** If a `taskErrors` entry exists for the task when
  the editor opens, or appears while it is open, the editor shows it and
  references it from the fields' descriptions, so a planner can recover in
  the editor.

### Rejection and acceptance

- **Rejection.** The application leaves the task's dates unchanged and sets a
  new `taskErrors` entry object for the task. The row shows the authoritative dates and the message as
  visible text, exposes `data-invalid`, references the message from the row's
  description, and announces it once politely. The row keeps its Edit dates
  action and gesture targets, so the planner can retry by either path. The
  chart does not move focus: if the planner already moved focus elsewhere,
  focus stays there.
- **Acceptance.** The application supplies revised `tasks`. The chart keeps
  one **outstanding request** record per task ID, so requests for different
  tasks can be resolved in any order. When the schedule of a task with an
  outstanding request changes, the chart announces `scheduleUpdated` once for
  that task ("Design: June 3 to June 5."). Changes the
  application makes to other tasks are not announced by the chart; the
  application uses `announce()` for those. The chart does not announce the
  emission of a request ([D5](#gantt-decisions)).
- **Acceptance clears earlier errors.** The chart never hides or removes an
  app-supplied `taskErrors` entry. When the application accepts a request
  for a task that has an entry (for example a retry after a rejection), it
  removes that entry in the same update as the revised dates; otherwise the
  row stays `data-invalid` and the editor keeps showing the old message.
- **Every request needs an observable outcome.** The application answers each
  request with revised dates for that task or with a **new `taskErrors` entry
  object** for it, created for this response even when the message text
  repeats an earlier rejection (an immutable update such as
  `[...others, { taskId, message }]` does this). When a request is emitted, its
  record snapshots the task's current entry object, if any. A rejection is
  any later entry for that task whose object differs from the snapshot, so a
  retry that is rejected again with the same text is still announced and
  resolves the retry. Leaving the earlier entry object in place is not a
  response.
- A task's outstanding request record is cleared by the first of: a schedule
  change for that task, a `taskErrors` entry object for that task that differs
  from the record's snapshot, its removal, or a newer request for the
  **same** task (which replaces it and takes a new snapshot). If the
  application does not answer a request, the next schedule change for that
  task is announced as its outcome; that is why every request must be
  answered. A
  request for another task never clears it. When one update resolves several
  tasks, their announcements are combined into one status message in display
  order.

### Loading, empty, disabled, read-only, and error states

- **Read-only** is per task (`editable`, default `false`). There is no
  chart-wide `disabled` prop; an application blocking edits during loading
  sets `editable: false`.
- **Empty.** With no visible rows, the treegrid itself is the single Tab stop,
  named by its label, and shows the `empty` slot.
- **Error** is `taskErrors`. An error on a read-only task is still shown. An
  entry for a missing task is ignored.
- There is no loading state; the application renders its own.

### Async behavior

The chart has no async work. Requests may be resolved by the application in
any order and at any time. A rejection or acceptance that arrives after the
planner moved focus never moves focus. A rejection for a task that has since
been removed is ignored. Ordering of concurrent saves for one task belongs to
the application, as in the [DataGrid async guidance](/specs/data-grid#async-behavior).

## Consumer data

- **Ordinary records with stable IDs.** `tasks` and `dependencies` are read by
  reference. The chart never clones, sorts, deep-watches, or mutates them, or
  any `CalendarDate` inside them.
- **Hierarchy.** Rows render depth-first: root tasks in array order, each
  followed by its children in array order. A missing or cyclic `parentId`
  renders the row at the root (with a development warning).
- **Parent spans are app data.** A parent's `schedule` is rendered as supplied,
  even when it does not cover its children. Moving or resizing a parent
  proposes dates for that parent only.
- **Change detection** uses Vue reactivity: a new `tasks` array or a reactive
  change to a read field. Schedules are compared by value (kind and dates), so
  a new task object with the same dates is not a date change.
- **Identity** is the task ID. An application that mints new IDs on save loses
  focus, selection, gesture continuity, and error association for that task.
- **Selection, details panels, and pending state** are application state. The
  chart reflects `selected` and stores no copy while it is bound. Without it,
  [`defaultSelected`](#gantt-additions-small) starts a selection the chart keeps.

## Accessibility contract

### Semantics and relationships {#gantt-semantics}

- The task list and the timeline share one scroll surface, so rows align
  without scroll synchronization. The `role="treegrid"` element, named by the
  fallthrough `aria-label` or `aria-labelledby`, **is** that scroll surface:
  it scrolls vertically and, in narrow layouts, horizontally. There is no
  separate unnamed scroll wrapper, so the overflowing area is always the named
  widget, which also holds the row Tab stop. If a later layout needs a
  wrapper that scrolls on its own, it must be `role="region"` with the same
  accessible name.
- Header row: `columnheader` cells **Task**, **Dates**, and **Dependencies**,
  plus the timeline header (month and day labels), which is `aria-hidden`.
- Each body row is `role="row"` with `aria-level`, `aria-setsize`,
  `aria-posinset`, `aria-expanded` on parent rows only, and `aria-selected`
  only when `selected` is bound or `defaultSelected` is supplied. The row is named by its Task and Dates cells
  (`aria-labelledby`) and described by its [details](#gantt-additions-plan) if it has
  any, its Dependencies cell and error text (`aria-describedby`).
- Cells: `rowheader` (title, plus "Milestone" or "Not scheduled" where it
  applies), `gridcell` Dates (for example "June 1 to June 3, 3 days";
  "June 7, 1 day"; "Milestone, June 9"; "Not scheduled"), `gridcell`
  Dependencies. The Dates cell has `aria-readonly="true"` on non-editable
  rows. The timeline cell, bars, edges, connectors, and today marker are
  `aria-hidden`; every fact they show is also in text.
- An editable row's Dates cell contains an **Edit dates** native
  `<button type="button">`, named "Edit dates for Build", with
  `tabindex="-1"`. It shows the short `editDatesButtonLabel` text ("Edit
  dates") so it fits a narrow Dates cell, and takes its name from
  `editDatesButton` through `aria-label`. The name starts with the visible
  text (WCAG 2.5.3 Label in Name); overrides keep that order. (Amended
  2026-12-08: the button previously showed the full name.) Pointer and screen-reader virtual-cursor users can activate
  it; keyboard users use `Enter` / `F2` on the row.
- A polite status element (`GhostVisuallyHidden`) outside the treegrid carries
  every announcement in this specification.

### Dependency description {#gantt-dependencies}

Each row's Dependencies cell lists, in `dependencies` array order:

- incoming links: "After Build finishes (finish-to-start)";
- outgoing links: "Before Launch starts (finish-to-start)".

A keyboard user hears what blocks a milestone by focusing its row. When the
other task is inside a collapsed parent, the text adds "(hidden in Release)",
naming the visible collapsed ancestor that contains it (`otherHiddenIn` in the
message context).
When the other task is unscheduled, it adds "(not scheduled)".

#### Dangling dependencies {#gantt-dangling}

When one endpoint is not in `tasks`, the existing endpoint's row says "After a
missing task, qa, finishes (finish-to-start; not in this schedule)" (or
"Before a missing task, … starts"). The text marks it with
`data-dangling`. No connector is drawn. When both endpoints are missing,
nothing renders for that dependency. Dangling links are not warned about,
announced, or removed.

#### Connectors

A connector is drawn only when both endpoints are visible and scheduled, from
the edge of the predecessor to the edge of the successor that the
[type](#gantt-additions-dependencies) names. A milestone's marker stands for both. Overlapping or backwards links are drawn as supplied, with no conflict
styling from the chart. Connectors are presentation only.

### Keyboard interaction {#gantt-keyboard}

The treegrid is one page Tab stop with a roving `tabindex` on rows
([D1](#gantt-decisions)). Keys apply to the focused row in navigation state.

| Key                     | Behavior                                                                                                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `ArrowDown` / `ArrowUp` | Next / previous visible row. No wrap.                                                                                                        |
| `Home` / `End`          | First / last visible row. `Ctrl+Home` / `Ctrl+End` do the same.                                                                              |
| `PageDown` / `PageUp`   | Moves by the number of fully visible rows, stopping at the first or last row.                                                                |
| `ArrowRight` (LTR)      | Collapsed parent: expand. Expanded parent: first child. Leaf: nothing.                                                                       |
| `ArrowLeft` (LTR)       | Expanded parent: collapse. Child row: its parent row. Root leaf or collapsed root: nothing.                                                  |
| `Enter` / `F2`          | Editable row: open Edit dates. Otherwise nothing.                                                                                            |
| `Space`                 | When `selected` is bound or `defaultSelected` is supplied: toggle the row in `multiple` mode, select it in `single` mode. Otherwise nothing. |
| `Escape`                | Active gesture: cancel. Otherwise not handled, so an enclosing dialog may close.                                                             |
| `Tab` / `Shift+Tab`     | Leave the chart. Not default-prevented.                                                                                                      |

In RTL, `ArrowRight` and `ArrowLeft` swap. Arrow keys move focus only; they
never change selection. Editor keys are those of `GhostDialog` and
`GhostDatePicker`. Printable characters are not handled.

### Focus behavior {#gantt-focus-recovery}

- **Entry.** The first Tab into the chart focuses the first visible row; later
  entries return to the remembered row.
- **Reveal.** Focusing a row scrolls it into view vertically and scrolls the
  timeline so the start of its bar is visible (`nearest`), unless a gesture is
  active.
- **Collapse.** Collapsing a parent while focus is on one of its descendants
  moves focus to that parent. Selection of hidden descendants is preserved by
  ID.
- **Editor.** Opening moves focus into the editor; Save, Cancel, `Escape`, and
  the task becoming non-editable return it to the row by ID, wherever the row
  now is, or to its visible collapsed ancestor row if the row is hidden
  ([Row hidden while editing](#gantt-editor)).
- **Recovery after removal.** Removal means the task is no longer in `tasks`,
  for any reason: the chart cannot distinguish deletion from filtering, so its
  wording is neutral. If a removed task's row or its editor owned focus, the
  chart cancels any interaction, announces `noLongerShown` ("Design is no
  longer shown."), and focuses, in order: the next visible row after the removed
  row's previous position, else the previous visible row, else the empty
  chart, which is named by the schedule heading. Parent rows are rows, so a
  group's parent row is reached as the previous row when its last child is
  removed. Recovery runs once per update, against the pre-update order.
- **Focus elsewhere.** When focus is outside the chart, removal, reorder,
  collapse, acceptance, and rejection only update the remembered row; the
  chart never moves focus.
- **Gesture activation** focuses the gesture's row, because a pointer
  interaction on a row is a deliberate move into the chart.

### Assistive technology expectations

| Event                                              | Announcement (polite)                                                                                           |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Acceptance of an outstanding request               | `scheduleUpdated`: "Design: June 3 to June 5."                                                                  |
| New `taskErrors` entry object for a task           | The message, once.                                                                                              |
| Dates changed during a gesture                     | `changedDuringEdit` with the gesture kind: "Design changed to … Move canceled." or "… Resize canceled."         |
| Dates changed while the editor is open             | `editorRefreshed`: "Build changed to June 5 to June 7. Review the dates and save again." The editor stays open. |
| Removal of the focused or edited task              | `noLongerShown`: "Design is no longer shown."                                                                   |
| Gesture canceled because the task became read-only | `canceled` with the gesture kind: "Move canceled." or "Resize canceled."                                        |
| Gesture canceled by `Escape` or interruption       | none; the bar visibly returns.                                                                                  |
| `announce(message)`                                | The message.                                                                                                    |

Focus on a row reads its title, dates, level and position, expanded and
selected state, dependencies, and any error.

## Rendering and customization

- `GhostGantt` renders the structure; the `task`, `bar`, and `empty` slots
  provide content. Internal wrapper nesting is not public API.
- **Styling hooks.** `data-part` values: `root`, `treegrid`,
  `header`, `row`, `title`, `dates`, `dependencies`, `edit-button`, `timeline`,
  `bar`, `milestone`, `start-edge`, `finish-edge`, `connector`, `today`,
  `unit-line`, `non-working`, `progress`, `baseline`, `details`, `error`, `status`.
  State attributes: `data-time-scale`, `data-kind`, `data-level`,
  `data-expanded`, `data-selected`, `data-editable`, `data-state="previewing"`,
  `data-invalid`, `data-clipped-start`, `data-clipped-finish`,
  `data-dangling`, and `data-type` on a connector.
- **Geometry variables.** `--ghost-gantt-day-width` and
  `--ghost-gantt-row-height` set the scale. Bars are positioned with integer
  day offsets multiplied by the day width in CSS, so markup contains no
  measured pixels. The Gantt recipe also reads `--ghost-gantt-task-width`
  ([geometry defaults](#gantt-recipe-contract)) and, in print only,
  `--ghost-gantt-window-start` and `--ghost-gantt-window-rows`
  ([row window](#gantt-print-window)).
- **Narrow layouts.** The Task column is sticky at the inline start; the
  Dates and Dependencies columns can be visually collapsed by the theme below
  a container width while staying in the accessibility tree. The timeline
  scrolls horizontally inside the named treegrid; the page never
  scrolls horizontally. Edge targets keep a minimum 24×24 CSS pixel target
  (themes may enlarge them for touch), placed outside a bar that is too narrow
  to hold both edges and a body.
- Behavioral inline styles set by the component (`touch-action`,
  `user-select`, callout suppression on editable bars) are not theming hooks.

## Environment behavior

### SSR and hydration

- Server markup is deterministic for `tasks`, `dependencies`, `range`,
  `expanded`/`defaultExpanded`, `selected`, `taskErrors`, `today`, `locale`,
  and an explicit `dir`. No `new Date()`, measurement, or random IDs; IDs use
  the library's SSR-stable ID helper.
- The first visible row has `tabindex="0"` (or the empty chart does).
- No editor or preview renders on the server. The status element renders
  empty, and server-rendered `taskErrors` are visible but not announced after
  hydration.
- Without an explicit `dir`, server markup is LTR, and the browser reads
  direction at keypress and gesture time only, so hydration never changes
  markup or moves focus.

### Mobile and touch

- Press-and-hold activation, swipe-to-scroll, and distinct edge targets are
  specified in [Gestures](#gantt-gestures). The Edit dates button and editor
  are the touch equivalent for precise entry and for users who cannot hold.
- Gesture code registers the listeners a pending press needs at the press
  and the rest on activation, and removes them all on every exit path. No
  listener is registered on the server.
- The editor is a modal dialog; date fields follow `GhostDatePicker` mobile
  behavior, including the virtual keyboard.

## Performance

- **Representative scale.** The performance fixture has 300 tasks in three
  levels (30 parents of 9 children each), 400 finish-to-start dependencies
  (including 10 dangling and 20 overlapping), and a 26-week visible range
  (182 days) with some tasks clipped. The first delivery supports about 500
  mounted rows; larger schedules need a virtualization design built on the
  [DataTable virtualization hooks](/specs/data-table-virtualization).
- **Complexity.** Row flattening, ID indexes, and connector geometry are O(n +
  m) per `tasks` or `dependencies` change, never per frame. DOM per row is
  constant: there are no per-day elements in rows; the day grid is a
  background.
- **Gesture cost.** A preview frame updates one bar, its row's Dates text, and
  its own connectors. Pointer moves are coalesced per animation frame.
- **Measurement.** Day width is read once at gesture activation, and the
  treegrid's scroll offset and position on screen once per frame during a
  gesture. There are no resize or scroll listeners outside a gesture.
- **Verification.** A Vitest benchmark covers the layout model at the
  representative scale, and a browser test asserts that a drag on the fixture
  emits one request and keeps the page scroll unchanged.

## Composition

- Reuses `@internationalized/date` and the internal calendar date math and
  `Intl` helpers used by `GhostCalendar`.
- Uses `GhostDialog` and `GhostDatePicker` for the Edit dates editor, and
  `GhostVisuallyHidden` for the status element.
- Uses `GhostTree`'s hierarchy rules (levels, expansion keys, RTL mirroring,
  focus to parent on collapse) but not its components: a `tree` cannot hold
  the Dates and Dependencies columns, so the chart renders a `treegrid`.
- Follows DataGrid's editing pattern: app-owned values, a single changed
  proposal, close-then-emit, app-controlled errors, and ID-based recovery.
- Does not use `GhostScrollArea`: the chart's container needs sticky columns
  and gesture-owned horizontal auto-scroll.
- **Shared planning-view behavior.** The behavior cases in the
  [test plan](#test-plan) (completion, cancellation, rejection, external change
  and removal mid-operation, edge scroll, touch hold, focus recovery) are
  written so another planning view, such as a future scheduler, can reuse
  them as scenarios. Each host keeps its own payload and snapping: Gantt
  snaps to calendar days.
- **Shared pointer drag session.** Listeners, the touch hold, pointer
  capture and edge auto-scroll come from the private
  [shared pointer drag session](/plans/pointer-drag-session), which
  `GhostScheduler` uses too, with the treegrid as its container on the
  horizontal axis. The chart keeps day-width and zone measurement, snapping
  and RTL, clamping, focus, previews, record checks and announcements.

## Worked fixture {#gantt-fixture}

The fixture is a release plan in LTR, `locale="en-US"`, `range` June 1–30,
2027, an app-owned details panel before the chart in page order, and
`selected` bound in `single` mode.

| Row     | Level | Schedule                      | Editable | Dependencies                          |
| ------- | ----- | ----------------------------- | -------- | ------------------------------------- |
| Release | 1     | Span June 1–10 (app-supplied) | no       | none                                  |
| Design  | 2     | Span June 1–3                 | yes      | Before Build starts                   |
| Build   | 2     | Span June 4–6                 | yes      | After Design; before Review           |
| Review  | 2     | One-day span June 7           | yes      | After Build; before Launch            |
| Launch  | 2     | Milestone June 9              | yes      | After Review; after missing task `qa` |
| Docs    | 1     | Unscheduled                   | yes      | none                                  |

Dependencies: `design-build`, `build-review`, `review-launch`, and
`qa-launch` (dangling), all `finish-to-start`.

## Traces {#gantt-traces}

### Successful move (pointer)

1. Focus is in the details panel. The planner presses Design's bar body and
   drags right. After 4 pixels the gesture activates and focus moves to
   Design's row. The bar previews June 2–4, then June 3–5; the Dates cell
   shows "June 3 to June 5, 3 days". Design now overlaps Build (June 4–6); both
   bars and the connector are drawn as previewed.
2. Release. The preview is removed and the chart emits once:
   `{ taskId: 'design', intent: 'move', proposed: { kind: 'span', start: 2027-06-03, finish: 2027-06-05 } }`.
3. The application saves and supplies Design June 3–5. It leaves Build at
   June 4–6. The chart announces "Design: June 3 to June 5." Focus stays on
   Design's row.

### Milestone shift

1. Focus on Launch reads "Launch, milestone, June 9 … After Review finishes
   (finish-to-start). After a missing task, qa, finishes (finish-to-start; not
   in this schedule)."
2. Keyboard: on Build, `Enter` opens "Edit dates: Build" with Start June 4 and
   Finish June 6. The planner sets Finish to June 8 and saves. The editor
   closes, focus returns to Build's row, and the chart emits
   `{ taskId: 'build', intent: 'change-finish', proposed: { kind: 'span', start: 2027-06-04, finish: 2027-06-08 } }`.
3. The application accepts and, by its own policy, moves Review to June 9 and
   Launch to June 11. The chart announces "Build: June 4 to June 8." The
   application calls `announce('Review and Launch moved. Launch is now June 11.')`.
   Launch's marker and connectors move; nothing else is announced.
4. Direct shift: pressing Launch's marker (now June 11), dragging it two days
   right, and releasing emits
   `{ taskId: 'launch', intent: 'move', proposed: { kind: 'milestone', date: 2027-06-13 } }`.
   A milestone never shows edges, so it cannot be resized.

### Rejected edit (touch)

1. The planner presses and holds Build's finish edge for 500 ms. The gesture
   activates; focus moves to Build's row. Dragging previews June 4–7, then
   June 4–8.
2. Release emits
   `{ taskId: 'build', intent: 'change-finish', proposed: { kind: 'span', start: 2027-06-04, finish: 2027-06-08 } }`,
   the same payload the editor produced above.
3. The application rejects: `tasks` is unchanged and it sets
   `{ taskId: 'build', message: 'Build not moved: the release freeze starts June 7.' }`.
   Build shows June 4–6 and the message; the message is announced once.
4. The planner can press `Enter` to open Edit dates (the message appears in
   the editor) or drag again. If the planner had moved focus to the details
   panel before the rejection arrived, focus stays there.

### Dangling dependency

Launch's description includes the missing `qa` endpoint as above; no
connector is drawn for it. When the application later adds a `qa` task, the
text names it and a connector appears, without an announcement. A link whose
other task is inside a collapsed parent keeps its text, adds "(hidden in
Release)", and draws no connector until the parent is expanded.

### Cancellation and changes during a gesture

- Dragging Design and pressing `Escape`: the bar returns to June 1–3, nothing
  is emitted, nothing is announced, and focus is on Design's row.
- While Design is being dragged, the application changes Design to June 2–4:
  the gesture cancels, "Design changed to June 2 to June 4. Move canceled." is
  announced, the bar shows June 2–4, and the later release emits nothing.
- While Design is being dragged, the application renames it or moves its row
  below Build: the gesture continues, and release emits one request for
  `design`.
- While Design is being dragged near the timeline's inline-end edge, the
  chart scrolls itself right and the preview extends; the page does not
  scroll. Moving away from the edge, releasing, or pressing `Escape` stops the
  scrolling.
- A touch swipe that starts on Design's bar and moves before 500 ms scrolls
  the chart and emits nothing.

### Selection and editing

1. Design is selected (`selected: ['design']`, Design's row has
   `aria-selected="true"`). `ArrowDown` moves focus to Build; selection is
   unchanged.
2. `Enter` on Build opens Edit dates; the planner sets June 6–8, then
   presses `Escape`. Nothing is emitted, Build shows June 4–6, focus returns
   to Build, and Design is still selected.
3. The planner proposes June 6–8 again (`intent: 'move'`). The application
   rejects with a reason. Build shows June 4–6, the reason is announced, and
   Design is still selected; focus is on Build.
4. `ArrowLeft` on Build moves focus to Release; `ArrowLeft` collapses Release.
   Design's row is hidden and `selected` is still `['design']`. `ArrowRight`
   expands Release, and Design's row is selected again.
5. With focus on Build, the application confirms deleting Design: it removes
   Design from `tasks` and `'design'` from `selected`. Build keeps focus;
   nothing is announced. In a variant where Design's row owned focus, the
   chart announces "Design is no longer shown." and focuses Build (the next visible
   row).
6. The edit in steps 2 and 3 used the same `{ taskId, intent, proposed }`
   request as every other path.

## Test plan

The fixture above is the shared mounted fixture for Vue and browser tests.
Browser tests press every documented key and assert real focus with
`toBeFocused()` and ARIA state.

**Framework-neutral unit tests (internal model).**

- Inclusive duration and day offsets for spans, one-day spans, milestones,
  clipped and out-of-range tasks, ranges that cross DST transitions, run under
  `TZ=America/Los_Angeles`, `TZ=Pacific/Kiritimati`, and `TZ=Pacific/Pago_Pago`.
- Intent derivation for every row of the intent table, including no request
  for identical dates.
- Snapping: rounding at half a day, RTL negation, resize clamping at one day,
  and scroll delta during auto-scroll.
- Range clamping: move offsets for a task inside the range, clipped at the
  start, clipped at the finish, longer than the range (no move target), and a
  milestone at a range boundary; the duration is preserved at every offset;
  clipped edges have no resize target.
- Hierarchy flattening with orphan and cyclic parents; dependency text for
  incoming, outgoing, hidden, unscheduled, and dangling endpoints;
  `otherHiddenIn` names the nearest visible collapsed ancestor (for example
  Release when both Release and a nested parent are collapsed) under
  controlled and uncontrolled expansion.

**Vue component tests.**

- Rendering of the fixture: levels, set sizes, expanded and selected state,
  Dates text, dependency text, `data-*` hooks, and no connector for `qa`.
- Supplied overlaps render without conflict state; parent spans render as
  supplied.
- `edit-request` is emitted once for changed edits and never for unchanged,
  canceled, interrupted, removed, or externally changed edits; editor and
  gesture payloads for the same dates are deep-equal.
- Editor: close-then-emit order, structural validation, refresh on external
  change with the `editorRefreshed` announcement (not `changedDuringEdit`),
  error display, removal, and becoming non-editable.
- Rejection and acceptance announcements, and the per-task outstanding
  request clearing rules.
- Rejected-then-accepted retry: Build is rejected with message E; the planner
  retries; the app accepts, supplying revised dates and removing E in one
  update. `scheduleUpdated` is announced, the row loses `data-invalid` and
  the message, and reopening Edit dates shows no error.
- Unchanged-error retry: Build is rejected with message E; the planner
  retries; the app rejects again with a new entry object carrying the same
  text E. The second rejection is announced and clears the retry's record, so
  a later app-initiated change to Build's dates is not announced as an
  acceptance. Keeping the same entry object is not treated as an answer.
- Out-of-order responses: propose Design, then Build; the app accepts Build
  first, then Design. Each acceptance announces its own task once. Repeat with
  Design rejected after Build is accepted, and with both resolved in one
  update (one combined message).
- Cancellation messages receive the gesture kind: an external date change and
  a read-only change during a start-edge and a finish-edge resize announce a
  resize, not a move.
- Every `messages` member overrides its rendered or announced text, including
  column headers, editor field labels, buttons, and validation errors.
- Selection by ID across collapse, filtering, and app-confirmed deletion;
  `v-model:expanded` keeps unknown IDs.
- Focus recovery order (next, previous, empty chart) when the removed row or
  its editor owned focus, and no focus move when focus was outside. Repeat
  with the focused task and the edited task filtered out of `tasks` by the
  application (not deleted): the announcement is `noLongerShown`, never a
  deletion message.
- Controlled `expanded` collapses Build's parent while Build's editor is open:
  the editor stays open; Save emits once for `build` and focus goes to the
  collapsed parent row; repeat with Cancel and `Escape` (no emission, same
  focus target); repeat with the parent expanded again before closing (focus
  returns to Build's row); repeat with the application then setting Build
  `editable: false` (the editor closes, nothing is emitted, and focus goes to
  the collapsed parent row, not the unmounted Build row). A gesture on a row
  hidden by a controlled collapse is canceled with `canceled` and emits
  nothing.
- Reorder and insertion mid-gesture keep the gesture on the same ID.
- Development warnings for missing name, duplicate IDs, bad parents, inverted
  spans and ranges, and missing `empty` slot.

**Browser tests (Playwright).**

- Every key in the keyboard table, in LTR and RTL, with `toBeFocused()`.
- At a narrow viewport, the horizontally scrolling surface is the named
  treegrid (axe `scrollable-region-focusable` passes) and the page does not
  scroll horizontally.
- Pointer move, start-edge and finish-edge resize, day snapping, and one
  request on release; click without movement focuses only.
- Touch: swipe before activation scrolls and emits nothing; hold on the body
  moves; hold on each edge resizes that edge; a second touch cancels.
- Edge auto-scroll: chart scroll and preview advance while page scroll stays
  fixed; scrolling stops on edge exit, release, and `Escape`.
- A page wider than the viewport, scrolled sideways during a move and during a
  resize, and the same in a scrolling ancestor and in RTL: with the pointer
  still, the bar or edge stays under it within half a day, and release
  requests the dates shown.
- External date change, title change, reorder, and removal during a gesture,
  each followed by release, asserting the request count, visible dates,
  announcement, and focus.
- External kind change while the editor is open, asserting focus with
  `toBeFocused()`: with focus in Build's Finish field, the application
  changes Build to a milestone and focus moves to the Date field; with focus
  in Launch's Date field, the application changes Launch to a span and focus
  moves to the Start field. Both announce `editorRefreshed`, keep the editor
  open, and emit nothing. With focus on Save, the same changes leave focus on
  Save.
- Rejected drop: authoritative dates, visible and announced reason, Edit dates
  and a second drag available, and a late rejection leaving focus outside.
- Axe with the editor open and closed, and with an error shown.

**Accessibility and AT.** Screen-reader checks (NVDA with Firefox, VoiceOver
with Safari) of row reading, dependency descriptions, and announcements
before the manifest becomes `stable`.

**Type tests.** `GanttDependency['type']` accepts only the four named types;
`GanttSchedule` narrows by `kind`; `GanttEditRequest['proposed']` excludes
unscheduled; `edit-request` handler and slot props are inferred; `range` and
`tasks` are required.

**SSR tests.** Server markup is identical across `TZ` values and to the
hydrated client; no editor, preview, or announcement renders on the server;
hydration does not move focus.

## Documentation plan

- Canonical spec at `docs/components/gantt-spec.md` and a public guide at
  `docs/components/gantt.md` with generated API tables.
- Executable examples under `examples/gantt/`: a read-only release plan with a
  dangling dependency, and an editable plan demonstrating acceptance,
  rejection with a reason, and app-applied downstream changes through
  `announce()`.
- Guide sections: the date model and inclusive finish, why the chart proposes
  and the app schedules, wiring an edit request to a save, rejection with
  `taskErrors`, selection ownership, and accessibility notes (row reading,
  Edit dates as the keyboard path).
- A playground section exercising hierarchy, gestures, RTL, and external
  updates during a gesture.

## Compatibility and release impact

- New additive exports in `@ghostvue/vue`, released as `experimental` with a
  minor Changeset when implemented. This specification changes no existing
  component.
- **Room for later work.** `GanttSchedule`, `GanttDependencyType`, and
  `GanttEditIntent` are unions so that timed schedules, other dependency
  types, and new intents can be added. Adding a union member is a
  type-level change for exhaustive consumer `switch` statements; the guide
  will say so, and such additions ship with a Changeset noting it.
- A scheduling engine can consume `GanttEditRequest` as-is and return revised
  `tasks`, so it does not require a chart API change.
- **Package boundary.** All code lives in `@ghostvue/vue`; no new package and
  no new runtime dependency. The opt-in recipe stylesheet lives in
  `@ghostvue/themes` ([themed recipe amendment](#gantt-themed-recipe-amendment)).

## Implementation gate {#gantt-implementation-gate}

Implementation proceeds in two dependent pieces of work, both waiting for
this specification to be merged on `master` with `specStatus: approved`,
`approval.evidence`, and no blocking `unresolvedQuestions`:

1. **Timeline and Edit dates.** Read-only rendering, hierarchy, dependencies,
   the Edit dates editor, the `edit-request` contract, selection, focus
   recovery, and their tests, docs, example, manifest, and Changeset.
2. **Bar dragging and edge resizing.** Gestures, snapping, auto-scroll, touch,
   and the browser evidence in the test plan. It waits for the first piece
   because that piece owns the shared edit request.

The dependent implementation work is tracked outside the public issue queue,
so this change adds no `implementationGates` entry to
`.github/release-scope.json`; this section is the gate record.

## Open architectural questions

**Resolved 2026-12-04.** The maintainer approved each decision below as
written in [PR #767](https://github.com/zprue743/ghostvue/pull/767). The
alternatives stay listed as the record of what was considered.

### Decisions for review {#gantt-decisions}

1. **D1: Row-only focus in a `treegrid`.** Rows are the focus unit; cells are
   not separately focusable, and `ArrowRight` / `ArrowLeft` operate the
   hierarchy as in a tree. Alternative: cell focus with APG treegrid
   row-to-cell movement, which would add keys and a cell contract the chart
   does not need yet.
2. **D2: Close, then emit.** Save closes the editor and returns focus to the
   row before emitting, as DataGrid does. Alternative: keep the editor open
   until the app accepts or rejects, which needs a pending state and a
   timeout.
3. **D3: Refresh an open editor on external change.** The draft resets to the
   new dates with a notice, instead of closing the editor.
4. **D4: Derived intents.** `move`, `change-start`, `change-finish`,
   `change-dates` (both boundaries, new duration, editor only), and
   `schedule` (an unscheduled task gets dates, editor only).
5. **D5: No announcement on emission.** Only the outcome (acceptance or
   rejection) is announced; applications announce pending state if they show
   it.
6. **D6: Controlled-only selection.** Selection exists only when `selected`
   is bound, so the application decides when a deletion is confirmed. Narrowed on
   2026-12-25: [`defaultSelected`](#gantt-additions-small) also turns it on.
7. **D7: Touch hold of 500 ms and 8-pixel slop**, fixed in the first delivery.
8. **D8: Internal composable.** Only `GhostGantt` and its types are exported;
   a `useGhostGantt` escape hatch waits for a demonstrated need.

## Themed recipe stylesheet amendment (approved) {#gantt-themed-recipe-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-06; target 0.6.0.** The maintainer chose
> an opt-in recipe stylesheet in `@ghostvue/themes` for each headless
> composite (Gantt, board and query builder) rather than themed wrapper
> components, and chose the Gantt to ship first because it is the least
> usable without consumer CSS. This narrows the
> [non-goal](#non-goals): there is still no themed `GhostGantt` component,
> but there is a themed recipe for the headless one. Nothing in the approved
> public API above changes.

App builders on 0.5.0 reported that on a page themed with `@ghostvue/themes`,
the chart renders without bars or grid lines until the app copies about 250
lines of consumer CSS from the guide and retypes it onto theme tokens. The
recipe replaces that copy.

### Contract {#gantt-recipe-contract}

- **File.** Source `packages/themes/src/ghost-gantt.css`, published as
  `@ghostvue/themes/recipes/gantt.css`. It is opt-in: it is not concatenated
  into `default.css` and the all-in `@ghostvue/themes` import does not load
  it, so apps that already style the chart see no change until they import
  it. It needs a palette and `base.css`, as every recipe does.
- **Opt-in build path.** `copy-css.mjs` already publishes every
  `src/ghost-*.css` file to `dist/recipes/`, and `default.css` is composed
  from `themesCssImports` in `packages/vue/registry/primitives.registry.json`.
  The Gantt recipe, which ships first, leaves its file out of
  `themesCssImports` and adds an explicit opt-in list that
  `themes-css-imports.test.ts` excludes from its every-recipe check. It also
  updates `docs/themes/default.md` ("Both paths use the same recipe files")
  and the `default.css` header ("every component recipe") to name the opt-in
  recipes. Later opt-in recipes (board, query builder, layout) add one entry
  to that list.
- **No new API.** No component, export, prop, slot, part or attribute is
  added. The recipe styles only the documented
  [styling hooks and state attributes](#rendering-and-customization) and the
  geometry variables, so internal wrapper nesting stays private.
- **Scope.** As in the other recipes, every selector starts at a theme scope
  (`.ghost-theme` or `.ghost-themed-scope`) followed by the root marker
  `[data-ghost-gantt]` that the root already renders; this amendment makes it
  a documented, stable hook. Outside a theme scope the recipe does nothing.
  The editor dialog portals out of the root, so its rules start at the theme
  scope followed by its `data-ghost-gantt-editor` hooks, and they apply only
  when the dialog portals into a theme scope (the theme host on `<html>` or
  `<body>`, or when `portalTo` names an element inside a theme scope).
- **Cascade.** Every rule sits in the `ghostvue-theme` layer and every
  complete selector is wrapped in `:where()`, as in the other recipes, so any
  consumer rule wins and an app's existing chart CSS keeps working when it
  adds the import.
- **Tokens.** Colors read semantic tokens only, so color modes and every
  `defineTheme` palette apply without mode branches. Sizes read `space.*`,
  `radius.*` and `control.size.*`, so `data-ghost-density` changes the row
  height and spacing. Insets, borders and the sticky Task column use logical
  properties so `dir="rtl"` mirrors. Under `forced-colors: active`, bars,
  milestones, connectors, the today line and the selected and invalid states
  stay distinguishable without relying on fill color.
- **Geometry defaults.** The component never sets
  `--ghost-gantt-day-width` or `--ghost-gantt-row-height`; they are the
  app's. The recipe reads them as `var(--ghost-gantt-day-width, <density or
scale default>)` and `var(--ghost-gantt-row-height, <density default>)` and never
  declares them, so a value the app sets on the root or any ancestor wins.
  (Updated 2026-12-24, additive: the recipe reads one more input the same way,
  `--ghost-gantt-task-width`, the inline size of the Task column as a CSS
  length. One input serves both layouts. Unset, the column stays `10rem`, or
  `8rem` in the narrow layout. Set, the wide layout uses the value as is, and
  the narrow layout caps it at half the chart's inline size or `8rem`,
  whichever is larger, because the column is sticky there and a width chosen
  for a wide page would otherwise cover the timeline on a phone. The list
  width, the today line and the connectors follow the column in both layouts,
  in `dir="rtl"` and in print. The [print preview](#gantt-print-preview) sets
  its own `10rem`, so L stays 37rem.)
- **Every state is visible.** `data-selected`, `data-state="previewing"`,
  `data-invalid`, `data-clipped-start`, `data-clipped-finish`,
  `data-dangling`, `data-kind` (milestone and summary rows), the `today`
  part, focus-visible rows and the `error` part each get a treatment that
  does not depend on color alone.
- **Narrow layouts.** The recipe implements the
  [narrow layout](#rendering-and-customization) behavior with a container
  query: below the threshold the Dates and Dependencies columns are visually
  collapsed but stay in the accessibility tree, the Task column stays sticky
  and the timeline scrolls inside the treegrid. Edge targets keep at least
  24×24 CSS pixels and grow under `pointer: coarse`.
- **Built-in controls.** The **Edit dates** button, the editor's buttons and
  its dialog are themed by the standalone recipe classes those controls carry
  (separate prerequisite work), so `gantt.css` does not restyle buttons,
  inputs or dialogs and stays consistent with the rest of the app.
  (Updated 2026-12-07: that prerequisite has landed. Edit dates is a
  `ghost-button` with `data-tone="neutral"` and `data-size="sm"`, Save the
  default solid `ghost-button`, Cancel a neutral one, and the editor's
  headless dialog parts carry `ghost-dialog-overlay` and
  `ghost-dialog-content` beside the `data-ghost-gantt-editor` hooks.)
  (Updated 2026-12-24, additive: `gantt.css` paints each row's Edit dates
  as a neutral outline button, with a transparent fill, the
  `action.neutral.border` border and `action.neutral.bg` text, set only
  through the button recipe's zero-specificity `--ghost-button-*` inputs, so
  per-row controls never outweigh the page's primary action while Save stays
  solid and a consumer rule still wins.)
  (Updated 2026-12-30, additive: the editor's Cancel has the same outline
  look.)
- **Motion.** Preview and drop transitions read the motion tokens and stop
  under `prefers-reduced-motion: reduce`.

### Evidence {#gantt-recipe-evidence}

- Visual reference tests of the release plan fixture with the recipe at each
  density, in light and dark, at 1280 and 390 CSS pixels, in `dir="rtl"` and
  under forced colors, with a selected row, a previewing drag, an invalid
  edit, a clipped bar, a dangling dependency and a milestone in view.
- An axe scan of the themed chart and the open editor, and a contrast check
  on bar labels against their fills in every flagship palette.
- A test that a consumer rule with a single class selector overrides a
  recipe declaration.
- A bundle budget entry for `recipes/gantt.css`, and a minor Changeset for
  `@ghostvue/themes`.
- Docs: the guide leads its styling section with the import, the release
  plan example uses the recipe instead of its own CSS, and the consumer CSS
  stays documented as the path for apps that do not use `@ghostvue/themes`.
  The guide's [Not in this release](/components/gantt#not-yet) line changes
  when the recipe ships.

## Print amendment (approved) {#gantt-print-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-13; target 0.6.0.** This amendment adds
> an `@media print` block to the opt-in Gantt recipe and specifies an
> instance-per-sheet print preview as a docs recipe, following
> recommendation 3 of the
> [CSV and print exploration](/plans/csv-export-and-print#recommendation).
> Proposed in [#848](https://github.com/zprue743/ghostvue/pull/848); the
> independent review's changes were applied in
> [#851](https://github.com/zprue743/ghostvue/pull/851) (row window
> clipping, paint order, preview inputs, paper and page fit); approval
> recorded in [#852](https://github.com/zprue743/ghostvue/pull/852). This section's contract applies, the decisions
> [PR1–PR7](#gantt-print-decisions) are approved, and the two row-window
> variables join the [geometry variables](#rendering-and-customization).
> The recipe gains its print rules in a separate implementation change. No
> `@ghostvue/vue` API changes.

A planner prints a timeline to bring to a review or to pin up. Today a
themed chart prints as it scrolls on screen: the treegrid keeps
`overflow: auto` and its sticky header and Task column, every row prints its
**Edit dates** button, and a timeline wider than the paper is cut at the
inline end. Browsers also leave out background colors unless the reader
turns on background graphics, and every bar and milestone in the recipe is a
fill, so the bars disappear from the paper (see [Evidence](#gantt-print-evidence)).

The exploration's fixed decisions 4 to 6 are inputs here, not reopened: the
preview opens with the visible dates preselected and the reader can change
the range; a range too wide for one sheet splits at date boundaries, with
task names and date headings repeated on each sheet; print includes every
row of the filtered view in its current order, respects collapsed groups
and includes rows outside the scroll viewport.

**Why an amendment here.** The print block changes the recipe contract in
[Themed recipe stylesheet amendment](#gantt-recipe-contract), so it belongs
beside it. A separate `docs/components/*-spec.md` is not an option:
`pnpm specs:check` validates each one as a component specification.

Out of scope: a print preview component, a range-picker API, any change to
`GhostGantt` markup, props, slots or types, a CSV export of the chart, a
shared preparation step with DataTable CSV (exploration recommendation 1),
and print rules for any other recipe.

### Print block {#gantt-print-block}

The block ships in `packages/themes/src/ghost-gantt.css` (published as
`@ghostvue/themes/recipes/gantt.css`), so it reaches only apps that opted
into the recipe. Scope and cascade are the recipe's: every rule sits in the
`ghostvue-theme` layer under `@media print`, inside the existing root rule
(it needs the private `--_ghost-gantt-*` variables), starts at a theme scope
and the `[data-ghost-gantt]` root, and is wrapped in `:where()`, so any
consumer rule wins.

Because consumer rules win, the block cannot lift a block-size cap the app
sets on the treegrid or the root: an unlayered `max-block-size` still applies
in print, where the treegrid no longer scrolls, so rows past the cap are
clipped. An app that caps the chart's height scopes that rule to
`@media screen`; the guide says so.

**What the theme print defaults already do, and the block leaves alone.**
Every host gets the [theme print defaults](../themes/default.md#print): the
light palette unless `data-ghost-mode` is set, shadow tokens at zero, and
open overlays hidden. The Edit dates dialog carries `ghost-dialog-overlay`
and `ghost-dialog-content`, so an open editor is already hidden in print.
The block adds no color, palette or shadow value of its own; the hover
reset below reuses the cells' resting `--ghost-surface-bg`.

**What the block overrides in the opt-in sheet:**

| Screen declaration (recipe)                                | Print                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Treegrid `overflow: auto`, `max-inline-size: 100%`         | `overflow: clip` (not a scroll container), `max-inline-size: none`, `inline-size: max-content`, so it is as wide as its rows. The page box clips a timeline wider than the paper. With no [row window](#gantt-print-window) its block size is `auto`, so nothing is clipped.                                                                                                                                             |
| Header row `position: sticky` (block start)                | `position: relative` at the top of the treegrid. It stays positioned with its `z-index`, so it paints above shifted rows (see [Row window](#gantt-print-window)).                                                                                                                                                                                                                                                        |
| Task column cells `position: sticky` (inline start)        | `position: relative`, keeping their `z-index` above the timeline cells.                                                                                                                                                                                                                                                                                                                                                  |
| Row height fallback: one small control plus two text lines | Two text lines only: `calc(2.25rem + 2 * var(--ghost-space-inset-xs))`, because the button is hidden. A `--ghost-gantt-row-height` the app sets still wins. A row that also shows a task error line (about 38px of text) is cut by about 2px on the live chart; the preview passes no `taskErrors`.                                                                                                                      |
| `edit-button`, `start-edge`, `finish-edge` displayed       | `display: none`. They are controls, and an edge grip has no meaning on paper. The expand toggle and the `error` part stay: the triangle shows collapsed state.                                                                                                                                                                                                                                                           |
| Fills print only with background graphics on               | `print-color-adjust: exact` set on the treegrid (the property is inherited, so it reaches `bar`, the `milestone` diamond, and the header and row cells: the day grid and the header's muted band). No `-webkit-` prefix is added. The header's printed background is also what hides the row shifted beneath it in a [row window](#gantt-print-window).                                                                  |
| Row `:hover` tint and `:focus-visible` ring                | `[data-part='row']:hover:not([data-selected]) > *` gets `background-color: var(--ghost-surface-bg)` (the cells' resting value), and `[data-part='row']:focus-visible::after` gets `content: none`, so a hover or focus left over from the screen does not print. The treegrid's own `:focus-visible` outline is not reset. The selected tint and an in-progress drag preview are kept; the preview passes no `selected`. |

The root gets no break rule. A `break-inside: avoid` on the root moves a
chart taller than a page to a fresh page and leaves the content before it
alone on the first page, so page breaks are the job of the preview's page
wrappers (see [Print preview recipe](#gantt-print-preview)).

Rows get no `break-inside: avoid`. The today line and connectors are laid
out in whole rows from the header (the recipe's `--_ghost-gantt-row`
arithmetic). A row pushed to the next page would open a gap that the layer
does not know about, and every connector below it would point at the wrong
row. So a chart printed straight from the page (without the preview) prints
every display row, the header once at the top, and may cut a row at a page
edge. Repeated headings come from the preview's [row window](#gantt-print-window).

With `print-color-adjust: exact`, bar labels keep the
`--ghost-action-primary-fg` on `--ghost-action-primary-bg` pair whose
contrast the recipe evidence already checks in every flagship palette, and
the dashed clipped ends keep their `--ghost-surface-bg` stroke against the
fill. `forced-colors` does not apply to print, so the forced-colors rules are
unchanged.

### Row window {#gantt-print-window}

Two new custom properties let one chart print a slice of its display rows
under its own header. They follow the geometry variables: the app sets them
on the root or an ancestor, and neither the component nor the recipe ever
declares them.

| Property                     | Meaning                                                                        | Unset                        |
| ---------------------------- | ------------------------------------------------------------------------------ | ---------------------------- |
| `--ghost-gantt-window-start` | Zero-based index of the first display row on this page.                        | `0`                          |
| `--ghost-gantt-window-rows`  | Number of display rows on this page, starting at `--ghost-gantt-window-start`. | No window: every row prints. |

They take effect only under `@media print`. When `--ghost-gantt-window-rows`
is set:

- The treegrid's block size is the header plus `window-rows` rows plus its
  block borders, and it clips its content with the `overflow: clip` the
  print block always sets (no `clip-path`). A windowed chart is sized to fit
  one page and must not fragment; rows outside the window must not create
  pages. (`clip-path` clips paint only: the rows stay in flow, overflow the
  treegrid and are fragmented onto later pages. In review, a three-page
  windowed sheet printed on eight pages with rows missing.)
- Rows move up by `window-start` rows with `inset-block-start` (they are
  already `position: relative`). The offset must not create a stacking
  context, so rows get no `translate` or `transform`: that would trap the
  bars (`z-index: 1`) and Task cells (`z-index: 2`) inside each row, and the
  today line and connectors, later in the DOM, would paint over them,
  reversing the recipe's "bars paint over connectors" order. The `today` and
  `connector` parts, which are already positioned stacking contexts, move by
  the same amount with `translate`.
- The header does not move and paints over anything that moved under it,
  because its cells print their background. The row just before the window
  sits under the header: it is not visible, but its text stays in a PDF's
  text layer. The private layer wrapper is not transformed: a transform
  there would make it the containing block of the today line and connectors
  and move them off the rows.
- A connector to a row outside the window is cut at the window's edge. The
  Dependencies cell still names the other task, so no link is lost.

When `--ghost-gantt-window-rows` is unset, the size calculation is invalid
at computed-value time and falls back to `auto`, and the shift is zero, so a
chart without a window prints in full.

### Print preview recipe {#gantt-print-preview}

The preview is app code shown in the guide and in an executable example; it
adds no component. It reuses `GhostGantt` for every printed page, so the
rows, collapse, order, clipping and headings come from the chart itself.

1. **Inputs.** The same `tasks`, `dependencies`, `expanded`, `today`,
   `locale`, `dir` and `messages` as the chart on screen, the same `#task`,
   `#bar` and `#empty` slot content, and the chart's accessible name with
   the sheet and page added. `expanded` is available only when the app
   controls it, so the app binds `v-model:expanded` on the screen chart (or
   tracks `update:expanded`). Preview charts receive `:expanded` with no
   update handler, so their toggles do nothing. `selected` and `taskErrors` are not passed:
   paper shows the schedule, not the current edit. Tasks are passed as
   read-only copies (`{ ...task, editable: false }`), so the on-screen
   preview offers no gestures or Edit dates buttons whose requests nobody
   handles.
2. **Range.** The preview opens with the chart's current `range`. The reader
   changes the start and finish in two date fields. A range wider than the
   screen range needs no second data request: `tasks` is the app's filtered
   list, not a window of dates, and a task with no dates in a range still
   renders its row. An app that loads tasks by visible dates must load the
   new range first; the guide says so.
3. **Paper.** The reader picks Letter or A4. The preview swaps one
   `<style>` element containing
   `@page { size: letter landscape; margin: 0.5in }` or
   `@page { size: A4 landscape; margin: 0.5in }` (custom properties do not
   work in `@page`). The page content box is W × H CSS pixels (96 per inch):
   960 × 720 for Letter, and 1026 × 697 (rounded down) for A4. Browsers that
   ignore `@page` `size` (WebKit) or shrink to fit by default (Firefox) take
   paper and orientation from the print dialog, so the preview tells the
   reader to pick landscape and the same paper there. Each page wrapper has
   `block-size` H, `break-inside: avoid` and `overflow: clip`, so a small
   mismatch cuts content at the page's end instead of adding a sheet
   (Letter leaves only 10px of slack in the worked example).
4. **Sheets.** The preview's root is at least 40rem wide, so the recipe's
   narrow layout (`@container ghost-gantt (inline-size < 40rem)`, which
   drops the Dates and Dependencies columns) never applies to it; a live
   chart printed on narrower paper uses the narrow layout. The list columns
   take L = 37rem in print (the recipe's Task,
   Dates and Dependencies widths, which density does not change). The
   timeline width is T = W − L − 2 (the treegrid's two hairline inline
   borders). With a
   minimum day width of 6px, a sheet holds at most C = ⌊T / 6⌋ days. The
   preview walks the range a calendar month at a time (the first and last
   months count only their days in range) and adds whole months to a sheet
   while the sheet stays within C days. A month longer than C on its own is
   split into runs of ⌊C / 7⌋ whole weeks, counted from that month's first
   day in range; a run is at least one week (max(1, ⌊C / 7⌋) weeks). The
   last run of a split month closes its sheet, and the next month starts a
   new one. That split is unreachable on Letter and A4 (C ≥ 61 > 31); it
   exists for narrower paper or a larger minimum day width.
5. **Day width.** One day width for every sheet, D = T ÷ (days in the
   longest sheet), rounded down to 0.01px and capped at 2.5rem, is set as
   `--ghost-gantt-day-width` on each page. One scale on every sheet keeps
   bar lengths comparable across sheets. Day numbers need about 1rem, so
   when D is below 16px the preview's stylesheet hides `[data-gantt-day]`
   (the hook the guide's consumer CSS already uses). Month labels, the day
   grid and the Dates column still carry the dates.
6. **Rows per page.** The preview sets `--ghost-gantt-row-height` on the
   printed pages (always 3.25rem, whatever the density, unless the app sets
   its own `--ghost-gantt-row-height`, which the preview then uses for R),
   measures the header's block size from the first sheet
   chart of the preview's screen view (the print block does not change it),
   and reserves 2rem for the page caption. Rows per page is
   R = max(1, ⌊(H − caption − header − 2) / row⌋). The display row count N
   is the number of display rows in that chart (every display row is
   mounted, and every sheet shows the same rows); the empty-state row, which
   also carries `data-part="row"`, does not count. Each sheet has
   P = max(1, ⌈N / R⌉) pages. Page p (from 0) of a sheet sets
   `--ghost-gantt-window-start` to p × R and `--ghost-gantt-window-rows` to
   min(R, N − p × R). When the chart has no tasks (N = 0), the single page
   sets no window, so the empty row prints.
7. **Pages.** One `GhostGantt` per sheet and page, in sheet order, then page
   order. Each page is a wrapper with a one-line caption (title, sheet date
   range, "sheet s of S, page p of P") and `break-before: page` from the
   second page on. The printed pages live in a container shown only in
   print. On screen the preview shows one chart per sheet with its page
   count, so assistive technology meets each sheet once and no clipped row
   can take focus. The print container (class `gantt-print-pages`) is a
   direct child of `<body>`, and under `@media print` the preview's
   stylesheet sets `display: none` on `body > :not(.gantt-print-pages)`,
   which hides the preview's screen content and the app's own chrome. The
   rule applies only while the preview is open: it lives in the `<style>`
   element the preview mounts (with the `@page` rule), or is written
   `body:has(> .gantt-print-pages) > :not(.gantt-print-pages)`. With the
   preview closed, nothing is hidden and the live chart prints (PR7).
8. **Not inside an overlay, inside the theme.** The theme print defaults
   hide open dialogs and drawers, so the printed pages must not render
   inside one. The preview may be a route or a panel, but its print
   container is always teleported to `<body>` (step 7). Every recipe rule starts at a theme scope and tokens come
   only from a theme host, so the print container must sit inside the same
   theme host as the chart and carry the same `data-ghost-density`,
   `data-ghost-mode` and geometry variables: when it is teleported to
   `<body>`, the theme host is `<html>` or `<body>`, or the container
   repeats the host's class and attributes.
9. **Print button.** It calls `window.print()` after the next render. The
   paged charts are mounted only while the preview is open, so the cost of
   P × N mounted rows is paid only there. Printing from the browser outside
   the preview prints the live chart through the print block, without
   repeated headings.

### Worked example {#gantt-print-example}

The print trace of the
[exploration](/plans/csv-export-and-print):
on screen the visible week is March 8–14. In the preview the reader changes
the range to April 1–June 30. Forty tasks match the app's filter; one
collapsed parent leaves N = 30 display rows, 12 of which fit in the screen
viewport. Design runs April 5–23, Build May 24–June 11 and Review June
14–18. Letter, landscape, comfortable density, 16px root font size.

| Quantity       | Value                                                                                                    |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| Content box    | W = 960, H = 720                                                                                         |
| Timeline width | T = 960 − 592 − 2 = 366                                                                                  |
| Days per sheet | C = ⌊366 / 6⌋ = 61                                                                                       |
| Sheets         | April + May = 61 days fit; adding June (91) does not. Sheet 1: April 1–May 31. Sheet 2: June 1–30.       |
| Day width      | D = 366 / 61 = 6px on both sheets; day numbers hidden                                                    |
| Rows per page  | Header 52px, row 52px, caption 32px: R = ⌊(720 − 32 − 52 − 2) / 52⌋ = 12                                 |
| Row windows    | Rows 0–11, 12–23, 24–29                                                                                  |
| Pages          | 2 sheets × 3 pages = 6, each with the Task, Dates and Dependencies headings and the sheet's month labels |

Bars, from `layoutBar` on each sheet's `range`:

| Task   | Sheet 1 (April 1–May 31)                                            | Sheet 2 (June 1–30)                                                  | Dates cell (both sheets)     |
| ------ | ------------------------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------- |
| Design | Offset 4, 19 days (114px)                                           | No bar; row prints                                                   | April 5 to April 23, 19 days |
| Build  | Offset 53, 8 days (48px), `data-clipped-finish`: square, dashed end | Offset 0, 11 days (66px), `data-clipped-start`: square, dashed start | May 24 to June 11, 19 days   |
| Review | No bar; row prints                                                  | Offset 13, 5 days (30px)                                             | June 14 to June 18, 5 days   |

Fixture data the tests rely on: `today` is fixed at May 12 for the preview
fixture, so sheet 1 has a today line and sheet 2 has none. Dependencies
include (a) one link from a row in 12–23 to a later row in 12–23, both with
bars on sheet 1, (b) one link from a row in 0–11 to a row in 12–23 (cut at
the window edge), and (c) one backward link inside rows 0–11 on sheet 1,
where the successor starts before the predecessor finishes. Task titles are
unique and none is a prefix of another.

Build's two dashed segments and its full dates in both Dates cells tie the
sheets together. The ten tasks under the collapsed parent appear on no page,
and its toggle prints collapsed. On A4 the same range gives
C = ⌊(1026 − 594) / 6⌋ = 72, the same two sheets, D = 7.08px and
R = ⌊(697 − 86) / 52⌋ = 11, so pages of 11, 11 and 8 rows.

### Evidence gathered for this proposal {#gantt-print-evidence}

Chromium only, on the recipe fixture (`apps/playground/gantt-recipe.html`,
comfortable, 1280px viewport), with `page.emulateMedia({ media: 'print' })`
and `page.pdf()` on Letter landscape with 0.5in margins:

- **Recipe as shipped.** The treegrid's computed `overflow` stays `auto`,
  the header stays `sticky`, and all six Edit dates buttons are displayed.
  In the PDF, bar and milestone fills are gone, so bars show only as faded
  labels, and the timeline is cut after June 25.
- **Prototype print block** (first prototype, with `overflow: visible`;
  superseded by the review runs below; injected as a stylesheet).
  Bars, milestones, the day grid and the header band print. Rows are 52px
  (the two-line fallback). Dependencies text longer than two lines is cut at
  the row's edge, as on screen.
- **Prototype row window** (first prototype, with `clip-path` and
  `translate`; superseded by the review runs below;
  `--ghost-gantt-window-start: 2`, `--ghost-gantt-window-rows: 3`). The page
  shows the header, then Design, Build and Review. Bars, the today line and
  connectors line up with their rows; Discovery is clipped above the
  treegrid and Release sits under the header. The first
  attempt also translated the private layer wrapper, which made it the
  containing block of the today line and connectors and moved them about
  250px down: the reason the contract above moves only the parts.

Gathered in review (Chromium, a static 30-row chart built from the
generated tokens, `base.css` and `ghost-gantt.css`, `page.pdf()` on Letter
landscape with 0.5in margins):

- **Multi-page window.** Three page wrappers with windows 0/12, 12/12 and
  24/6. With `clip-path: inset(0)` the PDF had eight pages and rows were
  missing. With `overflow: clip` on the treegrid it had exactly three, and
  each page showed its window's rows under the header.
- **Paint order.** With `translate` on rows, a connector strikes through a
  bar label; with `inset-block-start` it passes behind the bar.
- **Live chart, no window, `overflow: clip`.** The 30 rows fragment over
  pages with rows cut at the page edge and connectors aligned. With
  `break-inside: avoid` on the root, the first page held only the content
  before the chart, which is why the root has no break rule.

Not run: Firefox and WebKit print layout, and the preview recipe itself.
These are in the [test plan](#gantt-print-tests).

### Test plan {#gantt-print-tests}

A new fixture `apps/playground/gantt-print.html` renders the worked example
through the preview recipe with `@ghostvue/themes/recipes/gantt.css` and no
other consumer CSS except a `@media screen` cap of the treegrid at 12 rows.
`tests/e2e/gantt-print.spec.ts`, under
`page.emulateMedia({ media: 'print' })` in Chromium, Firefox and WebKit
unless noted. Page-count and PDF assertions are Chromium only.

1. **Live chart, no window.** The preview is closed. With the chart capped
   to 12 rows on screen (the `@media screen` rule), print shows all 30:
   every row has a non-empty box inside the treegrid's border box. The
   treegrid is not a scroll container, the header and Task cells are not
   sticky, the treegrid's computed `overflow` is `clip`, and `edit-button`,
   `start-edge` and `finish-edge` have `display: none`. With a row hovered
   and focused before print emulation, its cells compute the resting
   background and its `::after` has `content: none`.
2. **Fills.** With `colorScheme: 'dark'` emulated and no `data-ghost-mode`,
   a bar's computed `print-color-adjust` is `exact` and its background is
   the light palette's `--ghost-action-primary-bg`.
3. **Row height.** The print row height is `2.25rem + 2 × inset-xs` at each
   density, and an app's `--ghost-gantt-row-height` wins.
4. **Window.** On sheet 1, with start 12 and rows 12, the treegrid's block size is the
   header plus 12 rows plus borders. The element at the first row slot is
   row 12, at the last slot row 23. For a link to a later row, the
   connector's top edge is at its predecessor's row center after the shift.
   The today line's box top is at or above the header's bottom edge and its
   bottom at or below the last window row's bottom. Rows compute
   `translate: none`, `transform: none` and `z-index: auto` (a row creates
   no stacking context), and the today and connector parts compute a
   `translate` of minus `window-start` rows. The snapshot of page 1 in
   test 11 includes the backward link, whose run crosses its predecessor's
   bar and must be hidden by it. (Connectors have `pointer-events: none`,
   so `elementsFromPoint` cannot check paint order.)
5. **Preview pages.** Six page wrappers in sheet, then page order; pages 2–6
   compute `break-before: page`. Each has a header row; sheet 1 shows the
   month labels April and May, sheet 2 shows June. Build's bar is 48px wide
   with `data-clipped-finish` on sheet 1 and 66px with `data-clipped-start`
   on sheet 2, and its Dates cell reads "May 24 to June 11, 19 days" on
   both. Design has no bar on sheet 2 and Review none on sheet 1. No child
   of the collapsed parent is on any page. `[data-gantt-day]` is hidden.
6. **Range helpers.** `tests/integration/gantt-print-preview-example.test.ts`
   mounts the example, sets the date fields and paper, and reads each
   sheet's caption range, `--ghost-gantt-day-width`, and each page's window
   variables, on Letter (C = 61) unless noted:
   - the worked example: April 1–May 31 and June 1–30, D = 6px, windows
     12/12/6; on A4, the same sheets, D = 7.08px, windows 11/11/8;
   - April 1–30: one sheet, D = 366 / 30 = 12.2px;
   - July 1–September 30 (92 days, month-aligned): July (31 days), then
     August–September (61 days), D = 6px;
   - April 15–June 30 (starting mid-month): April 15–May 31 (47 days), then
     June 1–30, D = ⌊366 / 47 × 100⌋ / 100 = 7.78px;
   - N = 0: P = 1 and no window.

   The whole-weeks split (step 4) is unreachable on both papers, so it
   stays a prose rule with no test.

7. **Paper (Chromium only).** `page.pdf({ preferCSSPageSize: true })` on
   Letter produces six pages, counted from the PDF's page objects (no PDF
   text reader is added). Under print emulation, in each page wrapper the
   rows whose box intersects the treegrid's padding box below the header's
   bottom edge are exactly the window's rows (0–11, 12–23 or 24–29).
8. **Theme print defaults still hold.** With the preview closed and the
   live chart's editor open, print hides the editor (`ghost-dialog-*`).
   With the preview open, its print container is not inside any
   `ghost-dialog-*` element.
9. **Cascade.** A single-class consumer rule overrides the print row height
   and the window size.
10. **Screen preview.** axe passes on the preview with one chart per sheet;
    the print container is `display: none` on screen.
11. **Snapshots.** Linux container snapshots (`pnpm test:visual:docker`) of
    pages 1 and 4 in print, and of page 1 with `dir="rtl"`.

### Decisions (approved) {#gantt-print-decisions}

1. **PR1: Print rules in the opt-in recipe.** They ship in `gantt.css`, not
   in the theme print defaults, because they style chart parts.
2. **PR2: Repeated headings from one chart per page with a row window**
   that clips with `overflow: clip` and shifts rows with
   `inset-block-start`, never `clip-path` or a transform on rows.
   Alternatives: CSS table semantics (`display: table-header-group`) would
   need table markup, but rows are grid containers with a separate, private
   connector layer. `break-inside: avoid` on rows misaligns connectors and
   the today line. Passing each page a slice of `tasks` loses parents
   (children render at the root) and makes links to other pages dangling.
3. **PR3: Two recipe custom properties**, `--ghost-gantt-window-start` and
   `--ghost-gantt-window-rows`, active only in print. This is new public
   surface in `@ghostvue/themes`, not in `@ghostvue/vue`.
4. **PR4: Six-pixel minimum day width, one day width for all sheets, split
   at months, then whole weeks.** This is what makes two months fit on a
   Letter sheet next to the 37rem list. Alternative: a 1rem minimum keeps day
   numbers but fits 22 days on Letter, so the worked example would take six
   sheets of three weeks or less. Accepted consequence: on Letter C = 61, so
   two consecutive 31-day months (July and August, December and January)
   never share a sheet, and July 1–September 30 prints as July, then
   August–September.
5. **PR5: Paged charts only in print.** On screen the preview shows one chart
   per sheet. Alternative: an on-screen paged preview, whose duplicated and
   clipped rows would need `inert` and an accessible summary in their place.
6. **PR6: A wider range needs no second request** unless the app loads tasks
   by date.
7. **PR7: Printing the live chart** prints every row with one header and may
   cut a row at a page edge. Only the preview repeats headings.

### Compatibility and release impact {#gantt-print-compatibility}

- `@ghostvue/themes`: a minor Changeset. Apps that import the recipe print
  differently: no Edit dates buttons or edge grips, no scrolling or sticky
  cells, fills always print, and print rows are shorter when the app sets no
  row height. Consumer rules still win, including a block-size cap on the
  treegrid or root, which the app now scopes to `@media screen` to print
  every row. With an explicit `data-ghost-mode="dark"`, every cell now
  prints its dark background, because fills always print.
- `@ghostvue/vue`: no change to the API, markup, manifest or types.
- `recipes/gantt.css` grows, so its bundle budget entry
  (`scripts/bundle-size-budgets/`, 3200 B gzip today) is re-baselined
  with `pnpm size:write` in the implementation.
- Docs: a "Print a timeline" section in the [guide](/components/gantt), a
  `print-preview` executable example listed in the Gantt manifest, the two
  window variables in the guide's styling hooks, and a line in the
  [theme print defaults](../themes/default.md#print) that the Gantt recipe
  adds print rules and a row window, while other pagination stays the app's.
- The implementation is a separate change made against this amendment once
  it is approved.

## 0.9.0 additions (approved) {#gantt-additions}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-25.** Every addition
> is built. The text merged in
> [PR #1110](https://github.com/zprue743/ghostvue/pull/1110), after an independent
> review, is accepted as written, with decisions D9 to D13. Where it differs from the
> [non-goals](#non-goals), types, props and decisions above, this section applies.
> The text above changed with the build of each addition. This is design approval
> only and not merge approval of any implementation.

A product audit compared the
chart with full project planning tools. This section answers each gap. The
chart still draws the schedule the application supplies and asks for changes. It
does not become a scheduling engine.

### Answers {#gantt-additions-answers}

| Capability                                       | Answer                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Theme the date editor inside a nested scope      | **Fix.** Add [`portalTo`](#gantt-additions-small), as the board and scheduler have.                                                                                                                                                                                                            |
| Start with a selection, without a controlled ref | **Fix.** Add [`defaultSelected`](#gantt-additions-small), which the [shared conventions](../standards/public-api.md#convention-models) list as a gap.                                                                                                                                          |
| Zoom levels                                      | **Add** [`timeScale`](#gantt-additions-scale): day, week, month and quarter. No hours, because every date here is a calendar date; timed work belongs to [`GhostScheduler`](/specs/scheduler). No year scale: the quarter scale already names the years.                                       |
| All four dependency types, lead and lag          | **Add** [the types and `lagDays`](#gantt-additions-dependencies), as text and connectors.                                                                                                                                                                                                      |
| Non-working days                                 | **Add** [`isNonWorkingDay`](#gantt-additions-non-working): shading and working-day counts.                                                                                                                                                                                                     |
| Progress and baseline                            | **Add** [`progress` and `baseline`](#gantt-additions-plan) on a task.                                                                                                                                                                                                                          |
| Critical path and slack                          | **Not now.** It is a scheduling calculation with its own calendar rules, and the application or its server usually has the answer already. [`taskAttrs`](#gantt-additions-small) lets the application show the result. A calculation could later be a function without Vue, outside the chart. |
| Schedule cascades and parent roll-ups            | **Not now,** for the same reason. Today the application changes other tasks when it accepts a request, and describes that with `announce()`. A preview before saving is application UI.                                                                                                        |
| Resource allocations and conflicts               | **Not now.** Capacity rules differ for each application. It can mark overloaded tasks with `taskAttrs` and name the resource in the `task` slot.                                                                                                                                               |
| Creating dependency links on the chart           | **Not now.** It needs a second request kind, link handles on bars that are already narrow, and a dialog as the keyboard path. The application's own form can add a link today by changing `dependencies`.                                                                                      |
| Custom columns, resizable split                  | **Not now.** Extra cells change the grid's column semantics, the narrow layout and the [print geometry](#gantt-print-block) together. The `task` slot can show an owner or status, and `--ghost-gantt-task-width` sets the width of the Task column.                                           |
| Undo and redo                                    | **Recipe.** The application accepts each change, so only it knows what to undo. The guide shows a history of accepted schedules, kept by task ID, with the application's own buttons, shortcut and `announce()`.                                                                               |
| Virtualized rows                                 | **Not now.** About 500 rows are supported. The [row virtualization exploration](/plans/shared-row-virtualization) has a working prototype to start from when an application needs more.                                                                                                        |
| Dragging an unscheduled task onto the timeline   | **Not now.** **Edit dates** already does it with a keyboard, pointer or touch and requests `schedule`. An empty row has no bar to press, so a drag would need a new target and touch rules.                                                                                                    |

### API {#gantt-additions-api}

```ts
export type GanttTimeScale = 'day' | 'week' | 'month' | 'quarter'

export type GanttDependencyType =
  'finish-to-start' | 'start-to-start' | 'finish-to-finish' | 'start-to-finish'

export interface GanttDependency {
  // … existing members …
  /**
   * Whole calendar days added to the link. Positive is lag, negative is lead.
   * With 0, a finish-to-start successor starts the day after the finish, and the
   * two dates of any other type are the same day.
   * Text only: the chart never checks or moves a date by it.
   * @default 0
   */
  readonly lagDays?: number
}

export interface GanttTask {
  // … existing members …
  /** Completion from 0 to 100. Omit when it is not known. */
  readonly progress?: number
  /** Dates to compare with, such as the approved plan. Display only. */
  readonly baseline?: GanttScheduledDates
}

/** Attributes for a task's row. The rules are those of `SchedulerEventAttrs`. */
export interface GanttTaskAttrs {
  readonly class?:
    string | readonly string[] | Readonly<Record<string, boolean>> | undefined
  readonly [name: `data-${string}`]:
    string | number | boolean | null | undefined
}

export interface GanttTaskDetailsContext {
  readonly task: GanttTask
  /** The dates now shown: the preview during a drag, else the task's own. */
  readonly schedule: GanttSchedule
  /** Working days in a span. `undefined` without `isNonWorkingDay`, or without a span. */
  readonly workingDays: number | undefined
  /** `task.progress` after the checks below. */
  readonly progress: number | undefined
  /** `task.baseline`, or `undefined` when its finish is before its start. */
  readonly baseline: GanttScheduledDates | undefined
  readonly format: GanttDateFormatter
}

export interface GanttMessages {
  // … existing members …
  /** "3 working days. 40% complete. Baseline June 1 to June 3, 3 days." */
  taskDetails: (context: GanttTaskDetailsContext) => string
  /** Lower header label in the quarter scale. "Q2" */
  quarter: (quarter: 1 | 2 | 3 | 4) => string
}
```

`GanttDependencyTextContext` does not change. Its `dependency` already carries the
type and `lagDays`.

| Prop              | Type                                               | Default     | Contract                                                                                                    |
| ----------------- | -------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------- |
| `portalTo`        | `GhostPortalTarget`                                | `'body'`    | Teleport target of the editor, its overlay and its date pickers.                                            |
| `defaultSelected` | `readonly GanttTaskId[]`                           | `undefined` | Turns selection on without `selected`, and sets the first selection.                                        |
| `timeScale`       | `GanttTimeScale`                                   | `'day'`     | What the timeline header counts. The application renders the control that changes it.                       |
| `isNonWorkingDay` | `(date: CalendarDate) => boolean`                  | `undefined` | Whether a date is not worked. Pure and synchronous, with the same answers on the server and in the browser. |
| `taskAttrs`       | `(task: GanttTask) => GanttTaskAttrs \| undefined` | `undefined` | A `class` and `data-*` attributes for each row.                                                             |

No event, slot or exposed method is added. Every date change is still a
`GanttEditRequest`.

### Small additions {#gantt-additions-small}

- **`portalTo`.** The name, type and default of the board and the scheduler. It
  reaches the overlay, the dialog and the editor's date pickers, so none of them
  opens behind the dialog or outside the theme.
- **`defaultSelected`.** With `selected` bound it has no effect. With
  `defaultSelected`, also an empty array, rows have a selection state that the chart
  keeps, the [keys](#gantt-keyboard) work and `update:selected` is still emitted.
  With neither prop, rows have no selection state, as today. This
  narrows [D6](#gantt-decisions): the application still decides when a deletion is
  confirmed, because the chart never prunes an ID by itself.
- **`taskAttrs`.** For status, critical tasks or resources that the application
  computes. The rules are those of the scheduler's
  [event attributes](/specs/scheduler#scheduler-overlap-attrs): only `class` and
  `data-*`, the chart's own names win, and a development warning names a dropped
  one. The chart's names are the state attributes in
  [Rendering](#rendering-and-customization), `data-part`, and every name that starts
  with `data-ghost-` or `data-gantt-`. Color is not enough: the
  application also writes the fact in the `task` slot, which names the row.

### Time scale {#gantt-additions-scale}

The scale changes the header, the grid lines and which bars can be dragged. Dates,
requests, text and **Edit dates** stay in days.

| `timeScale` | Upper labels | Lower labels                                         | Dragging | Width of a day in the recipe |
| ----------- | ------------ | ---------------------------------------------------- | -------- | ---------------------------- |
| `day`       | Month, year  | Day of the month                                     | Yes      | As today, by density         |
| `week`      | Month, year  | Day of the month of the first shown day in each week | Yes      | `0.75rem`                    |
| `month`     | Year         | Month, short                                         | No       | `0.25rem`                    |
| `quarter`   | Year         | `messages.quarter`                                   | No       | `0.125rem`                   |

- **Weeks** start on the first day of the week in `locale`, as in `GhostCalendar`.
  A label that would start before `range` starts with it.
- **Width.** The root has the scale in `data-time-scale`. The recipe picks its
  default for `--ghost-gantt-day-width` by it. A width that the application sets
  still wins at every scale, so an application that sets one sets it for each scale.
- **Header hooks.** The two label rows keep the attributes that existing stylesheets
  use, `data-gantt-month` for the upper and `data-gantt-day` for the lower, at every
  scale. Each label is still placed by an offset and a length in days.
- **Grid lines.** In `day` the recipe repeats one line for each day, as today. In
  the other scales the units have different lengths, so the chart renders one `unit-line` for each lower label, behind the bars like the today line. Rows still have no element for each unit.
- **The place in time is kept.** When `timeScale` changes and the start of the bar in
  the remembered row was in view, it stays where it was on screen, measured from the start edge of the visible timeline beside the task list. Otherwise the date in the middle of the visible timeline stays in the
  middle. Both stop at the scroll limits. Focus, selection, expansion, an open
  editor and its draft do not change. Nothing is announced, because the
  application's own control did that.
- **No dragging by month or quarter.** A day is only 2 to 4 pixels wide there, so a drop could not reliably hit a chosen date. Bars have no gesture targets there and **Edit dates** is the path.
- **Any change of `timeScale` during a drag cancels it** without a request or an
  announcement, as `Escape` does, because the drag measured the day width when it began.
- **Short bars.** At the quarter scale one day is 2 pixels wide. The recipe draws a
  bar at least `0.25rem` wide from its true start. The Dates cell has the exact
  dates.

### Dependency types and lag {#gantt-additions-dependencies}

| Type               | From the predecessor's | To the successor's | Incoming text                             | Outgoing text                               |
| ------------------ | ---------------------- | ------------------ | ----------------------------------------- | ------------------------------------------- |
| `finish-to-start`  | Finish                 | Start              | "After Build finishes (finish-to-start)"  | "Before Launch starts (finish-to-start)"    |
| `start-to-start`   | Start                  | Start              | "After Build starts (start-to-start)"     | "Before Launch starts (start-to-start)"     |
| `finish-to-finish` | Finish                 | Finish             | "After Build finishes (finish-to-finish)" | "Before Launch finishes (finish-to-finish)" |
| `start-to-finish`  | Start                  | Finish             | "After Build starts (start-to-finish)"    | "Before Launch finishes (start-to-finish)"  |

- **Lag in text.** Inside the brackets, after the type: "After Build finishes
  (finish-to-start, 2 days lag)" and "(finish-to-start, 1 day lead)". The notes for
  hidden, unscheduled and [missing tasks](#gantt-dangling) follow as today.
- **Lag is not drawn or checked.** A connector joins the two named edges wherever
  they are, also when the dates break the rule. The chart reports no conflict, as
  today. Whether lag counts working days is up to the application, which then says so
  through the two message functions.
- **Connectors** get `data-type`. The shape is the one the recipe draws today; only
  its two ends change. A milestone has one date for both edges.
- **Invalid links.** `lagDays` that is not a whole number counts as 0. A `type` that
  is none of the four draws no connector and no text. Development builds warn once for
  each. Today an unknown type is described as finish-to-start, which would now
  be wrong.
- **Existing links** have `type: 'finish-to-start'` and no `lagDays`. Their text and
  geometry do not change.

### Non-working days {#gantt-additions-non-working}

- **One question for each date** covers a weekend that is not Saturday and Sunday,
  holidays, and a Saturday that is worked. The application answers from its own
  calendar:

  ```ts
  const holidays = new Set(['2027-06-07'])
  const workedSaturdays = new Set(['2027-06-12'])

  function isNonWorkingDay(date: CalendarDate): boolean {
    const key = date.toString()
    if (workedSaturdays.has(key)) return false
    return holidays.has(key) || isWeekend(date, 'en-US')
  }
  ```

- **Shading.** In the `day` and `week` scales, one `non-working` element for each run
  of such days in `range`, behind the bars and as tall as the rows. The recipe draws
  a hatch, so that it does not depend on color. The two wider scales draw none.
- **Count.** A span's details say "3 working days". The Dates cell keeps the calendar
  duration, "June 4 to June 8, 5 days".
- **Nothing is refused.** Dragging still snaps to calendar days, the editor accepts
  every date and a request may start on a holiday. The application rejects or moves
  it, as the [scheduler comparison](/specs/scheduler#scheduler-gantt-comparison)
  shows.
- **Cost.** The chart asks at most once for each distinct date until the function, `range`, `tasks` or reactive state that the function reads changes. So holidays that load later appear when they arrive. A new function on every parent render asks again
  each time, so the guide defines it once. If it throws, the day counts as worked,
  and development builds log the first error.

### Progress and baseline {#gantt-additions-plan}

- **Progress** is a part `progress` inside the bar of a span, from its start edge,
  under the `bar` slot. Its share of the **whole** task is drawn: when `range` cuts
  off the first half of a task that is 40% complete, the visible part has no fill. It
  takes no pointer events, so the bar moves and resizes as before. A milestone or
  an unscheduled task shows progress only in its details.
- **Values.** Below 0 counts as 0 and above 100 as 100. A value that is not a finite
  number is left out. Development builds warn once for each task.
- **Baseline** is a part `baseline` in the timeline cell, placed and clipped like a
  bar, with `data-kind`. The recipe draws it as a thin line below the bar, or as a small
  outlined marker for a milestone. It stays in place while the bar is dragged, and is also drawn for a
  task that has no dates now. It is never a target. A span whose finish is before its
  start is left out with a development warning.
- **Details.** One element, `details`, in the Dates cell holds
  `messages.taskDetails`. The default joins what exists: the working days, the progress as a whole percent, and the baseline ("Baseline June 9." for a milestone). It rounds progress down, so 99.6 is not read as complete. With none of them the
  element is not rendered. It is first in the row's **description**, so the
  row's name stays its title and dates. The recipe hides it visually but not from
  assistive technology, because the fixed row height has no room for it. An application with taller rows can show the part with its own CSS. One that wants only the percent on screen writes it in the `bar` slot, and one that
  wants the difference from the baseline writes it with `taskDetails`.
- A change to progress or baseline is not a schedule change: it answers no request,
  cancels no drag, resets no draft and is not announced.

### Accessibility and environment {#gantt-additions-accessibility}

- No key, role or Tab stop is added. All new drawings are `aria-hidden`, and what
  they state is in the row's name or description, except the shading itself. The
  working-day count carries its meaning for a task.
- In forced colors, the recipe draws the progress, baseline and shading with borders
  or patterns in system colors.
- The server renders all of it from props. The only new measurement is the scroll
  position when `timeScale` changes.
- In `dir="rtl"`, progress fills from the right and all offsets run from the inline
  start, as for bars today.
- The [print block](#gantt-print-amendment) prints the new parts like bars. The print
  preview recipe keeps the day scale unless the application changes it together with
  the width of a day.

### Trace {#gantt-additions-trace}

The [worked fixture](#gantt-fixture) with the `isNonWorkingDay` above. June 5 and 6,
2027, are a weekend and June 7 is the holiday. Design has `progress: 40` and Build a
`baseline` of June 3–4. `review-launch` has `lagDays: 1`: Review finishes on June 7, so without lag Launch would be on June 8.

1. Design's row is described as "3 working days. 40% complete. Before Build starts (finish-to-start)". Launch's description has "After Review finishes (finish-to-start, 1 day lag)".
2. Build's row (June 4–6) is named "Build June 4 to June 6, 3 days" and described as
   "1 working day. Baseline June 3 to June 4, 2 days. After Design finishes (finish-to-start) Before Review starts (finish-to-start)".
3. The user drags Build's finish edge to June 8. The Dates cell shows "June 4 to June
   8, 5 days" and the details "2 working days", for June 4 and 8. The baseline does not move.
   Release requests
   `{ taskId: 'build', intent: 'change-finish', proposed: { kind: 'span', start: 2027-06-04, finish: 2027-06-08 } }`.
4. For this step `range` is the whole year 2027, a day is 32 pixels wide and 800
   pixels of the timeline are visible. Focus is on Build's row and its bar is 300 pixels
   from the visible start edge: June 4 is day 154 from January 1, so it is at 4,928 and the
   scroll offset is 4,628. The application changes `timeScale` to `month`, 4 pixels for
   each day. June 4 is now at 616, the scroll offset becomes 316 and the bar is still 300 pixels from the
   edge. It cannot be dragged. `Enter` opens **Edit dates** with its current dates.

### Guardrails {#gantt-additions-guardrails}

Each line is a test the build must bring.

| Invariant                                                       | A violation                                                    | Evidence                                                                                                            |
| --------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Without the new props and fields, markup and text do not change | An empty details element in each row                           | Unit: snapshot of the existing fixtures, before and after. The one exception is `data-time-scale="day"` on the root |
| The editor, overlay and date pickers render in `portalTo`       | The calendar opens in `body` without a theme                   | Unit for the target; browser: computed style in a nested theme scope                                                |
| Selection exists only with `selected` or `defaultSelected`      | `Space` selects in a chart with neither                        | Unit for the three cases, and that a removed task's ID stays                                                        |
| A scale change keeps the date in place and focus on the row     | The timeline jumps to the start of `range`                     | Browser: all four scales, LTR and RTL, with a bar in view and without                                               |
| Headers and bars agree at every scale                           | February 29 moves later labels by a day                        | Unit: offsets over a leap day, a year's end and a range that starts in the middle of a week                         |
| Month and quarter bars never start a drag                       | A press moves a task by ten days                               | Browser: mouse and touch; each scale change during a drag, day to week too, requests nothing                        |
| Text and connector name the same two edges                      | A finish-to-finish link drawn to the start                     | Unit: four types, lag, lead and none, with milestones and hidden, missing and invalid links                         |
| Shading and working-day counts come from the same answers       | A worked Saturday is hatched, or a holiday loaded later is not | Unit: a Friday and Saturday weekend, a holiday, a worked Saturday, and a reactive holiday list that is filled later |
| Progress is the share of the whole task                         | A clipped bar looks further along than it is                   | Unit: 0, 40, 100, −5, 140 and `NaN`, clipped at each end                                                            |
| Baseline, progress and shading never take a press               | The baseline blocks the finish edge                            | Browser: drag from a point over each                                                                                |
| `taskAttrs` cannot fake a state                                 | `data-selected` from the application marks a row               | Unit: dropped names, and a callback that throws                                                                     |
| Every new state is told apart without color                     | Non-working days are only a tint                               | Visual: light, dark and forced colors. Axe in each scale                                                            |

Manual screen reader checks of the longer row description are planned with the
others for this component. None is recorded.

### Compatibility and size {#gantt-additions-compatibility}

- All props and fields are optional. As the
  [room for later work](#compatibility-and-release-impact) said it would,
  `GanttDependencyType` grows from one member to four. A `switch` that must cover every
  member then no longer compiles. The Changeset says so.
- An application that replaces `dependencyBefore` or `dependencyAfter` keeps its own
  text, which may say "finishes" for each type. The guide tells it to read `dependency.type` before it supplies other types.
- `progress` and `baseline` are read from the task record. A record that already has a
  field with one of these names starts to show it, for example a `progress` of 0.4 as
  "0% complete", and a type that extends `GanttTask` with another type for it no
  longer compiles. The Changeset names both.
- **Size.** `GhostGantt` measures 42.05 kB of its 44.50 kB budget today. These additions are estimated at 2 to 3 kB
  gzip, and about 0.6 kB in the recipe. Each is its own change and is measured. The
  package total must go up by the same amount, because it has almost no room.
- **Build order.** `portalTo` and `defaultSelected`, then `timeScale`, then the
  dependency types, `taskAttrs`, and the non-working days with progress and baseline,
  which share the details text. None depends on another except in that last pair.

### Decisions for review {#gantt-additions-decisions}

1. **D9: The chart still calculates no schedule.** Critical path, cascades, roll-ups
   and resource conflicts stay out. Alternative: a planning engine in the chart,
   which would need one calendar, one lag rule and one conflict policy for all
   applications.
2. **D10: Four scales, chosen by the application, and dragging in two of them.**
   Alternative: dragging at every scale with coarser snapping, so that a drop at the
   month scale moves a task by whole weeks. That changes what one gesture means.
3. **D11: Lag is text.** Alternative: draw a gap for it, which suggests that the chart
   checked the dates.
4. **D12: One function for non-working days** and not a calendar object with weekends,
   holidays and exceptions. `GhostCalendar` asks for unavailable dates in the same way.
5. **D13: Details go into the row's description** and not its name, which people hear
   on every arrow key.

## 0.10.0 additions (approved) {#gantt-additions-0-10}

> [!IMPORTANT]
> **Approved 2026-12-27** by @zprue743 in
> [PR #1323](https://github.com/zprue743/ghostvue/pull/1323), with decisions D14 to D19.
> Each addition ships as its own change. **Implemented:** the
> [functions](#gantt-additions-0-10-functions) with the examples for cascades, the critical path and resources
> ([PR #1349](https://github.com/zprue743/ghostvue/pull/1349)), the [columns](#gantt-additions-0-10-columns)
> ([PR #1358](https://github.com/zprue743/ghostvue/pull/1358)),
> [drawing dates](#gantt-additions-0-10-unscheduled) for a task without any
> ([PR #1358](https://github.com/zprue743/ghostvue/pull/1358)),
> [drawing links](#gantt-additions-0-10-links)
> ([PR #1358](https://github.com/zprue743/ghostvue/pull/1358)), and the
> [row window](#gantt-additions-0-10-rows)
> ([PR #1373](https://github.com/zprue743/ghostvue/pull/1373)). Where this section differs from the
> [non-goals](#non-goals), [D8 or D9](#gantt-decisions) or the
> [0.9.0 answers](#gantt-additions-answers), this section applies.

The chart still draws the schedule that the application supplies. This section adds
gestures that ask for a change, columns that the application fills, and long charts. The
calculations that people expect from a planning tool become plain functions outside the chart.

### Answers {#gantt-additions-0-10-answers}

| Capability                                     | Answer                                                                                                                                                                                                                     |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Creating dependency links on the chart         | **Add** [`startDependency`](#gantt-additions-0-10-links).                                                                                                                                                                  |
| Dragging an unscheduled task onto the timeline | **Add** [drawing its dates](#gantt-additions-0-10-unscheduled) in its empty row. No new prop.                                                                                                                              |
| Custom columns                                 | **Add** [`columns`](#gantt-additions-0-10-columns) and a `cell` slot.                                                                                                                                                      |
| Resizable split between list and timeline      | **Left out.** List and timeline are one scroll surface, which keeps the rows aligned. `--ghost-gantt-task-width` already sets the width, and an application can bind its own control to it.                                |
| Critical path and slack                        | **Add a function** in [`@ghostvue/core/gantt`](#gantt-additions-0-10-functions). Nothing in the chart.                                                                                                                     |
| Schedule cascades and parent roll-ups          | **Add two functions** [there](#gantt-additions-0-10-functions). The preview before saving is an example with today's `baseline`.                                                                                           |
| Resource allocations and conflicts             | **An example is enough.** Each person is a parent row with their tasks below it, and the application adds an "Overloaded" row for each period. Capacity rules, such as part-time weeks, are different in each application. |
| Thousands of rows                              | **Add** a [separate composable](#gantt-additions-0-10-rows), by the [shared contract for long lists](/plans/shared-row-virtualization#shared-contract).                                                                    |

### API {#gantt-additions-0-10-api}

In `@ghostvue/vue`:

```ts
/** A link that was drawn. The application gives it an ID. */
export interface GanttDependencyDraft {
  /** The task whose handle was pressed. */
  readonly predecessorId: GanttTaskId
  readonly successorId: GanttTaskId
  readonly type: GanttDependencyType
}

/** A column that the application fills, such as Owner. */
export interface GanttColumn {
  /** Unique, and not `dependencies`. */
  readonly id: string
  /** Column header. Plain text. */
  readonly header: string
  /** The cell's text. An empty string is an empty cell. */
  readonly text: (task: GanttTask) => string
}

export interface GanttCellSlotProps extends GanttTaskSlotProps {
  readonly column: GanttColumn
}

export interface GanttRowWindowOptions {
  /** Rows mounted past each edge of the visible ones. A whole number of at least 1. @default 5 */
  overscan?: MaybeRefOrGetter<number>
  /** Rows in the server's HTML. @default 20 */
  initialRowCount?: number
}

/** The returned value is only for the `rowWindow` prop. */
export function useGhostGanttRowWindow(
  options?: GanttRowWindowOptions,
): GanttRowWindow
```

| Prop              | Type                                         | Default            | Contract                                                |
| ----------------- | -------------------------------------------- | ------------------ | ------------------------------------------------------- |
| `startDependency` | `(link: GanttDependencyDraft) => void`       | `undefined`        | Turns on link handles. Called once for each link drawn. |
| `columns`         | `readonly ('dependencies' \| GanttColumn)[]` | `['dependencies']` | The columns after Task and Dates, in order.             |
| `rowWindow`       | `GanttRowWindow`                             | `undefined`        | Mounts only the rows near the visible ones.             |

| Slot   | Props                | Contract                                                                                                         |
| ------ | -------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `cell` | `GanttCellSlotProps` | Content of a cell of an application column. Default: `column.text(task)`. It must not contain focusable content. |

In `@ghostvue/core/gantt`, without Vue: the three
[functions](#gantt-additions-0-10-functions) and their types.

### Drawing a link {#gantt-additions-0-10-links}

**User task.** A planner drags from the end of Design to Build to say that Build waits for it.

- **Handles.** With `startDependency`, every visible task with dates has two handles outside its bar, parts `link-start` and
  `link-finish`, beyond the [edge targets](#rendering-and-customization) of a narrow one. A milestone has them beside its marker. An end that `range` cuts off has none. They
  are `aria-hidden`. The recipe shows them on hover, on the focused row, and always with a coarse
  pointer, at 24 pixels. Links can be drawn from read-only tasks too, because a link does not
  move a date by itself. They work at every [time scale](#gantt-additions-scale).
- **Gesture.** The touch hold, page scrolling and cancellation are those of
  [the other gestures](#gantt-gestures). 4 pixels in any direction activate it. Auto-scroll also works at the top and bottom edge. A dashed line, part
  `link-preview`, follows the pointer.
- **Target.** Any other row with dates. The end of its bar that is nearer to the pointer
  counts: its start or its finish. The row has `data-link-target="start"` or
  `"finish"`. For a milestone it is always the start.
- **Which comes first.** The pressed task is always the predecessor. Its handle and the target's end
  give the type: finish handle and start half is `finish-to-start`.
- **Release** on a target calls `startDependency` once. Anywhere else it does nothing. The chart
  keeps no memory of the link. The application adds it to `dependencies`, or says why not with
  `announce()`. Links that exist already and circles are its checks.
- **Focus** goes to the pressed row, as with the other gestures.
- **Changes.** When one of the two tasks is removed, hidden or loses its dates, or `timeScale`
  or `range` changes, the gesture ends without a call or an announcement.
- **Keyboard and screen readers.** As for drawing in the
  [scheduler](/specs/scheduler#scheduler-additions-create), an application that supplies
  `startDependency` **must** also have a form that adds a link: two selects for the tasks and one for the
  type. The guide's example has it, and removing a link too.
- **Details added with the build.** The other end of the line stays on the chart when the pointer leaves it. A new
  `range` object with the same dates does not end the gesture, and neither do changes to other
  tasks. The recipe moves the text of a milestone past its finish handle. When the pressed task is removed, the focus moves
  on and that is announced, as for [every removed row](#gantt-focus-recovery).

### Drawing dates for an unscheduled task {#gantt-additions-0-10-unscheduled}

**User task.** A planner gives Docs its first dates by dragging over June 14 to 16 in its row.

- **Where.** The timeline cell of an editable task without dates, in the `day` and `week` scales. In the
  wider scales a day is too narrow, as for bars.
- **Gesture.** A press and 4 pixels sideways, or the touch hold. A click or tap does nothing. The
  span runs from the day of the press to the day under the pointer, in either direction, inside `range`.
- **Preview.** The bar and the Dates cell show the span, with `data-state="previewing"`, as in a move.
- **Release** emits the `edit-request` that **Edit dates** emits today: intent `schedule` with a
  span. So an application handles it already, and there is no prop. A milestone is not
  drawn, because the editor does not offer one here either.
- **Cancellation** leaves the task without dates. A change to its dates or its removal follows the
  [rules for a move](#gantt-gestures).
- **Keyboard:** **Edit dates**, as today.
- **Details added with the build.** A touch hold that is released where it began gives that one day.
  A cancellation is announced as that of a move ("Move canceled."), so there is no new message. The empty cell gets
  the inline `touch-action` and `user-select` that an editable bar has. Other dates in `range`
  end the gesture without a request or an announcement, as for a link, because the days under the pointer change.

### Columns {#gantt-additions-0-10-columns}

**User task.** A planner reads the owner and status of each task beside its dates.

- Task and Dates always come first. Task names the row, and Dates holds the only visible
  **Edit dates** button. `columns` gives the rest. `[]` hides Dependencies from view.
- **Dependencies left out** stays in the accessibility tree, visually hidden, because it describes
  the row and the connectors are only drawn. A narrow layout does the same today.
- Each application column is a `columnheader` and a `gridcell`, read with the usual table commands.
  It is not in the row's name or description, which people hear on every arrow key.
- `data-column-id` is on header and cells. The recipe gives each `8rem`, from
  `--ghost-gantt-column-width`, cuts long text off, and hides them visually in the narrow layout.
  The connectors, the today line and the [print geometry](#gantt-print-block) use the sum of the widths.
- A duplicate ID or `dependencies` as an ID is left out with a warning (GHOST084).
- **Styling, added with the build.** Header and cells are part `cell`. The treegrid has
  `--ghost-gantt-columns`, the number of application columns, and `--ghost-gantt-dependencies`, `0`
  while Dependencies is out of view. Both are absent when they do not apply. Out of view, Dependencies comes last.
- Editing in a cell, sorting and resizing are left out. Editing belongs in the application's form or in
  [`GhostDataGrid`](/specs/data-grid).

### Slack, cascades and roll-ups {#gantt-additions-0-10-functions}

**User task.** Design will finish two working days late. The planner sees what else moves
before saving, and which tasks have room.

```ts
export interface GanttPlanOptions {
  /** The function that the chart takes. Without it every day is worked. */
  readonly isNonWorkingDay?: (date: CalendarDate) => boolean
}

export interface GanttScheduleChange {
  readonly taskId: GanttTaskId
  readonly schedule: GanttScheduledDates
}

/** A link that was not counted. */
export interface GanttPlanProblem {
  readonly dependencyId: string
  readonly reason: 'cycle' | 'missing-task' | 'unscheduled' | 'parent-link'
}

/** Moves successors later until no link is broken. Never moves a task earlier. */
export function pushGanttSuccessors(
  tasks: readonly GanttTask[],
  dependencies: readonly GanttDependency[],
  options?: GanttPlanOptions & {
    /** Look only at successors of these tasks, and at theirs. Omit for all tasks. */
    readonly from?: readonly GanttTaskId[]
  },
): {
  readonly changes: readonly GanttScheduleChange[]
  readonly problems: readonly GanttPlanProblem[]
}

/** The span of each parent, from the earliest start to the latest finish below it. Only those that differ. */
export function rollUpGanttParents(
  tasks: readonly GanttTask[],
): readonly GanttScheduleChange[]

/** Working days that each task can slip. 0 or less is critical. */
export function findGanttSlack(
  tasks: readonly GanttTask[],
  dependencies: readonly GanttDependency[],
  options?: GanttPlanOptions & {
    /** The date to keep. Default: the latest finish of all tasks. */
    readonly finish?: CalendarDate
  },
): {
  readonly slack: ReadonlyMap<GanttTaskId, number>
  readonly problems: readonly GanttPlanProblem[]
}
```

- **What a link asks,** with `lag` as [`lagDays`](#gantt-additions-dependencies) in calendar days:

  | Type               | The successor's                                             |
  | ------------------ | ----------------------------------------------------------- |
  | `finish-to-start`  | start is on or after the predecessor's finish + 1 day + lag |
  | `start-to-start`   | start is on or after the predecessor's start + lag          |
  | `finish-to-finish` | finish is on or after the predecessor's finish + lag        |
  | `start-to-finish`  | finish is on or after the predecessor's start + lag         |

- **A pushed task** starts on the first working day that keeps all its links, and keeps its number
  of working days. A task whose links hold does not move, also when it starts on a day off. One with no
  working day keeps its calendar length.
- **Slack** counts from the task's finish to the latest finish that keeps `finish` and the current
  length of all tasks after it. It is negative when the task
  already finishes after that. A broken link alone does not make it negative, because there can be room before
  `finish`. `pushGanttSuccessors` finds broken links: it then returns changes.
- **Slack, details added with the build.** The default `finish` counts only tasks without
  children, so out-of-date dates of a parent add no slack. The count is exact when every
  task begins and ends on a working day. It can be a day too high in one rare case: a task has
  two links to the same later task, one that limits its start and one that limits its finish, and that later
  task is planned to end on a day off.
- **Parents.** Only tasks without children move or have slack. A link from a parent uses the
  dates of the tasks below it, whatever the parent's own say. `finish-to-start` works
  both from and to a parent, `start-to-start` to one and `finish-to-finish` from one. The others
  have no single answer and are reported as `parent-link`.
- **Circles.** Tasks in a circle, and those after one, do not move and have no slack in the map, like tasks
  without dates. Each link that was not counted is in `problems`, so the application can say that the result is
  not complete.
- **Pure.** They read and never change their input. Read-only tasks are not special: the
  application sees every change and can refuse the edit.
- **Not a scheduling engine.** No resources, no pulling tasks earlier, no fixed dates, no calendar for
  each person, no hours. An application or server with its own rules keeps using them.
- **Shown with today's API.** Critical tasks get `taskAttrs` and the word "Critical" in the `task`
  slot. For a preview the application renders the proposed dates with the accepted ones as `baseline`, and its
  own Accept and Cancel buttons, and says the number of changes with `announce()`. Accepting saves
  all of them at once.

### Long charts {#gantt-additions-0-10-rows}

**User task.** A planner scrolls through a plan with 5,000 tasks with the same keys as in a short one.

```vue
<script setup lang="ts">
const rowWindow = useGhostGanttRowWindow()
</script>

<template>
  <GhostGantt :row-window="rowWindow" … />
</template>
```

- **It follows all nine rules** of the [shared contract](/plans/shared-row-virtualization#contract-rules)
  with the window code of the data table. The item is a visible row, and the active row is the pinned one.
- **Expanding, collapsing and filtering keep the place** (rule 6). Collapse and removal keep the chart's own
  [focus order](#gantt-focus-recovery) (rule 7).
- **Rows have one height,** as today, read from the first mounted row. So there is no height option.
- **`aria-setsize` and `aria-posinset`** count siblings in the data, as today. The treegrid gets `aria-rowcount`
  and the rows `aria-rowindex` when a window is used.
- **Descriptions name tasks that are not mounted.** A connector is drawn when its line crosses the
  mounted rows, also when neither end is mounted.
- **`focusTask`** reaches every row that is not collapsed. A row that is dragged or edited stays
  mounted until that ends.
- **Details added with the build.** The rows under the sticky header do not count as visible, so the first row
  below it keeps its place. The recipe sets the `scroll-padding` of the treegrid, so a row that gets
  the focus from a key is never under the header. `rowWindow` is read in the first render: one that comes
  later has no effect and logs GHOST086. A chart that nothing limits in height mounts every row and logs GHOST085. With a window the
  treegrid has `tabindex="-1"`, because Firefox makes an element that scrolls a Tab stop. When an empty chart
  with the focus gets rows, the first row takes the focus, also without a window.
- **Lost:** finding text in the page and [printing](#gantt-print-amendment) reach only mounted rows. The guide
  says so first, and leaves the window out of the chart that it prints.
- **A composable and not a boolean,** as for the
  [data grid](/specs/data-grid) in this release, so that charts without it do not
  carry the window code.

### Traces {#gantt-additions-0-10-traces}

1. **Link.** In the [worked fixture](#gantt-fixture) the planner drags from Design's finish handle to the left half of
   Review's bar. `startDependency` gets
   `{ predecessorId: 'design', successorId: 'review', type: 'finish-to-start' }`. The application
   adds the link. Review's row says "After Design finishes (finish-to-start)". Focus is on Design's row.
2. **First dates.** Docs is dragged from June 16 back to June 14. The chart emits `{ taskId: 'docs', intent: 'schedule', proposed: { kind: 'span', start: 2027-06-14, finish: 2027-06-16 } }`.
3. **Cascade.** For this trace weekends are off, and the plan in June 2027 is as below. Links are
   `finish-to-start`: Design to Build and to Docs, Build to Review, Review and Docs to Launch.

   | Task   | Accepted | Slack | Design finishes June 7 | After the push |
   | ------ | -------- | ----- | ---------------------- | -------------- |
   | Design | 1 to 3   | 0     | 1 to 7                 | 1 to 7         |
   | Build  | 4 to 9   | 0     |                        | 8 to 11        |
   | Docs   | 4 to 7   | 3     |                        | 8 to 9         |
   | Review | 10       | 0     |                        | 14             |
   | Launch | 11       | 0     |                        | 15             |

   Resizing Design emits one request. The application calls `pushGanttSuccessors` with that
   date and `from: ['design']`, gets four changes, and shows them over the baseline. On
   Accept it saves five tasks. On Cancel it renders the accepted plan again.

4. **Long.** In 5,000 tasks `End` is pressed once. The last row is mounted, visible and focused, and says its
   position. `Home` goes back, and the first row is the only Tab stop.

### Guardrails {#gantt-additions-0-10-guardrails}

Each line is a test the build must bring.

| Invariant                                                             | A violation                                        | Evidence                                                                                                                      |
| --------------------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Without the new props, markup and text do not change                  | Handles or `aria-rowcount` in every chart          | Unit: the existing fixtures before and after                                                                                  |
| A handle never moves or resizes a bar, and an edge never draws a link | Both start on a one-day bar                        | Browser: mouse and touch on one-day bars and milestones, each scale, RTL                                                      |
| The link's type matches the two ends that were used                   | A drop on the right half says `finish-to-start`    | Unit for all four types; browser: LTR and RTL                                                                                 |
| A canceled gesture calls nothing and leaves nothing                   | The dashed line stays                              | Browser: each cancellation, and either task removed                                                                           |
| Everything drawn can be done by keyboard in the example               | No form for a link                                 | Browser: the example's form by keyboard                                                                                       |
| Drawn dates and **Edit dates** emit equal requests                    | A drag to the left has its finish before its start | Browser: both directions, both ends of `range`                                                                                |
| A tap or swipe on an empty row emits nothing                          | Scrolling on a phone schedules a task              | Browser: touch                                                                                                                |
| Connectors meet their bars with any columns                           | Lines are off by the width of a column             | Browser: none, one and three columns, narrow, in print                                                                        |
| A hidden Dependencies column still describes the row                  | A screen reader no longer hears what blocks a task | Unit: `aria-describedby`; axe                                                                                                 |
| After a push no counted link is broken and no task is earlier         | A lead pulls a task back                           | Unit: random plans with all types, lag, days off and parents; a second push changes nothing                                   |
| Slack is exact                                                        | A task slips by its slack and the last date moves  | Unit: random plans after a push, slipping each task by its slack and by one day more; a broken link with room before `finish` |
| Circles end and are reported                                          | The page hangs                                     | Unit: circles of one, two and three, and through a parent                                                                     |
| The window follows the shared contract                                | Focus falls to the page                            | The [shared cases](/plans/shared-row-virtualization#contract-evidence) in three engines, with collapse                        |
| Charts without a window do not carry its code                         | The size of `GhostGantt` grows by 2 kB             | Its size budget                                                                                                               |

Manual screen reader checks of the added columns and of a long chart are planned. None is recorded.

**Tried so far,** in throwaway code: push and slack on 20,000 random plans with all four types, lag, lead
and weekends. No link stayed broken, no task moved earlier, and every slack was exact. Parents,
the gestures and a long chart with real connectors were not tried.

### Compatibility and size {#gantt-additions-0-10-compatibility}

- Everything is optional. One behavior is new without a prop: dragging in the empty row of an editable
  unscheduled task. Its request exists today. The Changeset says so.
- **Size.** `GhostGantt` measures 45.9 kB of its 46.0 kB budget. Estimates, compressed: links 1.5 to 2 kB, columns about 0.8 kB,
  unscheduled tasks 0.5 to 0.8 kB and the hooks for the window about 0.3 kB, so about 3 to 4 kB or 7 to 9% together, and
  about 0.4 kB in the recipe. Separate imports: the window about 2.5 kB, and the functions about 2 kB in
  `@ghostvue/core/gantt`. A build that needs more stops and asks.
- **Build order.** The functions with the examples for cascades, critical path and resources, then columns, then unscheduled tasks, then links, and
  the window last. It uses the code that the first long list of this release adds.

### Decisions for review {#gantt-additions-0-10-decisions}

1. **D14: Calculations are functions outside the chart.** The chart still calculates no schedule
   ([D9](#gantt-additions-decisions)). Alternative: leave them out, and each application writes its own calendar arithmetic.
2. **D15: Push only later.** Alternative: also close gaps, which moves tasks that someone placed on purpose.
3. **D16: The pressed task is the predecessor.** Alternative: work out the order from the two ends, so
   that dragging from a start back to a finish also makes `finish-to-start`. It is shorter for one case and
   leaves no way to draw `start-to-finish`.
4. **D17: Drawing first dates needs no prop.** Alternative: an opt-in, although the application already accepts the same request.
5. **D18: Dates cannot be left out or moved.** Alternative: any order, with a second place for
   the **Edit dates** button.
6. **D19: The row window is a separate import.** Alternative: a boolean, which adds its code to every chart.

## More room for the timeline (approved) {#timeline-room-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1457](https://github.com/zprue743/ghostvue/pull/1457).
> Implemented in [PR #1465](https://github.com/zprue743/ghostvue/pull/1465).
> Where the text above differs, this section replaces it.

In a chart 734px wide the three columns take 592px, and four days are left. Rows are 92px tall because of the
dependency text. This changes the opt-in recipe `gantt.css`. Columns, messages, names and
the three size variables stay.

- **Dependencies.** Each one starts on its own line. The cell shows as many full lines as the row has room for, and
  ends a longer text with an ellipsis. The whole text stays in the page, so a screen reader reads all of it. An app that sets a larger
  `--ghost-gantt-row-height` shows more lines. Print shows two lines.
- **Rows** fit two lines of text. In the comfortable density and with a fine pointer that is at most 60px.
- **Columns.** In a container under 60rem, Dates and Dependencies are narrower, so that the timeline gets at least 40% of a chart 734px wide with the default columns.
  Under 40rem they are hidden from view, as today.
- **Edit dates.** With a fine pointer the button covers the end of the Dates cell while the row is hovered or has
  focus, instead of taking a line of its own in every row. With a coarse pointer it always shows, and rows are as tall as it needs.
  It stays in the accessibility tree at all times.

| Must hold                                                                                     | Would break it                         | Evidence                                      |
| --------------------------------------------------------------------------------------------- | -------------------------------------- | --------------------------------------------- |
| The timeline gets at least 40% of 734px, and rows of the release plan are at most 60px        | The Dates cell wraps and the row grows | Browser test of the boxes                     |
| The text of each dependency is complete in the accessibility tree                             | The text itself is shortened           | Existing tests of the descriptions, unchanged |
| Edit dates shows on hover, on keyboard focus of the row and always on touch, as a full target | A button that only a mouse can find    | Browser test with keyboard and both pointers  |
| Connectors, drag previews, the today line and printed pages line up with the rows             | A connector ends beside its bar        | Existing geometry and print tests             |
| An app's `--ghost-gantt-row-height` and `--ghost-gantt-task-width` win                        | The new default overrides them         | Browser test with both set                    |

**Compatibility.** Minor for `@ghostvue/themes`. Charts without their own row height get shorter.

**Alternative:** keep Edit dates in every row. The rows then stay at about 80px.

**Not now:** labels beside or in the bars. They need their own text rules and wait for 1.1.

## 0.12.0 additions: planning, table and parts (approved) {#gantt-additions-0-12}

> [!IMPORTANT]
> **Approved 2027-01-01 for 0.12.0** by @zprue743 in [PR #1481](https://github.com/zprue743/ghostvue/pull/1481), with decisions D20 to D30. Built so far: the [parts](#gantt-0-12-parts) with the divider, `requestChange` and `features`, the [zoom](#gantt-0-12-day-width), and [planning on the chart](#gantt-0-12-planning) except for its tooltip and the dashed slot. Where this section differs from the [non-goals](#non-goals),
> [D1, D2, D8](#gantt-decisions), [D9, D10, D12](#gantt-additions-decisions), [D14, D15, D18](#gantt-additions-0-10-decisions) or the text
> before it, this section applies. Each part ships as its own change.

The chart becomes a planning tool: a table that people edit in place, a divider between table and chart, linked tasks that move live,
float, the critical path, people and their load, undo, and a smoother look. The application still owns the data and decides what to save.
An application that turns none of it on keeps the chart of 0.11.0, with the divider and the new look.

Zoom, scrolling and motion are shared with the Scheduler and are in [one timeline for both](/plans/planning-timeline).

### Answers {#gantt-additions-0-12-answers}

| Capability                                                                                                                                    | Answer                                                                                                                                               |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Linked tasks move live, constraints, deadlines                                                                                                | **Add** [`useGhostGanttPlanning`](#gantt-0-12-planning) and [`planGantt`](#gantt-0-12-rules)                                                         |
| Float and critical path on the chart                                                                                                          | **Add**, with planning                                                                                                                               |
| Work calendars                                                                                                                                | **Add** [`calendars`](#gantt-0-12-data), and one for each task or person                                                                             |
| Editing in cells, own editors, column layout                                                                                                  | **Add** [`useGhostGanttTable`](#gantt-0-12-table)                                                                                                    |
| Divider between table and chart                                                                                                               | **Add** [`split`](#gantt-0-12-divider), on by default                                                                                                |
| Adding, deleting, indenting, ordering                                                                                                         | **Add** [`useGhostGanttStructure`](#gantt-0-12-structure)                                                                                            |
| Copy and paste, menus, undo                                                                                                                   | **Add** [`useGhostGanttClipboard`](#gantt-0-12-clipboard), [`useGhostGanttMenu`](#gantt-0-12-menu) and [`useGhostGanttHistory`](#gantt-0-12-history) |
| People and their load                                                                                                                         | **Add** [`resources`, `assignments` and a panel](#gantt-0-12-people)                                                                                 |
| CSV and print                                                                                                                                 | **Add** [`formatGanttCsv`](#gantt-0-12-csv) and a new print layout                                                                                   |
| An own layout                                                                                                                                 | **Add** [parts and `useGhostGantt`](#gantt-0-12-parts)                                                                                               |
| Hours, costs, several baselines, split tasks, moving work to free people, "as late as possible", lag in working days, Microsoft Project files | **Later.** The [data leaves room](#gantt-0-12-later) for them                                                                                        |

### One example {#gantt-0-12-example}

This is a whole planning page, without the application's buttons:

```vue
<script setup lang="ts">
const project = shallowRef<GanttProject>(await loadProject())

const planning = useGhostGanttPlanning({ showCritical: true })
const history = useGhostGanttHistory()
const features = [
  planning,
  history,
  useGhostGanttTable({
    columns: [
      ganttStartColumn,
      ganttFinishColumn,
      ganttDurationColumn,
      ganttPredecessorsColumn,
    ],
  }),
  useGhostGanttStructure(),
  useGhostGanttClipboard(),
  useGhostGanttMenu(),
]

async function save(request: GanttChangeRequest): Promise<GanttOutcome> {
  // Dates travel as "2027-06-01". The server reads them with `parseDate`.
  const body = JSON.stringify(request.changes, (_, value) =>
    value instanceof CalendarDate ? value.toString() : value,
  )
  const answer = await api.save(body)
  if (!answer.ok) return { status: 'rejected', message: answer.reason }
  // `ids` is what the server called the new tasks: { 'a1…': '987' }
  const { ids } = answer
  project.value = applyGanttChanges(project.value, request.changes, { ids })
  return { status: 'accepted', ids }
}
</script>

<template>
  <h2 id="plan">Library renovation</h2>
  <GhostGantt
    aria-labelledby="plan"
    v-bind="project"
    :range="range"
    :features="features"
    :request-change="save"
  >
    <template #panel><GhostGanttWorkload /></template>
  </GhostGantt>
</template>
```

### Data {#gantt-0-12-data}

Every new field is optional. In `@ghostvue/core/gantt`, and as types from `@ghostvue/vue`:

```ts
export interface GanttTask {
  // … the fields of 0.11.0

  /**
   * Length in working days, a whole number from 1. Without it the dates give the length.
   * Supply it to keep the length when a calendar changes. Ignored for a milestone and a parent.
   * See "Length and dates" for a task whose dates say something else.
   */
  readonly duration?: number
  /** Limits that planning keeps. */
  readonly constraints?: GanttConstraints
  /** A date to be reminded of. It never moves or stops a task. */
  readonly deadline?: CalendarDate
  /** Planning never moves the task. Links that it breaks are reported. @default false */
  readonly manual?: boolean
  /** ID of an entry in `calendars`. Without it the days of the project count. */
  readonly calendarId?: string
}

/** Each limit is optional. The same date in both start fields is "must start on". */
export interface GanttConstraints {
  readonly startNoEarlierThan?: CalendarDate
  readonly startNoLaterThan?: CalendarDate
  readonly finishNoEarlierThan?: CalendarDate
  readonly finishNoLaterThan?: CalendarDate
}

export interface GanttCalendar {
  readonly id: string
  readonly isNonWorkingDay: (date: CalendarDate) => boolean
}

/** A person, a team, a room or a machine. */
export interface GanttResource {
  readonly id: string
  readonly name: string
  readonly calendarId?: string
  /** Share of each working day that can be planned. 0.5 is half days. @default 1 */
  readonly availability?: number
}

export interface GanttAssignment {
  readonly taskId: GanttTaskId
  readonly resourceId: string
  /** Share of each working day. @default 1 */
  readonly share?: number
}

/** What the functions take. The component has a prop for each. */
export interface GanttProject {
  readonly tasks: readonly GanttTask[]
  readonly dependencies?: readonly GanttDependency[]
  readonly resources?: readonly GanttResource[]
  readonly assignments?: readonly GanttAssignment[]
  readonly calendars?: readonly GanttCalendar[]
  /** The days that the project does not work. As the prop of 0.9.0. */
  readonly isNonWorkingDay?: (date: CalendarDate) => boolean
}

/** Makes an `isNonWorkingDay` from plain data. Later exceptions win. */
export function createGanttWorkWeek(options: {
  /** 0 is Sunday. */
  readonly workdays: readonly number[]
  readonly exceptions?: readonly {
    readonly start: CalendarDate
    readonly finish: CalendarDate
    readonly working: boolean
  }[]
}): (date: CalendarDate) => boolean

/** "1", "1.1", "1.2", "2" from the order and the parents. */
export function numberGanttTasks(
  tasks: readonly GanttTask[],
): ReadonlyMap<GanttTaskId, string>
```

- **Order** is still the order of `tasks`. There is no field for it.
- **Limits are separate fields** and not one type with one date, so a task can have an earliest start and a latest finish.
- **Length and dates.** What is shown is always the dates, also in the Duration column. `duration` counts when the task is planned: the start stays and the finish follows from it.
  So a loaded task from June 8 to 9 with `duration: 4` shows two days, and `replan()` makes it June 8 to 11, because of `calendar`. Every change of a start, a finish or a length on a task that has `duration` writes `schedule` and
  `duration` in one `set-task`. A task without `duration` does not get one.
- **Bad values.** A `duration`, `availability` or `share` that is not a number in its range, an unknown `calendarId` and an assignment to a missing
  task or resource are left out, with one development warning each.

#### Room for later {#gantt-0-12-later}

- **Types grow** by the [general rule](../standards/component-stability.md#types-can-grow): a minor release can add a member to any union here, and a field to what the chart gives out. The guide shows a `switch` with a default branch.
- **Hours, gone through once,** to see that nothing here has to break:
  - A schedule gets a new `kind` with a start and an end in time. The two kinds of today stay as they are.
  - `duration`, `lag` and a limit each get an optional field beside them, for the unit or the time of day. The `CalendarDate` fields keep their type and their meaning.
  - `range` stays in whole days, which are also the days that a chart with hours shows.
  - Positions are numbers of days, so an hour is 1/24. `timeline` stays a timeline of `CalendarDate`. `xOf` and `dateAtPoint` keep answering with days, and functions for a time come beside them.
  - `GanttPlannedTask` gets optional times. Float and length stay in working days.

### Changes {#gantt-0-12-changes}

With `requestChange`, everything that a person changes goes to the application through one function. One action is one call, also
when forty tasks move.

```ts
export type GanttChangeAction =
  | 'edit'
  | 'link'
  | 'assign'
  | 'add'
  | 'delete'
  | 'move'
  | 'paste'
  | 'replan'
  | 'undo'
  | 'redo'

export interface GanttChangeRequest {
  readonly action: GanttChangeAction
  /** The tasks that the person acted on, without those that followed. */
  readonly taskIds: readonly GanttTaskId[]
  /** All changes, those of linked tasks included. Apply them in this order. */
  readonly changes: readonly GanttChange[]
  /** The plan after the changes. Only with planning. */
  readonly plan?: GanttPlan
}

/**
 * The fields that change. `null` removes a field, and in `previous` it says that there was none.
 * So it survives JSON, which drops `undefined`.
 */
export type GanttTaskValues = Partial<Pick<GanttTask, 'title' | 'schedule'>> & {
  readonly [
    Key in Exclude<keyof GanttTask, 'id' | 'parentId' | 'title' | 'schedule'>
  ]?: NonNullable<GanttTask[Key]> | null
}

/** Where a task is. `beforeId: null` is the end of the parent's tasks. */
export interface GanttPosition {
  readonly parentId: GanttTaskId | null
  readonly beforeId: GanttTaskId | null
}

export type GanttChange =
  | {
      readonly kind: 'set-task'
      readonly taskId: GanttTaskId
      readonly values: GanttTaskValues
      /** The same fields before the change. */
      readonly previous: GanttTaskValues
    }
  | {
      readonly kind: 'add-task'
      readonly task: GanttTask
      readonly at: GanttPosition
    }
  | {
      readonly kind: 'remove-task'
      readonly task: GanttTask
      readonly at: GanttPosition
    }
  | {
      readonly kind: 'move-task'
      readonly taskId: GanttTaskId
      readonly to: GanttPosition
      readonly from: GanttPosition
    }
  | {
      readonly kind: 'add-dependency' | 'remove-dependency'
      readonly dependency: GanttDependency
      /** The one it is before in `dependencies`. `null` is the end. */
      readonly beforeId: string | null
    }
  | {
      readonly kind: 'set-assignments'
      readonly taskId: GanttTaskId
      readonly assignments: readonly GanttAssignment[]
      readonly previous: readonly GanttAssignment[]
    }

export type GanttOutcome =
  | {
      readonly status: 'accepted'
      /** From an ID in the request to the one that was saved, for tasks and links. */
      readonly ids?: Readonly<Record<string, string>>
      /** What was really saved, with the saved IDs, when more than IDs differs. For undo. */
      readonly changes?: readonly GanttChange[]
    }
  /** A complete sentence. Shown and announced. */
  | { readonly status: 'rejected'; readonly message: string }
  /** The person gave up in a dialog of the application. */
  | { readonly status: 'canceled' }

/** Returns a new project. Records that did not change keep their identity. */
export function applyGanttChanges(
  project: GanttProject,
  changes: readonly GanttChange[],
  /** `ids` as in the outcome: new tasks and links, and all that name them, get the saved IDs. */
  options?: { readonly ids?: Readonly<Record<string, string>> },
): GanttProject

/** The changes that take these back, in the right order. */
export function invertGanttChanges(
  changes: readonly GanttChange[],
): readonly GanttChange[]

/** A `set-task` with `previous` filled in. For own columns and buttons. */
export function setGanttTask(
  task: GanttTask,
  values: GanttTaskValues,
): GanttChange
```

- **Outcomes work as in the [Scheduler](/specs/scheduler#scheduler-requests).** The application updates its data before or in the same tick as it
  accepts. A function that throws, a promise that rejects or a value that is no outcome counts as rejected, with `messages.requestFailed`.
- **While the answer is pending** the chart shows the requested state with `data-gantt-pending`, and no other change can start: cells don't open, bars don't drag.
  Moving, scrolling, zoom and expanding work. An application that wants no wait accepts at once, saves in the background, and on a
  failure puts the old data back with a `taskErrors` entry.
- **Accepted:** the chart shows the application's data, whatever it is. **Rejected:** everything glides back and the message stays at the task
  until its next change. **Canceled:** the same without a message.
- **Same change, same request.** A cell, the **Edit dates** dialog, a drag and a menu entry that do the same thing send equal requests. There is no field that
  tells them apart.
- **Nothing changed, nothing requested.** A value equal to the old one calls nothing.
- **With planning, every request is planned first,** except `undo` and `redo`. A deleted or moved task can change the dates of its parents, and those changes are in the same request.
- **New IDs** come from `createId` of the feature. By default it is `crypto.randomUUID()`, and where that is missing, as on a page without HTTPS, an ID from `crypto.getRandomValues()`. An own `createId` must give IDs that are unique across tasks and links, because `ids` is one map for both. An application whose server gives
  the IDs returns `ids`. Focus, selection, open parents and every step for undo and redo then use the saved ones. That also holds for an undo that brings a deleted task back under another ID.
- **Equal** means: text, numbers and booleans by value, dates by date, schedules and limits by their fields, and a field that is missing like one that is `null`. Assignments of a task are compared without their order, and `meta` by its content, for plain objects and
  arrays. Objects are never compared by identity, because data that is loaded again is new objects.
- **Where a rejection shows.** At the first of `taskIds` that is still there. For tasks that were to be added or pasted, at the task below which they would be, and in an empty chart in place of the `empty` text. The message of a rejection stands before a
  `taskErrors` entry for the same task, until that entry is replaced by a new one, as [today](#rejection-and-acceptance).
- **With `requestChange`**, `edit-request` is not emitted and `startDependency` is not called. Both are deprecated from 0.12.0 on, work through all of 1.x and say so in their TSDoc, without a warning at run time.
- **Link handles** are on with `startDependency`, as today. With `requestChange` they are on when the table has `ganttPredecessorsColumn`, because that is the same action by keyboard. An application that sets `linkHandles` without that
  column [must have a form](#gantt-additions-0-10) for links, and gets a development warning that says so.
- **Without `requestChange`** both work as in 0.11.0, and a feature that needs `requestChange` is off and says so with a development warning.
- **`editable`** still says per task if a person can change it. It is checked for each task that they act on, and for each task below one that is deleted. Links can be drawn from and to every task, as today. A task that only follows
  a link moves also when it is not editable, as in [0.10.0](#gantt-additions-0-10-functions). The application can reject the request.

### Planning rules {#gantt-0-12-rules}

```ts
export function planGantt(
  project: GanttProject,
  options?: {
    /** The tasks that changed. Only they and what follows from them can move. Omit for all tasks. */
    readonly changed?: readonly GanttTaskId[]
    /** See "Gaps". @default 'keep' */
    readonly gaps?: 'keep' | 'close'
    /** Critical at this much total float or less. @default 0 */
    readonly criticalFloat?: number
  },
): GanttPlan

export interface GanttPlan {
  /** Every task that has dates, parents included. */
  readonly tasks: ReadonlyMap<GanttTaskId, GanttPlannedTask>
  /** The tasks that move, and why. */
  readonly moves: readonly GanttPlannedMove[]
  /** The same moves as changes for the application. */
  readonly changes: readonly GanttChange[]
  readonly conflicts: readonly GanttPlanConflict[]
  /** Links that were not counted, as in 0.10.0. */
  readonly problems: readonly GanttPlanProblem[]
  /** Last finish of all tasks, or `null` without dates. */
  readonly finish: CalendarDate | null
}

export interface GanttPlannedTask {
  readonly schedule: GanttScheduledDates
  /** Working days. 0 for a milestone. */
  readonly duration: number
  /** The earliest and the latest dates that the links and limits allow. */
  readonly early: GanttScheduledDates
  readonly late: GanttScheduledDates
  /**
   * Working days it can slip before the plan ends later or a limit breaks. Negative when it is late.
   * `null` in a circle, or when its calendar has no working day.
   */
  readonly totalFloat: number | null
  /** Working days it can slip before another task has to move. Never negative. `null` as above. */
  readonly freeFloat: number | null
  readonly critical: boolean
  /** Working days after its deadline, 0 when it keeps it or has none. */
  readonly daysLate: number
}

export interface GanttPlannedMove {
  readonly taskId: GanttTaskId
  readonly from: GanttSchedule
  readonly to: GanttScheduledDates
  readonly because:
    | { readonly kind: 'link'; readonly dependencyId: string }
    | { readonly kind: 'constraint' | 'calendar' | 'children' }
}

export type GanttPlanConflict =
  /** The task starts or ends too early for this link. */
  | {
      readonly kind: 'link'
      readonly taskId: GanttTaskId
      readonly dependencyId: string
      /** The first dates that would keep the link. */
      readonly allowed: GanttScheduledDates
    }
  /** The task is outside one of its own limits. */
  | { readonly kind: 'constraint'; readonly taskId: GanttTaskId }
  /** Its calendar has no working day near its dates. */
  | { readonly kind: 'calendar'; readonly taskId: GanttTaskId }
```

`GanttPlanProblem` gets `cycle?: readonly GanttTaskId[]`, the tasks of the circle in order.

- **What a link asks** is the [table of 0.10.0](#gantt-additions-0-10-functions), with lag in calendar days.
- **Order of rules.** First the task's own limits, then its links, then working days. A task starts on the first working day that
  keeps all of them, and keeps its number of working days.
- **A limit wins over a link.** When a link asks for a later date than `startNoLaterThan` or `finishNoLaterThan` allows, the task goes to the last date
  the limit allows and the link is a conflict. So a booked inspection stays booked.
- **A limit on a day off** counts as the nearest working day inside it: an earliest date as the next one, a latest date as the one before. When limits exclude each other, the one that says "no later than" wins. A task that only follows stays while its dates keep its limits as written.
- **Conflicts** are all links and limits that the dates of the plan break, whatever the reason: a manual task, a limit that won, or a plan that nobody has replanned yet.
- **`changed: []`** moves nothing. It gives float, the critical path, days late and conflicts for the dates as they are, and that is what the chart shows before anyone changes something.
- **Manual tasks** stay where they are. What comes after them counts with their dates.
- **Gaps.** `keep` uses free time between tasks first: a successor moves only when its link would break, and nothing ever moves
  earlier. `close` also pulls a successor back to the first date that its links and limits allow. In both, a task that nothing comes before stays where it is.
- **Late dates** count back from the plan's finish, and from a task's own deadline or latest date when that is earlier. `totalFloat` equals
  `findGanttSlack` for a plan without limits, deadlines, manual tasks and calendars of single tasks, [where that count is exact](#gantt-additions-0-10-functions). `findGanttSlack` knows only the calendar of the project.
- **Parents** span the tasks below them. Their own dates, `manual` and `constraints` are ignored. A parent is critical when a task below it is, and has the smallest float of them. Its
  `deadline` counts.
- **Circles** don't stop the rest. Their tasks keep their dates, and their float is `null`.
- **A calendar without working days,** such as `workdays: []`, never blocks the plan. The search ends after 3,660 days, as in 0.10.0. The task then keeps its dates like a manual one, its float is `null`, and it is a conflict of the kind `calendar`. No working day is made up for it.
- **Progress** changes nothing: finished work can still move. The application rejects that if it is wrong.
- **Pure and complete.** The input is never changed. The same call on a server gives the same plan. The three functions of 0.10.0 stay as they are.

#### Worked schedules {#gantt-0-12-worked}

Each one is a test. All dates are in June 2027, and links are `finish-to-start`.

| Case                      | Plan                                                                                                                                               | Change                                                 | Result                                                                                                                        |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Free time first           | Every day is worked. Design ends June 3, Build is June 10 to 11.                                                                                   | Design ends June 5. Then June 10.                      | Nothing else moves. Then Build moves to June 11 to 12, because of the link from Design.                                       |
| The same, `gaps: 'close'` | The same                                                                                                                                           | Design ends June 5.                                    | Build moves to June 6 to 7.                                                                                                   |
| A booked date             | Every day is worked. Build is followed by Inspection, a milestone that must be on June 11, and by Docs, June 11 to 12.                             | Build ends June 11.                                    | Inspection stays and its link is a conflict, `allowed` June 12. Docs moves to June 12 to 13.                                  |
| A day off                 | Monday to Friday, June 7 is a holiday. Paint has 2 working days.                                                                                   | Paint starts Friday, June 4.                           | Paint is June 4 to 8. Its successor starts June 9 at the earliest.                                                            |
| A circle                  | Design, Build, Review, and back to Design. Docs is not linked.                                                                                     | Any                                                    | The three links are problems with `cycle: ['design', 'build', 'review']`. Docs has float.                                     |
| The calendar changes      | Every day is worked. Build has `duration: 2`, June 10 to 11, and Review is June 12.                                                                | June 11 becomes a day off, then the plan is replanned. | Build is June 10 to 12, and Review starts June 13.                                                                            |
| A limit on a day off      | Monday to Friday, June 7 is a holiday. Paint has 2 working days and must start on June 7.                                                          | Paint is replanned                                     | Paint is June 4 to 8, and its limit is a conflict. With only "start no later than June 7" it is the same, without a conflict. |
| Nobody replanned          | Design is June 1 to 4, Build June 3 to 4 and may not start before June 8.                                                                          | None, `changed: []`                                    | Nothing moves. The link and the limit of Build are both conflicts.                                                            |
| No working day            | Paint has 2 working days, June 4 to 5, and a calendar with `workdays: []`. Its successor Clean is June 6, in a calendar where every day is worked. | Any                                                    | Both stay. Paint is a conflict of the kind `calendar` and has no float.                                                       |
| A deadline                | The [cascade of 0.10.0](#gantt-additions-0-10-traces), with a deadline of June 14 for Launch.                                                      | Design ends June 7.                                    | Four tasks move. Launch is June 15, one working day late, and Design, Build, Review and Launch have a total float of −1.      |

### Planning on the chart {#gantt-0-12-planning}

```ts
export interface UseGhostGanttPlanningOptions {
  /** @default 'keep' */
  gaps?: MaybeRefOrGetter<'keep' | 'close' | undefined>
  criticalFloat?: MaybeRefOrGetter<number | undefined>
  /** Marks critical tasks and links, and makes the others quieter. @default false */
  showCritical?: MaybeRefOrGetter<boolean | undefined>
  /** Draws the total float behind each bar. @default false */
  showFloat?: MaybeRefOrGetter<boolean | undefined>
  messages?: MaybeRefOrGetter<Partial<GhostGanttPlanningMessages> | undefined>
}

export interface UseGhostGanttPlanningReturn extends GanttFeature {
  /** The plan that is on the screen, also during a drag. */
  plan: ComputedRef<GanttPlan | null>
  /** Requests what `planGantt` would change now. `false` when there is nothing to do. */
  replan: () => boolean
}
```

**User task.** A planner pulls the end of Roof repair and sees what that does to the opening before letting go.

- **While dragging,** every task that has to move glides to its new dates, and so do links, parents, float and the critical path. The dragged bar follows the pointer, and a
  dashed slot shows the dates it will get.
- **The tooltip says it in words:** the new dates, "Waits for Design" when a link or a limit holds the task back, and "The plan ends 3 working days later".
- **On release** there is one request with everything that moved. `Escape` puts all of it back.
- **Cells and the dialog do the same.** A start that a link does not allow becomes the first allowed date, in the request and on the screen, and is announced: "Build waits for
  Design. It starts June 4."
- **Dragging later with `gaps: 'close'`** also sets `startNoEarlierThan` to the new start, because the plan would otherwise pull the task back. Dragging it back to the first
  allowed date removes that. With `keep` no limit is set.
- **A parent** can't be dragged, resized or given dates while planning is on, because its tasks give them.
- **Data that changes during a drag** is planned again at once. The drag ends only when the dragged task itself changed or is gone, as today. So a release never requests a plan
  made from old data.
- **Past the end of `range`.** While someone drags, and until the answer is there, the chart reaches as far as the tasks that move, so nobody loses sight of them. After that `range` counts again, and bars beyond it are cut with
  `data-clipped-finish`, as today. An application that shows the whole plan makes its `range` larger with `request.plan.finish` in the same tick.
- **Without `requestChange`** planning only draws: float, the critical path, deadlines and conflicts of the data as it is. Likewise the table is then read-only.
- **Nothing happens by itself.** A loaded plan that breaks its links is shown as it is, with the conflicts marked. `replan()` asks for the repair, with the action `replan`.
- **Shown:** critical by a thicker edge and the word "Critical" in its row, never by color alone. Float as a hatched tail. A deadline as a marker, which says "2 working days late" in the tooltip and the
  row. A limit as a small bracket at its date. A conflict as a dashed link with a warning sign.
- **Off screen and at any zoom** a plan is the same. A bar can be dragged when a day is at least 6px wide. Below that, people edit cells or zoom in.

### The table {#gantt-0-12-table}

```ts
export interface GanttTableColumn<TDraft = string> {
  /** Unique. */
  readonly id: string
  readonly header: string
  /** The text of the cell. */
  readonly text: (task: GanttTask, context: GanttColumnContext) => string
  readonly align?: 'start' | 'end'
  /** In pixels. */
  readonly width?: number
  /** Without it the column is read-only. */
  readonly edit?: {
    readonly toDraft: (task: GanttTask, context: GanttColumnContext) => TDraft
    /** The changes that a draft means, or why it can't be used. An empty array is no change. */
    readonly toChanges: (
      draft: TDraft,
      task: GanttTask,
      context: GanttColumnContext,
    ) => readonly GanttChange[] | { readonly message: string }
    readonly isEditable?: (
      task: GanttTask,
      context: GanttColumnContext,
    ) => boolean
    /** Reads pasted text. Needed when the draft is not text. Without it nothing can be pasted there. */
    readonly fromText?: (
      text: string,
      task: GanttTask,
      context: GanttColumnContext,
    ) => { readonly draft: TDraft } | { readonly message: string }
    readonly inputMode?: 'text' | 'numeric' | 'decimal'
    /** An own editor. It gets the draft as `modelValue`. @default a text field */
    readonly editor?: Component
  }
}

export interface GanttColumnContext {
  readonly project: GanttProject
  readonly planned: GanttPlannedTask | undefined
  /** "1.2" */
  readonly number: string
  readonly hasChildren: boolean
  readonly locale: string
}

export interface UseGhostGanttTableOptions {
  /** The columns after Task. They replace the prop `columns`. */
  columns: MaybeRefOrGetter<readonly GanttTableColumn<any>[]>
  /** `v-model` style: IDs in order. Columns that are not named come last. */
  order?: Ref<readonly string[]>
  hidden?: Ref<readonly string[]>
  widths?: Ref<Readonly<Record<string, number>>>
  /** A printable key opens the editor with it. @default true */
  editOnType?: MaybeRefOrGetter<boolean | undefined>
  messages?: MaybeRefOrGetter<Partial<GhostGanttTableMessages> | undefined>
}
```

Ready-made columns, each its own export, so an application carries only those it names: `ganttNumberColumn`, `ganttStartColumn`, `ganttFinishColumn`, `ganttDurationColumn`,
`ganttProgressColumn`, `ganttPredecessorsColumn`, `ganttDeadlineColumn`, `ganttConstraintsColumn`, `ganttManualColumn`, `ganttTotalFloatColumn`, `ganttFreeFloatColumn` and `ganttResourcesColumn`.

**User task.** A planner types a new length for Build, tabs on, and never leaves the table.

- **Cells get the focus,** as in [`GhostDataGrid`](/specs/data-grid#grid-keyboard-semantics), whose [navigation](/specs/data-grid#grid-keyboard-navigation-keys) and [edit keys](/specs/data-grid#grid-keyboard-edit-mode) it
  uses, with [type to edit](/specs/data-grid#grid-type-to-edit) on. Without this feature rows keep the focus (D1) and the keys of 0.11.0.
- **The task cell opens and closes its parent:**

  | Key on a task cell        | Parent is closed | Parent is open | No children   |
  | ------------------------- | ---------------- | -------------- | ------------- |
  | Arrow to the inline end   | Opens it         | Next cell      | Next cell     |
  | Arrow to the inline start | Previous cell    | Closes it      | Previous cell |

- **Selection.** `Space` toggles the task, as in 0.11.0. With `selectionMode="multiple"`, `Shift` with up or down extends it, and a click on a number cell selects the row, with `Shift` or `Ctrl`/`Cmd` for several. Editing never changes the
  selection.
- **Task** is always there, and its editor changes `title`. An empty title is refused.
- **Start, finish, deadline** use the field of `GhostDatePicker`: typed dates in the locale, and `Alt+ArrowDown` for the calendar. Clearing start or finish makes the task
  unscheduled. A new start keeps the length, and a new finish changes it.
- **Duration** takes whole working days. 0 makes a milestone, and a number from 1 makes a milestone a task again. On a task without dates it only sets `duration`.
- **Predecessors** are written with task numbers: `1.2`, `1.2 SS`, `1.2 FS+2d; 1.4`. FS is finish to start and can be left out, SS, FF and SF are the other types. The codes come from `messages`. Lag is in calendar
  days. A number without a task, a task's own number, a link that is there twice and a circle are refused with a sentence that names the tasks.
- **Resources** are written as names with an optional share: `Mei Chen, Tom Walsh 50%`, with suggestions from `resources`.
- **A refused draft** keeps the editor open with the message below it, when `toChanges` refuses it. When the application rejects, the cell shows the message and opens again with the
  [rejected text](/specs/data-grid#grid-rejected-draft-amendment), as in the data grid.
- **Column layout.** People drag a header's edge to resize and a header to reorder. By keyboard, headers are part of the grid: up from the first row reaches them, `Alt+Shift` with an
  arrow moves the column, and `Alt` with an arrow changes its width by 16px. Hiding is the application's control, or the header menu with [menus](#gantt-0-12-menu).
- **Own columns** change `meta` or any field, or other tasks. What `toChanges` returns is planned and requested like a built-in edit. For example:

  ```ts
  const roomColumn: GanttTableColumn = {
    id: 'room',
    header: 'Room',
    text: (task) => String(task.meta?.room ?? ''),
    edit: {
      toDraft: (task) => String(task.meta?.room ?? ''),
      toChanges: (draft, task) =>
        rooms.has(draft)
          ? [setGanttTask(task, { meta: { ...task.meta, room: draft } })]
          : { message: `There is no room "${draft}".` },
    },
  }
  ```

### Keyboard and screen readers {#gantt-0-12-accessibility}

- **The table is the chart in words.** It is the `treegrid`, and the only part with rows and cells. The timeline is `aria-hidden`, as today, and holds no Tab stop. Everything it shows is in a cell or in the description of the task.
- **With cells focused,** the description sits on the task cell: critical, float, deadline, limits, conflicts, links, people and the error. With rows focused it is on the row, as in 0.11.0. So nobody hears
  it on every arrow key through the other cells.
- **With only the chart in view** the table stays in the accessibility tree, and the focus moves by rows: the row and its bar show the focus ring, the keys are those of 0.11.0, and `Enter` opens **Edit dates**. Opening the table again brings the
  last focused cell back.
- **Tab stops of the whole chart:** the table, the divider, and the panel when it is used. In that order.
- **Announced,** politely: the outcome, with the number of other tasks that moved and the plan's new end ("Build: June 8 to June 11. 3 more tasks moved. The plan ends June 15, 2 working days later."), why a date was held back, the new place after a
  move, and undo and redo with what they did. A drag announces nothing until its outcome, as today.
- **No key for one hand only.** Every drag has a path by keyboard: dates and lengths in cells, links in Predecessors, people in Resources, order and level by keys, the divider, columns and zoom by keys.

| Key, outside an editor                               | Does                                                | Needs     |
| ---------------------------------------------------- | --------------------------------------------------- | --------- |
| `Insert`, or `Ctrl`/`Cmd` + `Enter`                  | Adds a task below the focused one                   | Structure |
| `Ctrl`/`Cmd` + `Delete` or `Backspace`               | Deletes the selected tasks, or the focused one      | Structure |
| `Alt+Shift` + up or down                             | Moves the task among its siblings                   | Structure |
| `Alt+Shift` + inline end or start                    | Indents or outdents the task                        | Structure |
| `Ctrl`/`Cmd` + `C`, `X`, `V`                         | Copies, cuts and pastes tasks                       | Clipboard |
| `Ctrl`/`Cmd` + `Z`, with `Shift` or `Ctrl+Y` to redo | Undoes and redoes                                   | History   |
| `Shift+F10` or the menu key                          | Opens the menu for the focused task, cell or header | Menu      |
| `Alt` + `+`, `-`, `0`                                | Zooms in, out, or to the whole plan                 | nothing   |

Each feature takes `keys: false` to leave its keys to the application. On a header cell, `Alt+Shift` moves the column instead.

### Structure {#gantt-0-12-structure}

`useGhostGanttStructure({ createTask?, createId?, canMove?, keys?, messages? })` returns `add(position?)`, `remove(ids?)`, `indent(ids?)`, `outdent(ids?)` and `move(ids, position)`, each `false` when it can't be done. Without IDs they act on the
selected tasks, or the focused one.

- **Add** requests an unscheduled task named "New task" below the focused one, at its level, or as its first child when it is an open parent. It is `editable`. `createTask(position)` supplies other values. When it is accepted, the focus is on its task cell, with the
  editor open and the name selected.
- **Delete** takes the tasks below, their links and assignments with it, in one request. There is no question before it: undo brings it back, and an application without undo asks in `requestChange` and can answer `canceled`.
- **Indent** makes the task the last child of the sibling above it. **Outdent** puts it after its parent. Its own children go along. The tasks that followed it under the old parent stay there.
- **A task that becomes a parent** keeps its fields, but planning ignores its dates, limits and links that a [parent can't have](#gantt-additions-0-10-functions), which are reported as problems.
- **Dragging a row** starts at the grip in the number or task cell, with a mouse at once and by touch after the usual hold. A line shows the place, and its indentation the level, which follows the pointer sideways. A task can't go into itself or a task below it.
  Resting on a closed parent for 600ms opens it.
- **Focus** stays on the moved task. After a delete it follows [the recovery order](#gantt-focus-recovery), in the same column.
- **`canMove(taskIds, position)`** lets the application forbid places before they are offered.

### Clipboard {#gantt-0-12-clipboard}

`useGhostGanttClipboard({ createId?, keys?, messages? })` returns `copy()`, `cut()` and `paste(text?)`.

- **Copies** the selected tasks, or the focused one, with the tasks below. As text it is one line for each task with the visible columns, separated by tabs, and a header line, so it pastes into a spreadsheet. The same browser also gets links and people.
- **Pastes** after the focused task, at its level, as one request with new IDs. Links among the copied tasks are kept, the others are dropped.
- **From a spreadsheet:** columns are matched by header when the first line has the header of Task, and otherwise by position from Task on. Each value goes through the column's `fromText`, if it has one, and then `toChanges`. One that it refuses is left out, and the announcement says so: "4 tasks pasted.
  2 values could not be read."
- **Text that starts with `=`** is copied as it is, as in the [data grid](/specs/data-grid): changed text would not paste back the same. The guide says so. A [CSV file](#gantt-0-12-csv) has the guard.
- **In an open editor** the keys belong to the text.
- **Cut** deletes at once, in one request, and only after the clipboard has the data.

### Menu {#gantt-0-12-menu}

`useGhostGanttMenu({ items?, keys?, messages? })` opens [`GhostContextMenu`](/specs/context-menu) on a task, bar, link, header or the empty area, by right-click, by key, and in the table by a long press.

```ts
export interface GanttMenuItem {
  readonly id: string
  readonly label: string
  readonly group?: string
  readonly shortcut?: string
  readonly disabled?: boolean
  readonly danger?: boolean
  readonly run: () => void
}

export type GanttMenuTarget =
  | {
      readonly kind: 'task'
      readonly task: GanttTask
      readonly taskIds: readonly GanttTaskId[]
    }
  | { readonly kind: 'dependency'; readonly dependency: GanttDependency }
  | { readonly kind: 'column'; readonly columnId: string }
  | { readonly kind: 'empty'; readonly date: CalendarDate | undefined }

/** Gets the built-in entries for the features in use, and returns what to show. */
type Items = (
  defaults: readonly GanttMenuItem[],
  target: GanttMenuTarget,
) => readonly GanttMenuItem[]
```

An empty list opens nothing and leaves the browser's own menu. The focus goes back to where the menu was opened, or to the place that the entry's action defines.

### Undo and redo {#gantt-0-12-history}

```ts
export interface UseGhostGanttHistoryReturn extends GanttFeature {
  undo: () => boolean
  redo: () => boolean
  canUndo: Readonly<Ref<boolean>>
  canRedo: Readonly<Ref<boolean>>
  /** Newest last. `label` is a sentence, such as "Build changed". */
  steps: Readonly<
    Ref<
      readonly {
        readonly label: string
        readonly request: GanttChangeRequest
      }[]
    >
  >
  clear: () => void
}
```

- **A step is an accepted request,** with the changes of the outcome when it has some. `limit` is 100 by default. A new change clears what could be redone.
- **Undo is a request,** with the action `undo` and the inverted changes. It is not planned again, so the old dates come back exactly. When the application rejects it, the step stays.
- **Changes from outside.** Before an undo, the chart compares the fields, places and links that the step would put back with the data. When one of them is no longer [equal](#gantt-0-12-changes) to what the step left, the step is dropped with a message: "Build was
  changed since. This step can't be undone." Nothing is overwritten. The step before it can still be tried.
- **In an open editor** the keys undo typing.
- **Not in it:** selection, expanding, zoom, the divider and column layout.

### People and their load {#gantt-0-12-people}

```ts
export function sumGanttWorkload(
  project: GanttProject,
  options: {
    readonly range: GanttRange
    readonly unit: 'day' | 'week' | 'month'
  },
): readonly GanttWorkload[]

export interface GanttWorkload {
  /** `null` is work that nobody is assigned to. */
  readonly resourceId: string | null
  readonly periods: readonly {
    readonly start: CalendarDate
    readonly finish: CalendarDate
    /** Planned and possible full days. */
    readonly planned: number
    readonly available: number
    /** Days on which more is planned than possible. */
    readonly overbookedDays: number
    readonly taskIds: readonly GanttTaskId[]
  }[]
}
```

- **A day is overbooked** when the shares of that day add up to more than `availability`. A day off of the person has 0 available. A week is marked when one of its days is, so a free Friday does not hide a full Monday.
- **Counted:** days that the task works, for tasks without children. Milestones and tasks without dates add no days. Work without people has its own row, which counts tasks at a share of 1, has no limit and is never overbooked.
- **`GhostGanttWorkload`** is the panel for the slot `panel`. It shares dates, scroll and zoom with the chart, in days, weeks or months by zoom. Its height is a model, `v-model:size` in pixels, with a handle like the [divider](#gantt-0-12-divider). Its rows are
  people, with bars for the load, a line for what is possible, and a hatch where it is more.
- **In words.** Each person is a button with a name such as "Mei Chen, overbooked on 6 days". It opens the list of overbooked periods, each with its tasks, and a task in the list moves the focus to its row. The drawing itself is `aria-hidden`. A click on a bar opens the same list
  at that period.
- **`GhostGanttResources`** draws initials for the slot `bar-end`, and the full names are in the description.
- **Nothing is moved or refused** because someone is overbooked. Calendars of people do not change dates of tasks.

### The divider {#gantt-0-12-divider}

| Prop           | Type     | Default     | Contract                                                                                      |
| -------------- | -------- | ----------- | --------------------------------------------------------------------------------------------- |
| `split`        | `number` | `undefined` | Share of the table in percent, `v-model:split`. 0 is only the chart, 100 only the table.      |
| `defaultSplit` | `number` | `undefined` | Without it the table is as wide as its columns, up to 60%, and under `40rem` as wide as Task. |

- **Target.** The line is thin, and its target is 24px wide, or 44px with a coarse pointer.
- **Ends.** Less than 48px from an end it snaps there on release. The handle stays visible and can be pulled back. At 100 the timeline draws nothing.
- **Semantics** of [`GhostSplitter`](/specs/splitter#accessibility-contract): a `separator` with the name "Table width", its value in percent, and "Only the chart" or "Only the table" as value text at the ends.
- **Keys:** arrows move by 5%, `Home` and `End` go to the two ends, and `Enter` switches between the last width with both in view and the nearest end. `Escape` cancels a drag.
- **Events.** `update:split` during a drag, and `split-end` once when it is over, to save it. A change of the window's size emits nothing.
- **Focus** that was in a table that closes stays on its row. Focus never goes to the divider by itself.

### Props, slots and methods {#gantt-0-12-api}

New on `GhostGantt`, and the same on `GhostGanttRoot`:

| Prop                                    | Type                                                                         | Default      | Contract                                                                                                   |
| --------------------------------------- | ---------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------- |
| `features`                              | `readonly GanttFeature[]`                                                    | `[]`         | What the composables above return, [read once](#gantt-0-12-features).                                      |
| `requestChange`                         | `(request: GanttChangeRequest) => GanttOutcome \| PromiseLike<GanttOutcome>` | `undefined`  | [Changes](#gantt-0-12-changes)                                                                             |
| `linkHandles`                           | `boolean`                                                                    | `undefined`  | [When they are on](#gantt-0-12-changes)                                                                    |
| `calendars`, `resources`, `assignments` | arrays of the types above                                                    | `[]`         | [Data](#gantt-0-12-data)                                                                                   |
| `zoom`, `defaultZoom`                   | `number`                                                                     | `undefined`  | Width of a day in pixels, `v-model:zoom`. Without it `timeScale` decides, as today.                        |
| `minZoom`, `maxZoom`                    | `number`                                                                     | `0.2`, `120` | The limits of every zoom.                                                                                  |
| `zoomable`                              | `boolean`                                                                    | `true`       | `false` leaves the wheel, two fingers and the `Alt` keys alone. The exposed methods and `zoom` still work. |
| `split`, `defaultSplit`                 | `number`                                                                     | `undefined`  | [Divider](#gantt-0-12-divider)                                                                             |
| `barLabels`                             | `'auto' \| 'none'`                                                           | `'auto'`     | The title in the bar, or beside it when it does not fit. The `bar` slot replaces it.                       |
| `tooltips`                              | `boolean`                                                                    | `true`       | A tooltip for bars, on hover, on a tap, and while dragging. `Escape` hides it.                             |

| Slot      | Props                                                                                                               | Contract                                                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `bar-end` | `GanttTaskSlotProps`                                                                                                | After the bar and a title beside it. Drawing only.                                               |
| `tooltip` | `GanttTaskSlotProps & { planned?: GanttPlannedTask, preview?: GanttPlan }`                                          | Content of the tooltip. What it says must also be in the row.                                    |
| `layer`   | `{ xOf: (date: CalendarDate) => number, rowOf: (id: GanttTaskId) => { top: number, height: number } \| undefined }` | Own drawings in the timeline, under the bars, such as a phase or a release freeze. Drawing only. |
| `panel`   | none                                                                                                                | Below the rows, always in view.                                                                  |

Exposed, besides `focusTask` and `announce`: `zoomIn()`, `zoomOut()`, `zoomToFit()`, `scrollToDate(date)`, `request(action, changes)` as in [`useGhostGantt`](#gantt-0-12-parts), and `focusCell(taskId, columnId)` with the table feature. So a button
beside the chart that sets all selected tasks to 50% is one request and one step for undo.

#### Width of a day {#gantt-0-12-day-width}

- **Until something zooms, nothing changes.** Without `zoom` and `defaultZoom` the width comes from CSS: `--ghost-gantt-day-width` when the application sets it, otherwise the recipe by density and time scale. The header units come from `timeScale`, on the server too. The chart
  reads the width once it is in the page, so that the first zoom starts from it.
- **Once it has a number,** from `zoom`, `defaultZoom` or a person who zooms, that number sets the width and the header units, and `--ghost-gantt-day-width` has no effect. A change of `timeScale` hands the width back to CSS and glides there.
- **The [print preview](#gantt-print-amendment)** sets the variable for each sheet and no `zoom`, so it works as it is.
- **`update:zoom`** comes once for a button, a key or `zoomToFit`, with the target, when the glide starts. With the wheel and two fingers it comes at most once in a frame. A `zoom` that the application sets glides too, and emits nothing.
- **`--ghost-gantt-task-width`** stays the width of Task, until `widths` has one. Under 40rem the other columns stay hidden while the table is not wider than Task. Once it is pulled wider they are there. With the table feature they always are, and the table
  [scrolls sideways](/plans/planning-timeline#wide-tables).

#### Features are read once {#gantt-0-12-features}

- **In the first render,** in any order. A second one of a kind is left out, with a development warning.
- **For a reader without rights** the same features stay: without `requestChange`, or with tasks that are not `editable`, they show and do not change. To add or take one away later, give the chart another `key`.
- **One chart each.** A feature that is in use by another chart is left out there, with a warning. It is free again when its chart is gone.

#### Range and messages

- **`range`** is still required and is the end of scrolling. `zoomToFit` shows all tasks, or the range when it is shorter.
- **Messages.** Each feature has its own, so that text for an unused one is not in the application. `GanttMessages` gets `requestFailed`, `pending`, `outcome`, `splitLabel`, `splitOnlyChart` and `splitOnlyTable`.

### Parts {#gantt-0-12-parts}

`GhostGantt` is exactly this, and an application can write its own:

```vue
<GhostGanttRoot
  aria-labelledby="plan"
  v-bind="project"
  :range
  :features
  :request-change="save"
>
  <GhostGanttView>
    <GhostGanttTable />
    <GhostGanttDivider />
    <GhostGanttTimeline>
      <GhostGanttGrid />
      <GhostGanttLinks />
      <GhostGanttBars />
    </GhostGanttTimeline>
    <template #panel><slot name="panel" /></template>
  </GhostGanttView>
  <GhostGanttEditor />
  <GhostGanttTooltip />
</GhostGanttRoot>
```

- **`GhostGanttRoot`** holds the state and can contain the application's own buttons anywhere. **`GhostGanttView`** is the [one scroll surface](/plans/planning-timeline#scrolling).
  The name on the root names the treegrid, and the scroll surface around it, which is a `region` and no Tab stop.
- **Leave out or replace** everything except `GhostGanttRoot`, `GhostGanttView` and `GhostGanttTable`. The table carries the text and the keys, so a layout that shows only the chart uses `:split="0"`, and a layout without it logs a diagnostic.
- **`GhostGanttEditor`** is the Edit dates dialog, as `GhostSchedulerEditor` is that of the scheduler. A layout without it loads no dialog, date picker or calendar. It shows a form of its own while `editing` has an ID, or its table edits dates in cells. With editable tasks and neither of them, dates have no way by keyboard, and a development warning says so.
- **Slots** `task`, `cell` and `empty` are on `GhostGanttTable`, `bar` and `bar-end` on `GhostGanttBars`, `tooltip` on `GhostGanttTooltip`. `GhostGantt` passes them on.
- **Features draw in the parts that are there.** Planning marks `GhostGanttBars` and `GhostGanttLinks`. An application that replaces them draws that itself from `planning.plan`, and places it with `timeline.xOf` and the `top` and `height` of a row.
- **Own bars that can be dragged** use the slot `bar`: the chart keeps the lane, the edges and the gesture, and the slot fills the bar. A part that replaces `GhostGanttBars` has no gestures of the chart, and sends what it does with `request`.

`useGhostGantt()`, in a child of `GhostGanttRoot`, is for own parts:

```ts
export interface UseGhostGanttReturn {
  /** Rows that are not in a closed parent, in order. */
  rows: ComputedRef<readonly GanttRow[]>
  /** Those that are mounted. All of them without a row window. */
  mountedRows: ComputedRef<readonly GanttRow[]>
  /** Zoom, visible dates and positions. */
  timeline: UseGhostTimelineReturn<CalendarDate>
  /** The data on the screen: with a drag or a pending request, as it would be after it. */
  shown: ComputedRef<GanttProject>
  pending: Readonly<Ref<boolean>>
  selected: Readonly<Ref<readonly GanttTaskId[]>>
  /** ID of the task whose dates are being edited, or `null`. */
  editing: Readonly<Ref<GanttTaskId | null>>
  /** As `Enter` and Edit dates do. `false` if the task can't be edited now. */
  openEditor: (id: GanttTaskId) => boolean
  /** Ends editing and gives the focus back to the row. */
  closeEditor: () => void
  /** Plans the changes, calls `requestChange` and announces the outcome. */
  request: (
    action: GanttChangeAction,
    changes: readonly GanttChange[],
  ) => Promise<GanttOutcome>
  focusTask: (id: GanttTaskId) => boolean
  announce: (message: string) => void
}

export interface GanttRow {
  readonly task: GanttTask
  readonly number: string
  /** From 1. */
  readonly level: number
  /** `undefined` without children. */
  readonly expanded: boolean | undefined
  readonly top: number
  readonly height: number
}
```

`GanttFeature` is opaque: only GhostVue's composables make one. An own feature uses `useGhostGantt`.

### Styles {#gantt-0-12-styles}

| Path in `@ghostvue/themes/recipes/` | For                                                                                                                      | Limit    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------- |
| `gantt.css`                         | `GhostGantt` without features, and its print: rows, divider, timeline, bars, links, tooltip. The path of today (4,900 B) | 6,400 B  |
| `gantt-table.css`                   | `useGhostGanttTable`                                                                                                     | 1,500 B  |
| `gantt-planning.css`                | `useGhostGanttPlanning`                                                                                                  | 1,000 B  |
| `gantt-structure.css`               | `useGhostGanttStructure`                                                                                                 | 500 B    |
| `gantt-people.css`                  | `GhostGanttWorkload`, `GhostGanttResources`                                                                              | 1,100 B  |
| `gantt-all.css`                     | All of the above                                                                                                         | 10,300 B |

Each one works alone after `gantt.css`, in any order, and has its own print rules. The menu uses the styles of `GhostContextMenu`. The [hooks of 0.11.0](#rendering-and-customization) stay, and new ones are `data-gantt-critical`, `data-gantt-late`, `data-gantt-conflict`, `data-gantt-manual`, `data-gantt-pending`, `data-gantt-split="chart|table"` and the
parts `lane`, `divider`, `float`, `deadline`, `constraint`, `bar-label`, `tooltip`, `slot` (the dates while dragging), `editor`, `grip`, `drop-line`, `workload`.

With `showCritical`, `data-gantt-noncritical` is on the other tasks and links, so that a stylesheet can make them quieter only then. The build of planning added it.

**Names with `data-gantt-`** were never free for `taskAttrs`, so an application that sets its own `data-critical` keeps it. The five marks and what `taskAttrs` returns are on the row and on its **lane**, the stripe of the timeline that holds the bar, and not on the bar. So
`[data-critical] [data-part='bar']` from the guide still matches.

**The look:** soft bars with a darker part for progress and text in the ink color, titles in or beside the bar, slim dark parents, rounded diamonds, rounded links, a shadow while dragging. It uses the theme's tokens, in
all four palettes, light, dark and forced colors. Without the recipe, header text and column backgrounds no longer differ from each other.

### CSV and print {#gantt-0-12-csv}

```ts
export type GanttCsvColumn =
  | 'number'
  | 'title'
  | 'start'
  | 'finish'
  | 'duration'
  | 'progress'
  | 'predecessors'
  | 'resources'
  | 'deadline'
  | 'total-float'
  | 'free-float'
  | 'critical'
  | {
      readonly header: string
      readonly value: (
        task: GanttTask,
      ) => string | number | boolean | null | undefined
    }

export function formatGanttCsv(
  project: GanttProject,
  options?: {
    /** @default number, title, start, finish, duration, predecessors */
    readonly columns?: readonly GanttCsvColumn[]
    /** Headers in another language. */
    readonly headers?: Readonly<Record<string, string>>
    /** Needed for float and critical. */
    readonly plan?: GanttPlan
  },
): string
```

- **Format** and the guard against formulas are those of the [CSV contract](/plans/csv-export#format). Dates are ISO dates. All tasks are in it, also those in closed parents. It runs on a server too.
- **Print** shows what the divider shows, or what the application sets in `split` before it prints. The [print block](#gantt-print-amendment) stays: no row is cut, and headers repeat on each page. Critical, overbooked and late are told apart without color. The panel prints after
  the chart. Scale and zoom are those of the screen, and the preview recipe fits the range to the page's width.

### Trace {#gantt-0-12-trace}

The plan of [the cascade in 0.10.0](#gantt-additions-0-10-traces), with planning, history and the table. Weekends are off. Design, June 1 to 3, is the task with the number 1.

1. The focus is on Design's Duration, which says 3. The planner types `5` and presses `Enter`. Design's new dates are June 1 to 7.
2. `requestChange` is called once: action `edit`, `taskIds: ['design']`, five `set-task` changes, for Design, Build (June 8 to 11), Docs (June 8 to 9), Review (June 14) and Launch (June 15). `plan.finish` is June 15.
3. The server takes a moment. The chart shows the new dates with `data-gantt-pending`. Arrow keys work, `Enter` opens nothing.
4. The application applies the changes and accepts. The status says "Design: June 1 to June 7. 4 more tasks moved. The plan ends June 15, 2 working days later." Focus is still on Design's Duration.
5. `Ctrl+Z` requests five changes with the action `undo`. Accepted, all five tasks glide back.
6. The same edit with the edge of the bar: the planner drags Design's finish to June 7. The four others move during the drag. The request equals the one of step 2.
7. The application rejects it: "Design is signed off." All five bars glide back, the message shows at Design, and it is announced.

### Guardrails {#gantt-0-12-guardrails}

Each line is a test that the build must bring.

| Part      | Must hold                                                                                                        | Would break it                                               | Evidence                                                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| All       | An application that uses none of it behaves as in 0.11.0, apart from the [list below](#gantt-0-12-compatibility) | Rows lose their keys                                         | The tests of 0.11.0                                                                                                               |
| All       | An unused feature adds no code                                                                                   | `GhostGantt` imports the menu                                | The size of `GhostGantt`, and an import check                                                                                     |
| Data      | Apply, then invert and apply, gives a deep-equal project                                                         | The last child comes back in the wrong place                 | Unit: random projects with every kind of change                                                                                   |
| Rules     | The [worked schedules](#gantt-0-12-worked)                                                                       | A booked task moves                                          | Unit                                                                                                                              |
| Rules     | After planning, a link is kept or is in `conflicts` or `problems`, and every limit is kept or in `conflicts`     | A broken link that nobody hears of                           | Unit: random plans with all types, lag, limits, calendars, manual tasks and parents, for both `gaps`. A second call moves nothing |
| Rules     | Float is exact                                                                                                   | A task slips by its float and the end moves                  | Unit: slip each task by its float and by one day more, total and free                                                             |
| Rules     | 2,000 tasks with 3,000 links in 16ms                                                                             | Each link looks through all tasks                            | A benchmark on the CI machine, median of 50                                                                                       |
| Planning  | A drag, a cell and the dialog send equal requests                                                                | The drag forgets the parents                                 | Browser: three ways, deep-equal                                                                                                   |
| Planning  | 60 frames per second while 2,000 linked tasks move                                                               | Every bar is drawn again on each pixel                       | Measured: no more than 1 in 20 frames over 17ms                                                                                   |
| Planning  | `Escape`, a rejection and a canceled pointer put back every task                                                 | One linked task stays                                        | Browser: each, with 20 linked tasks                                                                                               |
| Planning  | Critical, late, float and conflict are clear without color                                                       | Only a red bar                                               | Visual in forced colors and gray; the text of the row                                                                             |
| Divider   | Table and bars stay in line in a fast scroll                                                                     | They come apart for a frame                                  | Browser: row and bar positions while scrolling, in three engines, with and without a row window                                   |
| Divider   | With only the chart in view, the rows are still read and reached                                                 | `display: none` on the table                                 | Browser: the accessibility tree and the keys at 0 and 100; axe                                                                    |
| Table     | Keys equal those of `GhostDataGrid`                                                                              | `Tab` goes to the next cell                                  | The shared key tests of the grid, and the table for the task cell, left to right and right to left                                |
| Table     | A refused value is not lost                                                                                      | The editor closes and the text is gone                       | Browser: refused by the column, and by the application                                                                            |
| Table     | 5,000 tasks with a row window                                                                                    | The focused cell is unmounted                                | Browser: the shared cases for long lists                                                                                          |
| Structure | No task ends up below itself, and focus is where the text says                                                   | A drop on a child                                            | Unit: each pair in a tree of three levels; browser: add, delete, move, indent, by key and pointer                                 |
| Clipboard | A copy pastes into a spreadsheet and back                                                                        | A title with a tab moves the columns                         | Unit: text with tabs, quotes and line breaks; browser: copy and paste with and without the header                                 |
| History   | One action is one step, and an outside change is never overwritten                                               | Undo sets back a date that someone else entered              | Unit: outside changes to a field, a place and a link, between each pair of steps                                                  |
| People    | The panel shows the same dates as the chart, and its numbers are those of the function                           | It lags while scrolling                                      | Unit for the sums by hand; browser: positions while scrolling and zooming                                                         |
| Look      | A title never covers another bar or is cut                                                                       | A short bar with half a word                                 | Browser: bars of 1 to 40 days at five zoom levels; visual: four palettes, light, dark, forced colors, 375px and 1280px            |
| All       | An application that only updates keeps its own marks                                                             | `data-critical` is dropped as a reserved name                | The example `critical-path` of 0.11.0, unchanged, as a picture and by its selectors                                               |
| Zoom      | Without `zoom` the width is that of 0.11.0                                                                       | A chart with its own `--ghost-gantt-day-width` opens at 36px | Browser: the variable, each time scale and the print preview, before and after a zoom; `:zoomable="false"`                        |
| Changes   | Every change is the same after JSON                                                                              | A removed deadline comes back                                | Unit: each kind, through text and back; `ids` for tasks, links and older steps                                                    |
| Parts     | The arrangement above and `GhostGantt` give the same markup                                                      | An internal injection that a part needs                      | Unit: both rendered, compared; an example with an own layout and one with a replaced part                                         |
| Parts     | A layout without `GhostGanttEditor` loads none of its code                                                       | The root imports the dialog                                  | An import check, and the size of such a layout                                                                                    |
| Styles    | Each file works alone after the base                                                                             | The float tail needs the table's file                        | Visual: each feature with only its files                                                                                          |
| CSV       | The rules of the CSV contract                                                                                    | A title `=1+1` runs in a spreadsheet                         | Unit: exact text                                                                                                                  |

**Tried so far,** in throwaway code: the worked schedules except that of the circle, and the rules on 20,000 random plans with all four types, lag, weekends, limits and manual tasks, for both values of `gaps`. A second call moved nothing, each
broken link was in `conflicts`, and in the plans without conflicts every float was exact. 2,000 tasks with 3,000 links took 5ms. Parents, calendars for single tasks and everything on the chart were not tried in that way.

Screen readers, real touch screens and pasting from two spreadsheet programs are checked by hand. No check is recorded yet. The sideways scroll of the table was [tried in three engines](/plans/planning-timeline#wide-tables). The rest of the look was tried in Chromium only.

### Size {#gantt-0-12-size}

Limits, compressed. A build that needs more stops and asks.

| Import                                                    | Limit  | Import                   | Limit   |
| --------------------------------------------------------- | ------ | ------------------------ | ------- |
| `GhostGantt` (48.5 kB today), with divider, zoom, tooltip | 63 kB  | `useGhostGanttClipboard` | +3 kB   |
| `useGhostGanttTable` with the date columns                | +12 kB | `useGhostGanttMenu`      | +10 kB  |
| `useGhostGanttPlanning` with the rules                    | +9 kB  | `useGhostGanttHistory`   | +2.5 kB |
| `useGhostGanttStructure`                                  | +5 kB  | `GhostGanttWorkload`     | +6 kB   |
| `planGantt` alone                                         | 5 kB   | `formatGanttCsv` alone   | 2 kB    |
| The parts of `GhostGantt` without `GhostGanttEditor`      | 31 kB  |                          |         |

`GhostGantt` was 58 kB in the approved text. The zoom needs 4.3 kB, more than estimated, and leaving it out of a chart would be one more thing to choose. About half of the 63 kB is the editor for dates with its calendar, which a layout can [leave out](#gantt-0-12-parts).

### Compatibility {#gantt-0-12-compatibility}

What changes for an application that only updates. Each line gets a row on the upgrade page.

- **Bars are no longer inside their row** in the page. CSS such as `[data-part='row'][data-risk] [data-part='bar']` stops matching. `taskAttrs` are on the row and on the lane, so `[data-risk] [data-part='bar']` works as before. CSS for `[data-risk]` alone now paints both.
- **The scroll surface is the element around the treegrid,** not the treegrid. Code that scrolled or measured the treegrid uses `scrollToDate` and `focusTask`.
- **Titles on the bars, tooltips, the divider and the new look** are there by default. `barLabels="none"`, `:tooltips="false"` and the slots turn them off. The divider can be left out with the parts.
- **Zoom by `Ctrl` or `Cmd` with the wheel, two fingers and `Alt` with `+`, `-` and `0`** works on every chart. On a phone two fingers on the chart no longer zoom the page. `:zoomable="false"` turns it off.
- **`edit-request` and `startDependency` are deprecated** and keep working.
- **Dragging depends on the width of a day,** at least 6px, and no longer on the name of the scale. The recipe's widths give the same answer as today.
- **`GhostGantt` grows by up to 14.5 kB, and `gantt.css` by up to 1.5 kB.**
- **Everything else is added.** Props, events, slots, messages, hooks and functions of 0.11.0 stay. New parts and composables start as beta in 0.12.0 and become stable with the chart.

**Build order.** The shared axis, the rules in core, and the parts with the divider come first and do not wait for each other. Then the chart moves to the shared axis. Then planning, the table and the look, then structure with clipboard and menu, then undo and people, and CSV and print last.

### Decisions for review {#gantt-0-12-decisions}

1. **D20: The chart plans, when the application asks for it.** The rules are functions in core, and the application still saves. Replaces D9 and D14 for charts with planning. Alternative: only functions, and no live movement.
2. **D21: Free time between tasks is kept by default.** Linked tasks move later only when they must. `gaps: 'close'` pulls them back too. Alternative: close gaps by default, which
   moves tasks of an existing plan that nobody touched.
3. **D22: A latest date wins over a link,** and the conflict is shown. Alternative: the link wins and the booked date moves.
4. **D23: One function for every change, with an outcome.** Alternative: an event for each kind, which can't say "these forty belong together" or show why it was refused.
5. **D24: One change at a time** while an answer is pending. Alternative: several at once, where the second is planned on dates that may be refused.
6. **D25: Features are composables in one `features` prop.** Alternative: a prop for each, whose code every chart would carry.
7. **D26: Cells get the focus only with the table feature,** and its keys are those of the data grid. So `Enter` stays on the cell and `Tab` leaves the table. Alternative: `Enter` goes down and `Tab` to the right as in spreadsheets, and two grids of one library then differ.
8. **D27: The table stays in the accessibility tree with only the chart in view.** Alternative: a second description of the chart for screen readers.
9. **D28: Delete does not ask first.** Alternative: a dialog of the chart, which is in the way when undo exists.
10. **D29: The divider, titles and tooltips are on by default.** Alternative: opt-in, and the default chart stays plain.
11. **D30: The two old ways to ask for a change are deprecated.** `edit-request` and `startDependency` work through all of 1.x, and go in 2.0 at the earliest. Alternative: keep three ways to change a date for good, and every example has to say which one it uses.
