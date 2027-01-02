import { computed, shallowRef, watch, type ComputedRef } from 'vue'

import { useGanttContext } from './gantt-context'
import { rangeDays } from './gantt-model'
import type {
  GanttChange,
  GanttChangeAction,
  GanttOutcome,
  GanttProject,
  GanttRow,
  GanttTaskId,
  GanttTimelinePositions,
} from './ghost-gantt'

/** What {@link useGhostGantt} returns. */
export interface UseGhostGanttReturn {
  /** Rows that are not in a closed parent, in order. */
  rows: ComputedRef<readonly GanttRow[]>
  /** Those that are mounted. All of them without a row window. */
  mountedRows: ComputedRef<readonly GanttRow[]>
  /** Positions on the timeline. */
  timeline: GanttTimelinePositions
  /** The data on the screen: with a drag or a pending request, as it would be after it. */
  shown: ComputedRef<GanttProject>
  /** Whether a request waits for its answer. No other can start until then. */
  pending: ComputedRef<boolean>
  /** IDs of the selected tasks. Empty when rows have no selection state. */
  selected: ComputedRef<readonly GanttTaskId[]>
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

  /* Read from the page, because CSS owns both widths. */
  const dayWidth = shallowRef(0)
  const rowHeight = shallowRef(0)
  function measure(): void {
    const plot = gantt.plotElement.value
    const row = gantt.treegridElement.value?.querySelector<HTMLElement>(
      ':scope > [data-part="row"]',
    )
    if (plot) {
      dayWidth.value =
        plot.getBoundingClientRect().width / rangeDays(gantt.range.value) || 0
    }
    if (row) rowHeight.value = row.getBoundingClientRect().height
  }
  watch(
    [gantt.plotElement, gantt.treegridElement, gantt.range],
    ([plot, table], _, onCleanup) => {
      measure()
      if (typeof ResizeObserver === 'undefined') return
      const observer = new ResizeObserver(measure)
      if (plot) observer.observe(plot)
      if (table) observer.observe(table)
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
    timeline: {
      xOf: (date) => date.compare(gantt.range.value.start) * dayWidth.value,
      dateAtPoint(clientX) {
        const { start, finish } = gantt.range.value
        const box = gantt.plotElement.value?.getBoundingClientRect()
        if (!box || box.width === 0) return start
        const isRtl = gantt.readDirection() === 'rtl'
        const share =
          (isRtl ? box.right - clientX : clientX - box.left) / box.width
        const day = Math.floor(share * rangeDays(gantt.range.value))
        return start.add({
          days: Math.min(finish.compare(start), Math.max(0, day)),
        })
      },
    },
    shown: gantt.shown,
    pending: computed(() => gantt.requests.pending.value !== null),
    selected: computed(() => gantt.selectedIds.value ?? []),
    request: (action, changes) => gantt.requests.request(action, changes),
    focusTask: gantt.focusTask,
    announce: gantt.announce,
  }
}
