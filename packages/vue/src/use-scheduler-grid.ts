import {
  layoutSchedule,
  type SchedulerEntry,
  type SchedulerEvent,
  type SchedulerEventId,
  type SchedulerInterval,
  type SchedulerLayout,
  type SchedulerResourceId,
} from '@ghostvue/core/scheduler'
import {
  fromAbsolute,
  type CalendarDate,
  type ZonedDateTime,
} from '@internationalized/date'
import { computed, type Ref } from 'vue'

import { isImeComposing } from './is-ime-composing'
import type { SchedulerDayColumns, SchedulerDayPiece } from './scheduler-days'
import {
  columnAt,
  measureColumns,
  measureGridZone,
  measureHourSize,
} from './scheduler-measure'
import {
  clipToRange,
  drawnSpan,
  endInRange,
  instantMs,
  orderByColumn,
  snapDragStart,
  snapResizeEnd,
} from './scheduler-model'
import {
  childPart,
  focusAndReveal,
  scrollToTop,
  type SchedulerController,
} from './use-scheduler-controller'
import { snapStep, useSchedulerDrag } from './use-scheduler-drag'
import { useSchedulerDraw } from './use-scheduler-draw'

/*
 * The grid of the timeline and the day columns (docs/components/
 * scheduler-spec.md, "Timeline" and "Day columns"): where each event is, one
 * Tab stop with the row keys, and the gestures. `days` makes the axis of the
 * day columns, and only their part imports it, so a timeline alone does not
 * load it.
 */

/** One block of an event: the part of it that one column shows. */
export interface SchedulerPiece {
  /** The day or the resource; not set in a timeline without resources. */
  readonly column?: number
  /** Minutes on the axis. */
  readonly offset: number
  readonly length: number
  readonly lane: number
  readonly lanes: number
}

const HOUR_MS = 3_600_000
const MINUTE_MS = 60_000

/*
 * The hour size PageUp and PageDown page by, measured at the keypress with
 * the drag's probe. An unregistered custom property computes to its
 * specified text, so parsing that text would read `3rem` as 3 and miss a
 * `calc()`; the probe resolves both as the stylesheet does. Unlike a drag,
 * the page keys keep working when the variable does not resolve, at the
 * documented 48 pixel fallback.
 */
function hourSizePx(surface: HTMLElement): number {
  const size = measureHourSize(surface)
  return Number.isFinite(size) && size > 0 ? size : 48
}

export interface SchedulerGridOptions {
  /** Makes the axis of day columns; a timeline has none. */
  days:
    | ((
        layout: SchedulerLayout<SchedulerEvent>,
        timeZone: string,
      ) => SchedulerDayColumns)
    | undefined
  surface: Readonly<Ref<HTMLElement | null>>
  /** The headings over the columns. */
  head: Readonly<Ref<HTMLElement | null>>
}

