import type {
  GanttAssignment,
  GanttCalendar,
  GanttChange,
  GanttChangeAction,
  GanttChangeRequest,
  GanttDependency,
  GanttDependencyType,
  GanttEditRequest,
  GanttOutcome,
  GanttRange,
  GanttResource,
  GanttSchedule,
  GanttScheduledDates,
  GanttTask,
  GanttTaskError,
  GanttTaskId,
} from '@ghostvue/core/gantt'
import type { CalendarDate } from '@internationalized/date'
import type { MaybeRefOrGetter } from 'vue'

import type { ChartFeature } from './chart-features'
import type { GhostPortalTarget } from './ghost-portal'

/*
 * Public GhostGantt contracts (docs/components/gantt-spec.md, "Types (exact
 * contracts)"). Every date is a `CalendarDate`: the chart never reads a time,
 * an instant, or the viewer's time zone. The records and requests live in
 * `@ghostvue/core/gantt`, so a server can use them.
 */
export type {
  GanttAssignment,
  GanttCalendar,
  GanttChange,
  GanttChangeAction,
  GanttChangeRequest,
  GanttConstraints,
  GanttDependency,
  GanttDependencyType,
  GanttEditIntent,
  GanttEditRequest,
  GanttMilestone,
  GanttOutcome,
  GanttPlan,
  GanttPosition,
  GanttProject,
  GanttRange,
  GanttResource,
  GanttSchedule,
  GanttScheduledDates,
  GanttSpan,
  GanttTask,
  GanttTaskError,
  GanttTaskId,
  GanttTaskValues,
  GanttUnscheduled,
} from '@ghostvue/core/gantt'

/**
 * What a composable for the `features` prop returns. Only GhostVue's composables make
 * one. Your own part of a chart uses `useGhostGantt`.
 */
export type GanttFeature = ChartFeature<'GhostGantt'>

/**
 * Attributes for a task's row and its lane in the timeline. Only `class` and `data-*` names are accepted,
 * and the chart's own `data-*` names are protected: a protected name is
 * dropped, with a warning in development.
 */
