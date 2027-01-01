import type { SchedulerEvent, SchedulerLayout } from '@ghostvue/core/scheduler'
import {
  toCalendarDate,
  type CalendarDate,
  type ZonedDateTime,
} from '@internationalized/date'

import {
  instantMs,
  MINUTE,
  offsetAt,
  repeatedOccurrence,
  zonedAt,
} from './clock-changes'
import { dragBounds, endInRange, wallClockInstants } from './scheduler-model'

/*
 * The shared clock axis of GhostScheduler's day columns (docs/components/
 * scheduler-spec.md, "Day columns"). Every column is one local date. The axis
 * holds each clock time that at least one shown day has, in order, so a clock
 * time has one height in all columns. A repeated time is on it twice, and the
 * second one follows the whole first pass, as it does in the day that has it.
 *
 * Pure functions of their inputs, like `scheduler-model.ts`.
 */

const DAY = 86_400_000

/** A stretch of a day that the axis shows at one scale, `[startMs, endMs)`. */
interface DayPart {
  readonly startMs: number
  readonly endMs: number
  /** Axis minutes of `startMs`. */
  readonly offset: number
}

/** A stretch of the axis, in minutes. */
interface AxisSpan {
  readonly offset: number
  readonly length: number
}

export interface SchedulerDayColumn {
  readonly date: CalendarDate
  /** `YYYY-MM-DD`, a stable key. */
  readonly key: string
  /** What `range` shows of the date, in order. Never empty. */
  readonly parts: readonly DayPart[]
  /** The clock times of the axis that the day does not have. */
  readonly missing: readonly AxisSpan[]
}

export interface SchedulerDayAxis {
  /** Height of the axis. */
  readonly minutes: number
  readonly columns: readonly SchedulerDayColumn[]
  /** The whole hours, each named by an instant that has this height. */
  readonly hours: readonly {
    readonly offset: number
    readonly instant: ZonedDateTime
  }[]
}

/** A height in a column. */
export interface SchedulerDayPlace {
  readonly column: number
  /** Axis minutes. */
  readonly offset: number
}

/** The part of an interval that one column shows. */
export interface SchedulerDayPiece extends SchedulerDayPlace {
  readonly length: number
}

/** Clock times of one pass, in milliseconds from midnight. */
interface ClockSpan {
  readonly from: number
  readonly to: number
  /**
   * Where the first pass ends. A second pass follows that on the axis, also
   * when the range cuts it off before it has repeated everything.
   */
  readonly firstTo: number
}

interface ClockPart extends ClockSpan {
  readonly second: boolean
  readonly startMs: number
}

/** What the spans cover together, in order and without overlap. */
function union(spans: readonly ClockSpan[]): ClockSpan[] {
  const merged: { from: number; to: number; firstTo: number }[] = []
  for (const span of [...spans].sort((a, b) => a.from - b.from)) {
    const last = merged[merged.length - 1]
    if (last && span.from <= last.to) {
      last.to = Math.max(last.to, span.to)
      last.firstTo = Math.max(last.firstTo, span.firstTo)
    } else merged.push({ ...span })
  }
  return merged
}

/** The clock times that `range` shows of each local date, by days since 1970. */
function clockParts(
  layout: SchedulerLayout<SchedulerEvent>,
  timeZone: string,
): Map<number, ClockPart[]> {
  const days = new Map<number, ClockPart[]>()
  let startMs = layout.startMs
  for (const stop of [
    ...layout.clockChanges.map(({ at }) => instantMs(at)),
    layout.endMs,
  ]) {
    const offset = offsetAt(startMs, timeZone)
    while (startMs < stop) {
      const day = Math.floor((startMs + offset) / DAY)
      const midnight = day * DAY - offset
      const endMs = Math.min(stop, midnight + DAY)
      const parts = days.get(day) ?? []
      days.set(day, parts)
      const from = startMs - midnight
      const to = endMs - midnight
      // A clock that went back reads times again that the day already had.
      const firstTo = Math.max(from, ...parts.map((part) => part.to))
      const again = Math.min(to, firstTo)
      if (again > from) {
        parts.push({ second: true, startMs, from, to: again, firstTo })
      }
      if (to > again) {
        parts.push({
          second: false,
          startMs: midnight + again,
          from: again,
          to,
          firstTo: to,
        })
      }
      startMs = endMs
    }
  }
  return days
}