export function useSchedulerGrid<TEvent extends SchedulerEvent>(
  scheduler: SchedulerController<TEvent>,
  options: SchedulerGridOptions,
) {
  const {
    props,
    timeZone,
    schedule,
    layout,
    resources,
    resourceOf,
    activeId,
    isEditable,
  } = scheduler
  const { surface, head } = options

  const shown = scheduler.addView({
    name: options.days ? 'days' : 'timeline',
    surface,
    arrange: (inTime) => {
      const { columns, columnOf } = schedule.value
      return !options.days && columns.size > 0
        ? orderByColumn(inTime, columnOf)
        : inTime
    },
    scrollTo,
    dragActive: () => drag.active() || draw.active.value,
    cancelDrag: () => {
      draw.cancel()
      drag.cancel()
    },
  })

  /** The shared axis of the day columns; not set in a timeline. */
  const days = computed(() => options.days?.(layout.value, timeZone.value))
  /**
   * The columns of a timeline; `days` has its own. A resource that takes no
   * events has one only while an event of it is in the range.
   */
  const resourceColumns = computed(() => {
    if (options.days) return undefined
    const used = new Set(
      schedule.value.layout.entries.map(({ event }) => resourceOf(event)),
    )
    return resources.value?.filter(
      (resource) => resource.acceptsEvents !== false || used.has(resource),
    )
  })
  /*
   * Each day column is laid out on its own, so an event takes a lane only
   * beside the events that its column shows. Events of different resources
   * share the column, so they do not cover each other either.
   */
  const columnEntries = computed(() =>
    days.value?.columns.map(
      ({ parts }) =>
        layoutSchedule(
          layout.value.entries.map((entry) => entry.event),
          {
            start: fromAbsolute(parts[0]?.startMs ?? 0, timeZone.value),
            end: fromAbsolute(
              parts[parts.length - 1]?.endMs ?? 0,
              timeZone.value,
            ),
          },
          timeZone.value,
          (a, b) => {
            const { columnOf, counts } = schedule.value
            return columnOf(a) !== columnOf(b) || counts(a, b)
          },
        ).entryById,
    ),
  )

  // ---- Gestures ----------------------------------------------------------------------

  const step = () => snapStep(props.snapMinutes)
  const plane = { surface, zone: measureGridZone }

  const drag = useSchedulerDrag(scheduler, {
    ...plane,
    resources: computed(() => resourceColumns.value ?? resources.value),
    step,
    // Sideways counts in columns. Without them, and for an event that keeps its
    // resource, it does nothing: lanes are presentation (spec "Targets").
    axisOf: (isAcross) =>
      days.value || (resourceColumns.value && isAcross) ? 'both' : 'y',
    measure: (element, press) => {
      const hourSize = measureHourSize(element)
      // Nothing to snap to (for example a hidden or unstyled timeline).
      if (!(hourSize > 0)) return undefined
      const columns = measureColumns(head.value, element)
      const from = columnAt(columns, press.clientX)
      return ({ x, y }) => {
        const column = columnAt(columns, x)
        return {
          minutes: ((y - press.clientY) / hourSize) * 60,
          columns: column - from,
          resourceId: resourceColumns.value?.[column]?.id,
        }
      }
    },
    snap: ({ gesture, startMs, endMs }, { columns, minutes }) => {
      const resize = gesture !== 'move'
      return days.value
        ? days.value.snap(
            { startMs, endMs, resize },
            { columns, minutes },
            step(),
          )
        : (resize ? snapResizeEnd : snapDragStart)(
            layout.value,
            startMs,
            endMs,
            minutes * MINUTE_MS,
            step(),
            timeZone.value,
          )
    },
    hasEdge: ({ endMs }, edge) =>
      edge === 'end' && endInRange(layout.value, endMs),
    focusEvent: focusRow,
  })

  const draw = useSchedulerDraw(scheduler, {
    ...plane,
    drag,
    axis: 'y',
    placeAt: (element, press) => {
      const hourSize = measureHourSize(element)
      const columns = measureColumns(head.value, element)
      const column = columnAt(columns, press.clientX)
      const sides = columns[column]
      const resource = resourceColumns.value?.[column]
      if (
        // Nothing to read a time from (a hidden or unstyled timeline).
        !(hourSize > 0) ||
        // The hour labels beside the columns belong to none.
        (sides &&
          (press.clientX < sides.left || press.clientX > sides.right)) ||
        resource?.acceptsEvents === false
      )
        return undefined
      return {
        context: resource ? { resourceId: resource.id } : {},
        instantAt: ({ clientY }) => {
          const axis = childPart(element, 'axis')
          const top = axis?.getBoundingClientRect().top ?? 0
          const hours = (clientY - top) / hourSize
          return (
            days.value?.instantAt(column, hours * 60) ??
            layout.value.startMs + hours * HOUR_MS
          )
        },
        span: (fromMs, toMs) => {
          const parts = days.value?.columns[column]?.parts
          return drawnSpan(
            // A span ends with the day of its column.
            parts
              ? {
                  ...layout.value,
                  startMs: parts[0]?.startMs ?? 0,
                  endMs: parts[parts.length - 1]?.endMs ?? 0,
                }
              : layout.value,
            fromMs,
            toMs,
            step(),
            timeZone.value,
          )
        },
      }
    },
  })

  /*
   * Bound on every event body with a drag target, and on the grid while spans
   * can be drawn, so the browser does not treat touch over it as passive
   * scrolling; it blocks scrolling only while a drag is active.
   */
  function onTouchMove(event: TouchEvent): void {
    if (scheduler.dragActive() && event.cancelable) event.preventDefault()
  }

  // ---- Places ------------------------------------------------------------------------

  /**
   * The parts of an interval that the grid shows, by column. In resource
   * columns, one without a resource is in all of them.
   */
  function placesOf(
    interval: SchedulerInterval,
    resourceId?: SchedulerResourceId,
  ): readonly (Omit<SchedulerDayPiece, 'column'> & { column?: number })[] {
    if (days.value) {
      return days.value.pieces(
        instantMs(interval.start),
        instantMs(interval.end),
      )
    }
    const place = clipToRange(layout.value, interval)
    if (!place) return []
    return (
      resourceColumns.value?.flatMap(({ id }, column) =>
        id === (resourceId ?? id) ? [{ ...place, column }] : [],
      ) ?? [place]
    )
  }

  /** The resource that an event shows: the proposed one while it is dragged. */
  const shownResource = ({ id, event }: SchedulerEntry<TEvent>) =>
    drag.previewOf(id)?.resource ?? resourceOf(event)

  /*
   * The blocks of an event, at its preview while it is dragged. The first one
   * is its row, and the others go on in later day columns. Lanes do not change
   * during a drag (spec "Preview").
   */
  function piecesOf(entry: SchedulerEntry<TEvent>): SchedulerPiece[] {
    const preview = drag.previewOf(entry.id)
    const { lane, lanes } =
      columnEntries.value
        ?.find((entries) => entries.has(entry.id))
        ?.get(entry.id) ?? entry
    return placesOf(
      preview?.interval ?? entry.event,
      shownResource(entry)?.id,
    ).map((place) => {
      const own = preview
        ? undefined
        : columnEntries.value?.[place.column ?? 0]?.get(entry.id)
      return { ...place, lane: own?.lane ?? lane, lanes: own?.lanes ?? lanes }
    })
  }

  /** Overlap titles of the shown times, or of the preview while dragged. */
  const overlapsOf = (entry: SchedulerEntry<TEvent>): readonly string[] =>
    drag.previewOf(entry.id)?.overlaps ?? entry.overlaps

  /** The date that a day column's heading names, when there are several. */
  function columnDate(column = -1): CalendarDate | undefined {
    const columns = days.value?.columns ?? []
    return columns.length > 1 ? columns[column]?.date : undefined
  }

  // ---- Roving focus ------------------------------------------------------------------

  function focusRow(id: SchedulerEventId): void {
    activeId.value = id
    const row = scheduler.eventElement(id)
    if (row) focusAndReveal(row)
  }

  function onRowFocus(id: SchedulerEventId, event: FocusEvent): void {
    if (event.target === event.currentTarget) activeId.value = id
  }

  /*
   * PageDown and PageUp move by one visible height of the axis (spec "Keyboard
   * interaction"), measured at the keypress, in minutes.
   */
  function visibleMinutes(): number {
    return surface.value
      ? (surface.value.clientHeight / hourSizePx(surface.value)) * 60
      : 0
  }

  /** Where the row of an event starts. Without columns, all are in one. */
  function rowPlace(entry: SchedulerEntry<TEvent>): {
    readonly column: number
    readonly at: number
  } {
    if (resourceColumns.value) {
      return { column: schedule.value.columnOf(entry), at: entry.offset }
    }
    const place = days.value?.place(
      Math.max(entry.startMs, layout.value.startMs),
    )
    return place
      ? { column: place.column, at: place.offset }
      : { column: 0, at: entry.startMs / MINUTE_MS }
  }

  /*
   * ArrowRight and ArrowLeft go to the next or previous column that has rows,
   * to the one whose start is nearest on the axis (spec "Keyboard and screen
   * readers"). Display order puts the earlier one first, so it wins a tie.
   */
  function besideRow(entry: SchedulerEntry<TEvent>, toEnd: boolean): number {
    const from = rowPlace(entry)
    let best = entry.index
    let bestColumn = toEnd ? Infinity : -Infinity
    let distance = Infinity
    for (const candidate of layout.value.entries) {
      const { column, at } = rowPlace(candidate)
      if (toEnd ? column <= from.column : column >= from.column) continue
      if (toEnd ? column > bestColumn : column < bestColumn) continue
      const away = Math.abs(at - from.at)
      if (column === bestColumn && away >= distance) continue
      best = candidate.index
      bestColumn = column
      distance = away
    }
    return best
  }

  function onRowKeydown(
    entry: SchedulerEntry<TEvent>,
    event: KeyboardEvent,
  ): void {
    // Keys from the row's buttons bubble here; only the row's own count.
    if (event.target !== event.currentTarget) return
    if (event.defaultPrevented || isImeComposing(event)) return
    if (scheduler.dragActive()) {
      // The row keys wait for the drag; `Escape` cancels it from the
      // session's own listener, and Tab still leaves.
      if (event.key !== 'Tab') event.preventDefault()
      return
    }
    if (event.altKey || event.metaKey) return
    const entries = layout.value.entries
    const index = entry.index
    const go = (target: number) => {
      const next = entries[Math.max(0, Math.min(entries.length - 1, target))]
      if (next) focusRow(next.id)
    }
    const ctrl = event.ctrlKey
    switch (event.key) {
      case 'ArrowDown':
        if (ctrl) return
        go(index + 1)
        break
      case 'ArrowUp':
        if (ctrl) return
        go(index - 1)
        break
      case 'ArrowRight':
      case 'ArrowLeft': {
        const columns = days.value?.columns ?? resourceColumns.value ?? []
        if (ctrl || columns.length < 2) return
        const rtl =
          getComputedStyle(event.currentTarget as HTMLElement).direction ===
          'rtl'
        go(besideRow(entry, (event.key === 'ArrowLeft') === rtl))
        break
      }
      case 'Home':
        go(0)
        break
      case 'End':
        go(entries.length - 1)
        break
      case 'PageDown':
      case 'PageUp': {
        if (ctrl) return
        const down = event.key === 'PageDown'
        const { column, at } = rowPlace(entry)
        const same = entries.filter(
          (candidate) => rowPlace(candidate).column === column,
        )
        // Away from the current row, so the first match is the nearest.
        const ahead = down
          ? same.filter((candidate) => candidate.index > index)
          : same.filter((candidate) => candidate.index < index).reverse()
        const height = visibleMinutes()
        const target =
          ahead.find(
            (candidate) => Math.abs(rowPlace(candidate).at - at) >= height,
          ) ?? ahead[ahead.length - 1]
        go(target?.index ?? index)
        break
      }
      case 'Enter':
      case 'F2':
        if (ctrl || event.shiftKey) return
        if (!isEditable(entry.event)) return
        scheduler.openReschedule(entry.id)
        break
      case ' ':
        if (ctrl || !scheduler.selectable.value) return
        scheduler.toggleSelection(entry.id)
        break
      default:
        return
    }
    event.preventDefault()
  }

  /** A click on an event body only focuses its row (spec "Select toggle"). */
  function onRowClick(id: SchedulerEventId, event: MouseEvent): void {
    const target = event.target
    if (target instanceof Element && target.closest('button')) return
    // After a drag focus is already there, and revealing it would scroll the
    // grid back from where the planner dropped.
    if (!drag.takeClick()) focusRow(id)
  }

  function scrollTo(instant: ZonedDateTime): void {
    const grid = surface.value
    if (!grid) return
    const ms = instantMs(instant)
    const place = days.value?.place(ms)
    const hours = place
      ? place.offset / 60
      : (ms - layout.value.startMs) / HOUR_MS
    scrollToTop(grid, childPart(grid, 'axis'), hours * measureHourSize(grid))
    if (place) {
      // The first column is beside the hour labels when nothing is scrolled.
      const sides = measureColumns(head.value, grid)
      grid.scrollLeft = Math.round(
        (sides[place.column]?.left ?? 0) - (sides[0]?.left ?? 0),
      )
    }
  }

  return {
    shown,
    days,
    resourceColumns,
    drag,
    draw,
    onTouchMove,
    placesOf,
    piecesOf,
    shownResource,
    overlapsOf,
    columnDate,
    onRowFocus,
    onRowKeydown,
    onRowClick,
  }
}
