import type { CalendarDate } from '@internationalized/date'

import type { GhostPortalTarget } from './ghost-portal'

/*
 * Public GhostGantt contracts (docs/components/gantt-spec.md, "Types (exact
 * contracts)"). Every date is a `CalendarDate`: the chart never reads a time,
 * an instant, or the viewer's time zone.
 */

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

/** Dates a task can be proposed to have: a span or a milestone. */
export type GanttScheduledDates = GanttSpan | GanttMilestone

/** Every schedule a task can have, including none. */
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
  /**
   * Completion from 0 to 100, drawn in the bar of a span and described with the
   * row. Omit it when it is not known.
   */
  readonly progress?: number
  /**
   * Dates to compare with, such as the approved plan. Display only: they are
   * drawn beside the task's own dates and described with the row.
   */
  readonly baseline?: GanttScheduledDates
  /** Opaque consumer metadata; the chart never reads it. */
  readonly meta?: Readonly<Record<string, unknown>>
}

/**
 * Attributes for a task's row. Only `class` and `data-*` names are accepted,
 * and the chart's own `data-*` names are protected: a protected name is
 * dropped, with a warning in development.
 */
export interface GanttTaskAttrs {
  readonly class?:
    string | readonly string[] | Readonly<Record<string, boolean>> | undefined
  readonly [name: `data-${string}`]:
    string | number | boolean | null | undefined
}

/** Which edge of the predecessor is linked to which edge of the successor. */
export type GanttDependencyType =
  'finish-to-start' | 'start-to-start' | 'finish-to-finish' | 'start-to-finish'

/** One app-owned link between two tasks. */
export interface GanttDependency {
  /** Unique, stable ID. */
  readonly id: string
  readonly type: GanttDependencyType
  /** Task that comes first. May name a task that is not in `tasks`. */
  readonly predecessorId: GanttTaskId
  /** Task that depends on it. May name a task that is not in `tasks`. */
  readonly successorId: GanttTaskId
  /**
   * Whole calendar days added to the link. Positive is lag, negative is lead.
   * With 0, a finish-to-start successor starts the day after the finish, and
   * the two dates of any other type are the same day. Text only: the chart
   * never checks or moves a date by it.
   * @default 0
   */
  readonly lagDays?: number
}

/** Inclusive visible date range of the timeline. App-owned. */
export interface GanttRange {
  readonly start: CalendarDate
  readonly finish: CalendarDate
}

/**
 * What the planner changed, derived from the authoritative schedule and the
 * proposed dates (see "Intent derivation" in the specification).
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

/** Formats one calendar date for display and announcements. */
export type GanttDateFormatter = (date: CalendarDate) => string

/** What a dependency description is built from. */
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

/** What the details of a row are built from. */
export interface GanttTaskDetailsContext {
  readonly task: GanttTask
  /** The dates now shown: the preview during a drag, else the task's own. */
  readonly schedule: GanttSchedule
  /** Working days in a span. `undefined` without `isNonWorkingDay`, or without a span. */
  readonly workingDays: number | undefined
  /** `task.progress` held between 0 and 100, or `undefined` when it is not a finite number. */
  readonly progress: number | undefined
  /** `task.baseline`, or `undefined` when its finish is before its start. */
  readonly baseline: GanttScheduledDates | undefined
  readonly format: GanttDateFormatter
}

/**
 * Localizable text. Every member has an English default. This is the only
 * label override path: every string the chart renders or announces itself
 * comes from one of these members, and the `task`, `bar`, and `empty` slots
 * cover app content.
 */
