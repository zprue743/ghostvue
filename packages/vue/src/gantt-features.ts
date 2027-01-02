import type {
  GanttChangeRequest,
  GanttDependency,
  GanttOutcome,
  GanttPlan,
  GanttRange,
  GanttRowEntry,
  GanttScheduledDates,
  GanttTask,
  GanttTaskId,
} from '@ghostvue/core/gantt'
import type { VNodeChild } from 'vue'

import { defineChartFeatures } from './chart-features'
import type { GanttContext } from './gantt-context'
import type { GanttOutcomeContext, GhostGanttTableSlots } from './ghost-gantt'

/*
 * What a feature of GhostGantt can do to the chart
 * (docs/components/gantt-spec.md#gantt-0-12-features). Not public. A feature is a
 * composable in a file of its own that returns `ganttFeatures.create(…)`, and the
 * chart never imports one. It reads the state of the chart from its context, and the
 * hooks are the places where the chart asks it back.
 *
 * All hooks run while the chart renders, except where it says so, so state that they
 * read renders the chart again.
 */

type Attrs = Readonly<Record<string, unknown>>

/** Takes the place of the columns. Rows keep their element, place and semantics. */
export interface GanttTableHooks {
  /** All cells of the header, Task included. */
  readonly header: () => VNodeChild
  /** All cells of a row, Task included. Components of its own keep a change small. */
  readonly cells: (
    entry: GanttRowEntry,
    slots: GhostGanttTableSlots,
  ) => VNodeChild
  /** On a row, over what the chart sets. `undefined` takes an attribute away. */
  readonly rowAttrs?: (entry: GanttRowEntry) => Attrs
  /** On the treegrid, over what the chart sets. Listeners too. */
  readonly tableAttrs?: () => Attrs
}

export interface GanttFeatureHooks {
  /** The composable, when it is off without `requestChange`. Reported in development. */
  readonly needsRequestChange?: string

  // ---- Changes ---------------------------------------------------------------------

  /**
   * Adds what follows from a change, such as tasks that are linked to it, and its plan.
   * Runs for each request but undo and redo, and for each new date during a drag, so
   * that both always agree. Only with `requestChange`.
   */
  readonly complete?: (request: GanttChangeRequest) => GanttChangeRequest
  /**
   * The dates of a task that a drag moved as a whole, such as with its number of
   * working days. Not while rendering.
   */
  readonly moved?: (
    task: GanttTask,
    dates: GanttScheduledDates,
  ) => GanttScheduledDates
  /** The dates of this task come from elsewhere: no drag, and no Edit dates. */
  readonly isFixed?: (task: GanttTask) => boolean
  /** More sentences after the announced outcome. Not while rendering. */
  readonly outcome?: (context: GanttOutcomeContext) => string | undefined
  /** After the application accepted, before its data is rendered. Not while rendering. */
  readonly accepted?: (
    request: GanttChangeRequest,
    outcome: Extract<GanttOutcome, { status: 'accepted' }>,
  ) => void
  /** For links that are drawn. Not while rendering. */
  readonly createId?: () => string
  /** There is a column to write links in, so that drawing them is not the only way. */
  readonly hasLinkColumn?: () => boolean
  /** Start or finish can be edited in a cell, so that a layout needs no editor. */
  readonly editsDates?: () => boolean

  // ---- Drawing ---------------------------------------------------------------------

  /** The plan on the screen, also during a drag and until a request is answered. */
  readonly plan?: () => GanttPlan | null
  /** The days to draw, such as more of them while tasks move past the end. */
  readonly range?: (range: GanttRange) => GanttRange
  /** On a row and on its lane. */
  readonly rowAttrs?: (entry: GanttRowEntry) => Attrs | undefined
  /** On the line of a link. */
  readonly linkAttrs?: (dependency: GanttDependency) => Attrs | undefined
  /** For the description of a row. */
  readonly details?: (task: GanttTask) => string | undefined
  /** Lines for the tooltip of a task. A warning is marked without color alone. */
  readonly tooltip?: (
    task: GanttTask,
  ) => readonly { readonly text: string; readonly isWarning?: boolean }[]
  /** In the lane of a task, before its bar. */
  readonly lane?: (entry: GanttRowEntry) => VNodeChild
  /** At the end of the root, such as a menu. */
  readonly root?: () => VNodeChild

  // ---- Table and events --------------------------------------------------------------

  readonly table?: GanttTableHooks
  /** Listeners for the table and the timeline together, such as `onKeydown`. */
  readonly viewListeners?: Readonly<Record<string, (event: never) => void>>
  /**
   * Takes the focus for a task instead of its row, which is mounted. `false` leaves
   * it to the row. Not while rendering.
   */
  readonly focusTask?: (id: GanttTaskId, row: HTMLElement) => boolean
}

export const ganttFeatures = defineChartFeatures<
  'GhostGantt',
  GanttContext,
  GanttFeatureHooks
>('GhostGantt')