export function layoutDayAxis(
  layout: SchedulerLayout<SchedulerEvent>,
  timeZone: string,
): SchedulerDayAxis {
  if (!layout.validRange) return { minutes: 0, columns: [], hours: [] }
  const days = [...clockParts(layout, timeZone)].sort(([a], [b]) => a - b)
  const all = days.flatMap(([, parts]) => parts)

  // The axis: the times of a first pass, with each second pass where the first
  // one ends.
  const strips: {
    second: boolean
    from: number
    to: number
    offset: number
  }[] = []
  let height = 0
  const add = (second: boolean, from: number, to: number) => {
    if (to > from) strips.push({ second, from, to, offset: height })
    height += (to - from) / MINUTE
  }
  const seconds = union(all.filter(({ second }) => second))
  for (const first of union(all.filter(({ second }) => !second))) {
    let { from } = first
    for (const again of seconds) {
      if (again.firstTo <= from || again.firstTo > first.to) continue
      add(false, from, again.firstTo)
      add(true, again.from, again.to)
      from = again.firstTo
    }
    add(false, from, first.to)
  }

  const hours = new Map<number, ZonedDateTime>()
  const columns = days.map(([, dayParts]): SchedulerDayColumn => {
    const parts: DayPart[] = []
    const missing: AxisSpan[] = []
    let shown = 0
    const skipTo = (offset: number) => {
      if (offset > shown)
        missing.push({ offset: shown, length: offset - shown })
    }
    for (const part of dayParts) {
      for (const strip of strips) {
        const from = Math.max(part.from, strip.from)
        const to = Math.min(part.to, strip.to)
        if (strip.second !== part.second || to <= from) continue
        const startMs = part.startMs + from - part.from
        const offset = strip.offset + (from - strip.from) / MINUTE
        parts.push({ startMs, endMs: startMs + to - from, offset })
        skipTo(offset)
        shown = offset + (to - from) / MINUTE
        const hour = 60 * MINUTE
        for (let at = Math.ceil(from / hour) * hour; at < to; at += hour) {
          const height = offset + (at - from) / MINUTE
          const known = hours.get(height)
          const instant = zonedAt(startMs + at - from, timeZone)
          // Named after a day that has the hour once, when there is one.
          if (
            !known ||
            (repeatedOccurrence(known) && !repeatedOccurrence(instant))
          ) {
            hours.set(height, instant)
          }
        }
      }
    }
    skipTo(height)
    const date = toCalendarDate(zonedAt(parts[0]?.startMs ?? 0, timeZone))
    return { date, key: date.toString(), parts, missing }
  })

  return {
    minutes: height,
    columns,
    hours: [...hours]
      .sort(([a], [b]) => a - b)
      .map(([offset, instant]) => ({ offset, instant })),
  }
}

/**
 * Where an instant is. As an `end` it belongs to the time before it, so the
 * end of a day is at the end of that day's column.
 */
export function placeInDays(
  axis: SchedulerDayAxis,
  ms: number,
  end = false,
): SchedulerDayPlace | undefined {
  for (const [column, { parts }] of axis.columns.entries()) {
    for (const part of parts) {
      if (
        end
          ? ms > part.startMs && ms <= part.endMs
          : ms >= part.startMs && ms < part.endMs
      ) {
        return { column, offset: part.offset + (ms - part.startMs) / MINUTE }
      }
    }
  }
  return undefined
}

/** What each column shows of an interval, in column order. */
export function dayPieces(
  axis: SchedulerDayAxis,
  startMs: number,
  endMs: number,
): SchedulerDayPiece[] {
  return axis.columns.flatMap(({ parts }, column) => {
    const shown = parts.filter(
      (part) => part.endMs > startMs && part.startMs < endMs,
    )
    const first = shown[0]
    const last = shown[shown.length - 1]
    if (!first || !last) return []
    const offset = first.offset + Math.max(0, startMs - first.startMs) / MINUTE
    const end =
      last.offset + (Math.min(endMs, last.endMs) - last.startMs) / MINUTE
    return [{ column, offset, length: end - offset }]
  })
}

/** The instant at a height in a column, or the closest one that the day has. */
export function instantOnAxis(
  axis: SchedulerDayAxis,
  column: number,
  offset: number,
): number {
  let closest = Number.NaN
  let distance = Infinity
  for (const part of axis.columns[column]?.parts ?? []) {
    const length = (part.endMs - part.startMs) / MINUTE
    const inside = Math.min(length, Math.max(0, offset - part.offset))
    const away = Math.abs(part.offset + inside - offset)
    if (away < distance) {
      closest = part.startMs + inside * MINUTE
      distance = away
    }
  }
  return closest
}

/**
 * The preview start of a drag, or the preview end of a resize, in epoch
 * milliseconds. The column gives the date and the height the clock time: the
 * own instant moves by `by.columns` and by `by.minutes` of the axis, and the
 * nearest snap target of that date wins, the earlier in a tie. The own instant
 * is a candidate in its own column. The limits are those of the timeline
 * (`dragBounds`, `endInRange`). When they leave the date out, the closest one
 * inside them is used. `undefined` when the event has no target.
 */
