import type { CalendarDate } from '@internationalized/date'
import { computed, shallowRef, watch, type ComputedRef } from 'vue'

import { useGanttContext } from './gantt-context'
import type {
  GanttChange,
  GanttChangeAction,
  GanttOutcome,
  GanttProject,
  GanttRow,
  GanttTaskId,
} from './ghost-gantt'
import type { UseGhostTimelineReturn } from './ghost-timeline'

/** What {@link useGhostGantt} returns. */
export interface UseGhostGanttReturn {
  /** Rows that are not in a closed parent, in order. */
  rows: ComputedRef<readonly GanttRow[]>
  /** Those that are mounted. All of them without a row window. */
  mountedRows: ComputedRef<readonly GanttRow[]>
  /** The time axis: where dates are, what is in view, and the zoom. */
  timeline: UseGhostTimelineReturn<CalendarDate>
  /** The data on the screen: with a drag or a pending request, as it would be after it. */
  shown: ComputedRef<GanttProject>
  /** Whether a request waits for its answer. No other can start until then. */
  pending: ComputedRef<boolean>
  /** IDs of the selected tasks. Empty when rows have no selection state. */
  selected: ComputedRef<readonly GanttTaskId[]>
  /**
   * ID of the task whose dates are being edited, or `null`. Show an editor of your own
   * for it if you leave out {@link GhostGanttEditor}.
   */
  editing: ComputedRef<GanttTaskId | null>
  /**
   * Starts editing the dates of a task, as `Enter` and Edit dates do. `false` if it
   * can't be edited now: it is read-only or absent, another one is being edited or
   * dragged, or a request waits for its answer.
   */
  openEditor: (id: GanttTaskId) => boolean
  /** Ends editing and gives the focus back to the row. */
  closeEditor: () => void
  /**
   * Sends changes through `requestChange`, as one request, and announces the outcome.
   * Resolves once the chart shows it.
   */
  request: (
    action: GanttChangeAction,
    changes: readonly GanttChange[],
  ) => Promise<GanttOutcome>
  /** Focuses a visible row and makes it the Tab target. `false` if hidden or absent. */
  focusTask: (id: GanttTaskId) => boolean
  /** Sends a polite message through the chart's status element. */
  announce: (message: string) => void
}

/**
 * The chart for an own part: which rows there are, and where a row and a date are
 * drawn. Call it in a component inside {@link GhostGanttRoot}.
 */
export function useGhostGantt(): UseGhostGanttReturn {
  const { gantt } = useGanttContext('useGhostGantt')

  /* Read from the page, because CSS owns it. */
  const rowHeight = shallowRef(0)
  function measure(): void {
    const row =
      gantt.treegridElement.value?.querySelector<HTMLElement>(
        '[data-part="row"]',
      )
    if (row) rowHeight.value = row.getBoundingClientRect().height
  }
  watch(
    gantt.treegridElement,
    (table, _, onCleanup) => {
      measure()
      if (!table || typeof ResizeObserver === 'undefined') return
      const observer = new ResizeObserver(measure)
      observer.observe(table)
      onCleanup(() => {
        observer.disconnect()
      })
    },
    { flush: 'post', immediate: true },
  )

  const rows = computed<readonly GanttRow[]>(() =>
    gantt.visibleRows.value.map((entry, index) => ({
      task: entry.task,
      number: gantt.numbers.value.get(entry.id) ?? '',
      level: entry.level,
      expanded: gantt.isExpanded(entry),
      top: index * rowHeight.value,
      height: rowHeight.value,
    })),
  )

  return {
    rows,
    mountedRows: computed(() =>
      gantt.mountedRows.value.flatMap(({ entry, index }) =>
        entry ? (rows.value[index] ?? []) : [],
      ),
    ),
    timeline: gantt.axis.timeline,
    shown: gantt.shown,
    pending: computed(() => gantt.requests.pending.value !== null),
    selected: computed(() => gantt.selectedIds.value ?? []),
    editing: computed(() => {
      // The application can show its own editor; see GHOST316.
      gantt.reads.editing = true
      return gantt.editing.value
    }),
    openEditor: gantt.openEditor,
    closeEditor: () => {
      void gantt.closeEditor()
    },
    request: (action, changes) => gantt.requests.request(action, changes),
    focusTask: gantt.focusTask,
    announce: gantt.announce,
  }
}