export interface GanttMessages {
  /** Column header. Default: "Task". */
  columnTask: string
  /** Column header. Default: "Dates". */
  columnDates: string
  /** Column header. Default: "Dependencies". */
  columnDependencies: string
  /** Editor dialog title. Default: "Edit dates: Build". */
  editDates: (task: GanttTask) => string
  /**
   * Row Edit dates button accessible name, set as its `aria-label`. Start it
   * with the `editDatesButtonLabel` text so the visible label stays part of
   * the name. Default: "Edit dates for Build".
   */
  editDatesButton: (task: GanttTask) => string
  /**
   * Row Edit dates button visible text. Kept short so the button fits a
   * narrow Dates cell; `editDatesButton` supplies the full name. Default:
   * "Edit dates".
   */
  editDatesButtonLabel: string
  /** Editor field label. Default: "Start". */
  fieldStart: string
  /** Editor field label. Default: "Finish". */
  fieldFinish: string
  /** Editor field label. Default: "Date". */
  fieldDate: string
  /** Editor button. Default: "Save". */
  save: string
  /** Editor button. Default: "Cancel". */
  cancel: string
  /** Structural validation error for an empty editor field. Default: "Enter a start date." */
  dateRequired: (field: 'start' | 'finish' | 'date') => string
  /** Structural validation error. Default: "Finish must be on or after start." */
  finishBeforeStart: string
  /** Dates cell text. Default: "June 1 to June 3, 3 days"; "Milestone, June 9"; "Not scheduled". */
  dates: (schedule: GanttSchedule, format: GanttDateFormatter) => string
  /**
   * Working days, progress and baseline, read first in the row's description.
   * Not called for a task that has none of them. Default: "3 working days. 40%
   * complete. Baseline June 1 to June 3, 3 days."
   */
  taskDetails: (context: GanttTaskDetailsContext) => string
  /** Lower header label in the `quarter` time scale. Default: "Q2". */
  quarter: (quarter: 1 | 2 | 3 | 4) => string
  /** Outgoing link text. Default: "Before Launch starts (finish-to-start)". */
  dependencyBefore: (context: GanttDependencyTextContext) => string
  /** Incoming link text. Default: "After Build finishes (finish-to-start)". */
  dependencyAfter: (context: GanttDependencyTextContext) => string
  /** Gesture canceled by an external date change. Default ends with "Move canceled." or "Resize canceled." */
  changedDuringEdit: (
    task: GanttTask,
    gesture: GanttGestureKind,
    format: GanttDateFormatter,
  ) => string
  /** Open editor reset by an external date change. Default: "Build changed to June 5 to June 7. Review the dates and save again." */
  editorRefreshed: (task: GanttTask, format: GanttDateFormatter) => string
  /**
   * The focused or edited task is no longer in `tasks` (deleted, filtered
   * out, or otherwise absent; the chart cannot tell which). Default:
   * "Design is no longer shown."
   */
  noLongerShown: (title: string) => string
  /** Gesture canceled because the task became read-only. Default: "Move canceled." or "Resize canceled." */
  canceled: (title: string, gesture: GanttGestureKind) => string
  /** Acceptance of an outstanding request. Default: "Design: June 3 to June 5." */
  scheduleUpdated: (task: GanttTask, format: GanttDateFormatter) => string
}

/** Props of the `task` and `bar` slots. */
export interface GanttTaskSlotProps {
  /** The app-owned task for this row. Read by reference; never cloned or mutated. */
  readonly task: GanttTask
  /** 1-based hierarchy level. */
  readonly level: number
  /** Expansion of a parent row; `undefined` for a leaf. */
  readonly expanded: boolean | undefined
  /** Selection state; `undefined` without `selected` or `defaultSelected`. */
  readonly selected: boolean | undefined
  /** Preview dates while this task is being edited by a gesture. */
  readonly preview: GanttScheduledDates | undefined
  /** Message of this task's `taskErrors` entry, if any. */
  readonly error: string | undefined
}

/** Methods available from a template ref to {@link GhostGantt}. */
export interface GanttExposed {
  /** Focuses a visible row and makes it the Tab target. `false` if hidden or absent. */
  focusTask: (id: GanttTaskId) => boolean
  /** Sends a polite message through the chart's status element. */
  announce: (message: string) => void
}

/**
 * What the lower labels of the timeline header count. Dates, requests and
 * **Edit dates** stay in days at every scale; bars can be dragged in `day` and
 * `week`.
 */
export type GanttTimeScale = 'day' | 'week' | 'month' | 'quarter'

/** Selection behavior when rows have a selection state. */
export type GanttSelectionMode = 'single' | 'multiple'

/** Timeline and arrow-key direction. */
export type GanttDirection = 'ltr' | 'rtl'