export interface GanttTaskAttrs {
  readonly class?:
    string | readonly string[] | Readonly<Record<string, boolean>> | undefined
  readonly [name: `data-${string}`]:
    string | number | boolean | null | undefined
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

/** What the text about the outcome of a request is built from. */
export interface GanttOutcomeContext {
  readonly request: GanttChangeRequest
  /** The tasks that the person acted on, as they are now. Without those that are gone. */
  readonly tasks: readonly GanttTask[]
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
  /**
   * Announced after the application accepted a change. Default: "Design: June 3 to
   * June 5.", "Design changed." or "3 tasks changed.", and then how many other tasks
   * moved.
   */
  outcome: (context: GanttOutcomeContext) => string
  /**
   * For someone who starts a change while the one before it waits for its answer.
   * Default: "The last change is being saved. Try again in a moment."
   */
  pending: string
  /**
   * `requestChange` threw, rejected, or returned no outcome. Shown at the task, and
   * announced. Default: "Design was not changed. Try again."
   */
  requestFailed: (context: GanttOutcomeContext) => string
  /** Name of the divider. Default: "Table width". */
  splitLabel: string
  /** Value of the divider when the table is closed. Default: "Only the chart". */
  splitOnlyChart: string
  /** Value of the divider when the timeline is closed. Default: "Only the table". */
  splitOnlyTable: string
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
  /** Why the last change of this task was rejected, or its `taskErrors` entry. */
  readonly error: string | undefined
}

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

/** Props of the `cell` slot. */
export interface GanttCellSlotProps extends GanttTaskSlotProps {
  /** The entry of `columns` that this cell belongs to. */
  readonly column: GanttColumn
}

/** Methods available from a template ref to {@link GhostGantt}. */
export interface GanttExposed {
  /** Focuses a visible row and makes it the Tab target. `false` if hidden or absent. */
  focusTask: (id: GanttTaskId) => boolean
  /** Sends a polite message through the chart's status element. */
  announce: (message: string) => void
  /**
   * Sends changes of your own controls through `requestChange`, as one request. They
   * are shown at once, and the outcome is announced. Resolves with the outcome, once
   * the chart shows it. `canceled` while another change waits for its answer.
   */
  request: (
    action: GanttChangeAction,
    changes: readonly GanttChange[],
  ) => Promise<GanttOutcome>
  /** Makes a day wider by half. The date in the middle stays. */
  zoomIn: () => void
  /** The way back from `zoomIn`. */
  zoomOut: () => void
  /** Shows all tasks, or the whole `range` when that is shorter. */
  zoomToFit: () => void
  /** Scrolls a date to the middle of the timeline. */
  scrollToDate: (date: CalendarDate) => void
}

/**
 * What the lower labels of the timeline header count until something zooms. Dates,
 * requests and **Edit dates** stay in days at every scale.
 */
export type GanttTimeScale = 'day' | 'week' | 'month' | 'quarter'

/** Selection behavior when rows have a selection state. */
export type GanttSelectionMode = 'single' | 'multiple'

/** Timeline and arrow-key direction. */
export type GanttDirection = 'ltr' | 'rtl'

/** Options of `useGhostGanttRowWindow`. */
export interface GanttRowWindowOptions {
  /**
   * Rows mounted past each edge of the visible ones. A whole number of at least 1.
   * @default 5
   */
  overscan?: MaybeRefOrGetter<number> | undefined
  /**
   * Rows in the server's HTML, and in the first render in the browser.
   * @default 20
   */
  initialRowCount?: number | undefined
}

declare const rowWindowBrand: unique symbol

/** What `useGhostGanttRowWindow` returns, only for the `rowWindow` prop. */
export interface GanttRowWindow {
  readonly [rowWindowBrand]: true
}

/** Props for {@link GhostGantt} and {@link GhostGanttRoot}. */
export interface GhostGanttProps {
  /** App-owned tasks. Sibling order is array order. Never sorted, filtered, cloned, or mutated. */
  tasks: readonly GanttTask[]
  /**
   * Links between tasks, rendered as supplied, including overlapping and
   * dangling dependencies. A link whose `type` is unknown is left out.
   * @default []
   */
  dependencies?: readonly GanttDependency[] | undefined
  /**
   * Gets every change that a person makes, and answers whether it counts. Dates from a
   * drag or from **Edit dates**, links, and the changes of each feature come through it,
   * one action at a time. Update your data before you accept, and return `accepted`,
   * `rejected` with a sentence, or `canceled`. Until a promise settles, the chart shows
   * the change as pending.
   *
   * With it, `edit-request` is not emitted and `startDependency` is not called.
   * @default undefined
   */
  requestChange?:
    | ((
        request: GanttChangeRequest,
      ) => GanttOutcome | PromiseLike<GanttOutcome>)
    | undefined
  /**
   * What the chart can do besides showing tasks and their dates: pass what the
   * composables of its features return, in any order. Read once, in the first render.
   * @default []
   */
  features?: readonly GanttFeature[] | undefined
  /**
   * Handles beside each bar and milestone, from which people draw a link to another
   * task. Without a value they are there with `startDependency`, and with
   * `requestChange` when the table has a column to write links in. With `true` and no
   * such column, also offer a form that adds a link, for people who cannot drag.
   * @default undefined
   */
  linkHandles?: boolean | undefined
  /**
   * Turns on the handles for links, and is called once for each link drawn. The chart
   * keeps none, so add it to `dependencies`. The pressed task is always the
   * predecessor. Also offer a form that adds a link, for people who cannot drag.
   * @deprecated Use `requestChange` and `linkHandles`. Works through all of 1.x.
   * @default undefined
   */
  startDependency?: ((link: GanttDependencyDraft) => void) | undefined
  /**
   * Mounts only the rows near the visible ones, for charts with hundreds of tasks
   * or more. Pass what `useGhostGanttRowWindow()` returns, from the first render on.
   * The chart needs a limited height.
   * @default undefined
   */
  rowWindow?: GanttRowWindow | undefined
  /**
   * Whether a date is not worked. The chart shades these days in the `day` and
   * `week` scales and counts the others in each span's details; dragging and
   * **Edit dates** still accept every date. Pure and synchronous, with the same
   * answers on the server and in the browser. Define it once: a new function on
   * each render is asked again each time.
   */
  isNonWorkingDay?: ((date: CalendarDate) => boolean) | undefined
  /**
   * Working days of single tasks, which name one with `calendarId`. The chart counts
   * the `duration` of such a task in its calendar.
   * @default []
   */
  calendars?: readonly GanttCalendar[] | undefined
  /**
   * People, teams, rooms or machines. Handed to the features and to `useGhostGantt`.
   * @default []
   */
  resources?: readonly GanttResource[] | undefined
  /**
   * Who works on which task. Handed to the features and to `useGhostGantt`.
   * @default []
   */
  assignments?: readonly GanttAssignment[] | undefined
  /**
   * The columns after Task and Dates, in order. `[]` shows none. Without
   * `'dependencies'` that column is hidden from view, and still describes each
   * row for screen readers.
   * @default ['dependencies']
   */
  columns?: readonly ('dependencies' | GanttColumn)[]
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
   * Adds a `class` and `data-*` attributes to each task's row and to its lane in
   * the timeline, for application CSS. Called during render, on the server too, so it must be pure. Any
   * other name, and the chart's own `data-*` names, are dropped.
   * @default undefined
   */
  taskAttrs?: ((task: GanttTask) => GanttTaskAttrs | undefined) | undefined
  /**
   * What the timeline header counts until something zooms, and how wide a day is
   * then. A change of it ends a zoom. Bars can be dragged in `day` and `week`; in
   * `month` and `quarter` a day is too narrow, and Edit dates is the path. The
   * application renders the control that changes it.
   * @default 'day'
   */
  timeScale?: GanttTimeScale
  /**
   * Controlled width of a day in pixels (`v-model:zoom`). The units of the header
   * follow from it. Without it `timeScale` decides until somebody zooms.
   * @default undefined
   */
  zoom?: number | undefined
  /**
   * First width of a day in pixels when `zoom` is omitted.
   * @default undefined
   */
  defaultZoom?: number | undefined
  /**
   * The smallest width of a day that a zoom can reach.
   * @default 0.2
   */
  minZoom?: number
  /**
   * The largest width of a day that a zoom can reach.
   * @default 120
   */
  maxZoom?: number
  /**
   * `false` leaves the wheel, two fingers and the `Alt` keys to the browser. `zoom`
   * and the exposed methods still work.
   * @default true
   */
  zoomable?: boolean
  /**
   * Controlled width of the table, in percent of the chart (`v-model:split`). 0
   * shows only the timeline and 100 only the table.
   * @default undefined
   */
  split?: number | undefined
  /**
   * First width of the table when `split` is omitted. Without it, the table is as
   * wide as its columns, up to 60 percent, and in a narrow chart as wide as the
   * Task column.
   * @default undefined
   */
  defaultSplit?: number | undefined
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

/** Events emitted by {@link GhostGantt} and {@link GhostGanttRoot}. */
export interface GhostGanttEmits {
  /**
   * A completed, changed edit; at most once per edit. The handler's return value is
   * ignored. Not emitted with `requestChange`.
   * @deprecated Use `requestChange`. Works through all of 1.x.
   */
  editRequest: [request: GanttEditRequest]
  /** The full next expanded parent IDs after a key or pointer toggle. */
  'update:expanded': [expanded: GanttTaskId[]]
  /** The full next selection after `Space`, when rows have a selection state. */
  'update:selected': [selected: GanttTaskId[]]
  /** The width of the table in percent, while the divider moves and for each of its keys. */
  'update:split': [split: number]
  /** The width of the table once the divider is released, to save it. */
  splitEnd: [split: number]
  /**
   * The width of a day that a person or an exposed method asked for: once for a
   * button or key, and at most once in a frame for the wheel and two fingers.
   */
  'update:zoom': [zoom: number]
}

/** Slots of {@link GhostGanttTable}. */
export interface GhostGanttTableSlots {
  /** Title cell content. Must render text; the row's name is read from it. Default: `task.title`. */
  task?: (props: GanttTaskSlotProps) => unknown
  /**
   * Content of a cell of an application column. Must not contain focusable
   * content. Default: `column.text(task)`.
   */
  cell?: (props: GanttCellSlotProps) => unknown
  /** Content of the empty chart. */
  empty?: () => unknown
}

/** Slots of {@link GhostGanttBars}. */
export interface GhostGanttBarsSlots {
  /** Visual label inside a bar. `aria-hidden`; must not contain focusable content. */
  bar?: (props: GanttTaskSlotProps) => unknown
}

/** Slots of {@link GhostGantt}. */
export interface GhostGanttSlots
  extends GhostGanttTableSlots, GhostGanttBarsSlots {}

/** A row of the chart, for an own part. */
export interface GanttRow {
  readonly task: GanttTask
  /** Its place in the plan, such as "1.2". */
  readonly number: string
  /** From 1. */
  readonly level: number
  /** `undefined` without children. */
  readonly expanded: boolean | undefined
  /** Pixels from the top of the first row. 0 until the chart is in the page. */
  readonly top: number
  /** In pixels. 0 until the chart is in the page. */
  readonly height: number
}