export function snapInDays(
  axis: SchedulerDayAxis,
  layout: SchedulerLayout<SchedulerEvent>,
  event: {
    readonly startMs: number
    readonly endMs: number
    /** Moves the end and keeps the start. */
    readonly resize: boolean
  },
  by: { readonly columns: number; readonly minutes: number },
  snapMinutes: number,
  timeZone: string,
): number | undefined {
  const { startMs, endMs, resize } = event
  const own = resize ? endMs : startMs
  let lowest: number
  let highest: number
  if (resize) {
    if (!endInRange(layout, endMs)) return undefined
    lowest = Math.max(startMs, layout.startMs) + 1
    highest = layout.endMs
  } else {
    const bounds = dragBounds(layout, startMs, endMs)
    if (!bounds) return undefined
    lowest = Math.max(startMs + bounds.min, layout.startMs)
    highest = startMs + bounds.max
  }
  const from =
    placeInDays(axis, own, resize) ?? placeBefore(axis, own, timeZone)
  const height = from.offset + by.minutes
  const lowestColumn = placeInDays(axis, lowest, resize)?.column ?? 0
  const highestColumn = placeInDays(axis, highest, resize)?.column ?? 0
  const wanted = from.column + by.columns
  const column = Math.min(highestColumn, Math.max(lowestColumn, wanted))
  // An event that began before the range stays there while that is closer.
  if (
    from.column < lowestColumn &&
    wanted - from.column <= Math.abs(column - wanted)
  ) {
    return own
  }

  const parts = axis.columns[column]?.parts ?? []
  const dayStart = parts[0]?.startMs ?? 0
  const dayEnd = parts[parts.length - 1]?.endMs ?? 0
  // An end can be the end of the day, and a start the start of it.
  const first = Math.max(lowest, resize ? dayStart + 1 : dayStart)
  const last = Math.min(highest, resize ? dayEnd : dayEnd - 1)
  const targets =
    last < first
      ? []
      : wallClockInstants(
          first,
          last + 1,
          snapMinutes,
          layout.clockChanges.filter(({ at }) => {
            const ms = instantMs(at)
            return ms > first && ms <= last
          }),
          timeZone,
        )
  if (column === from.column) targets.push(own)
  let best = own
  let distance = Infinity
  for (const target of targets) {
    // The axis does not have an own start before the range.
    const place = target === own ? from : placeInDays(axis, target, resize)
    if (place?.column !== column) continue
    const away = Math.abs(place.offset - height)
    if (away < distance || (away === distance && target < best)) {
      best = target
      distance = away
    }
  }
  return best
}

/**
 * The place of a start before the range: its date and its clock time. That can
 * be above the axis, where the first day starts later than the event.
 */
function placeBefore(
  axis: SchedulerDayAxis,
  ms: number,
  timeZone: string,
): SchedulerDayPlace {
  const date = toCalendarDate(zonedAt(ms, timeZone))
  const first = axis.columns[0]
  const column = first ? date.compare(first.date) : 0
  const clockOf = (at: number) => (at + offsetAt(at, timeZone)) % DAY
  const below = (offset: number, at: number) =>
    offset + (clockOf(ms) - clockOf(at)) / MINUTE
  const top = first?.parts[0]
  let offset = top ? below(top.offset, top.startMs) : 0
  for (const hour of axis.hours) {
    const at = instantMs(hour.instant)
    if (clockOf(at) <= clockOf(ms)) offset = below(hour.offset, at)
  }
  return { column, offset }
}

/** The axis of a layout, with what a grid asks of it. */
export function dayColumns(
  layout: SchedulerLayout<SchedulerEvent>,
  timeZone: string,
) {
  const axis = layoutDayAxis(layout, timeZone)
  return {
    ...axis,
    /** See {@link placeInDays}. */
    place: (ms: number) => placeInDays(axis, ms),
    /** See {@link dayPieces}. */
    pieces: (startMs: number, endMs: number) => dayPieces(axis, startMs, endMs),
    /** See {@link instantOnAxis}. */
    instantAt: (column: number, offset: number) =>
      instantOnAxis(axis, column, offset),
    /** See {@link snapInDays}. */
    snap: (
      event: Parameters<typeof snapInDays>[2],
      by: Parameters<typeof snapInDays>[3],
      snapMinutes: number,
    ) => snapInDays(axis, layout, event, by, snapMinutes, timeZone),
  }
}

export type SchedulerDayColumns = ReturnType<typeof dayColumns>