/** Props for {@link GhostGantt}. */
export interface GhostGanttProps {
  /** App-owned tasks. Sibling order is array order. Never sorted, filtered, cloned, or mutated. */
  tasks: readonly GanttTask[]
  /**
   * Links between tasks, rendered as supplied, including overlapping and
   * dangling dependencies. A link whose `type` is unknown is left out.
   * @default []
   */
  dependencies?: readonly GanttDependency[]
  /**
   * Whether a date is not worked. The chart shades these days in the `day` and
   * `week` scales and counts the others in each span's details; dragging and
   * **Edit dates** still accept every date. Pure and synchronous, with the same
   * answers on the server and in the browser. Define it once: a new function on
   * each render is asked again each time.
   */
  isNonWorkingDay?: ((date: CalendarDate) => boolean) | undefined
  /** Inclusive visible dates. Required so server and client markup agree. */
  range: GanttRange
  /**
   * Controlled expanded parent IDs (`v-model:expanded`). Omit for uncontrolled.
   * @default undefined
   */
  expanded?: readonly GanttTaskId[] | undefined
  /**
   * Initial expanded parents when `expanded` is omitted.
   * @default 'all'
   */
  defaultExpanded?: readonly GanttTaskId[] | 'all'
  /**
   * Controlled selection (`v-model:selected`). Omit it for a selection the
   * chart keeps (`defaultSelected`), or for no selection state at all.
   * @default undefined
   */
  selected?: readonly GanttTaskId[] | undefined
  /**
   * Turns selection on without `selected` and sets the first selection. An
   * empty array starts with none. Read once; no effect while `selected` is
   * bound.
   * @default undefined
   */
  defaultSelected?: readonly GanttTaskId[] | undefined
  /**
   * Used only when `selected` is bound or `defaultSelected` is supplied.
   * @default 'single'
   */
  selectionMode?: GanttSelectionMode
  /**
   * App-controlled messages; the chart never adds or clears entries.
   * @default []
   */
  taskErrors?: readonly GanttTaskError[]
  /**
   * Adds a `class` and `data-*` attributes to each task's row, for application
   * CSS. Called during render, on the server too, so it must be pure. Any
   * other name, and the chart's own `data-*` names, are dropped.
   * @default undefined
   */
  taskAttrs?: ((task: GanttTask) => GanttTaskAttrs | undefined) | undefined
  /**
   * What the timeline header counts. Bars can be dragged in `day` and `week`;
   * in `month` and `quarter` a day is too narrow, and Edit dates is the path.
   * The application renders the control that changes it.
   * @default 'day'
   */
  timeScale?: GanttTimeScale
  /** Optional today marker. Never computed with `new Date()`. */
  today?: CalendarDate | undefined
  /**
   * `Intl` locale for date text. Explicit so SSR and hydration format identically.
   * When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.
   */
  locale?: string | undefined
  /**
   * Timeline and arrow direction. When omitted, read from the root's computed
   * `direction` in the browser.
   */
  dir?: GanttDirection | undefined
  /**
   * Teleport target for the Edit dates dialog and its date pickers, so they
   * can render inside a theme scope.
   * When not set, the nearest `GhostConfigProvider` decides, then `'body'`.
   */
  portalTo?: GhostPortalTarget | undefined
  /** Overrides for labels, descriptions, and announcements. */
  messages?: Partial<GanttMessages> | undefined
}

/** Events emitted by {@link GhostGantt}. */
export interface GhostGanttEmits {
  /** A completed, changed edit; at most once per edit. The handler's return value is ignored. */
  editRequest: [request: GanttEditRequest]
  /** The full next expanded parent IDs after a key or pointer toggle. */
  'update:expanded': [expanded: GanttTaskId[]]
  /** The full next selection after `Space`, when rows have a selection state. */
  'update:selected': [selected: GanttTaskId[]]
}

/** Slots of {@link GhostGantt}. */
export interface GhostGanttSlots {
  /** Title cell content. Must render text; the row's name is read from it. Default: `task.title`. */
  task?: (props: GanttTaskSlotProps) => unknown
  /** Visual label inside a bar. `aria-hidden`; must not contain focusable content. */
  bar?: (props: GanttTaskSlotProps) => unknown
  /** Content of the empty chart. */
  empty?: () => unknown
}
