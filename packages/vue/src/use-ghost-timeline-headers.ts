import type {
  Timeline,
  TimelineTick,
  TimelineUnit,
} from '@ghostvue/core/timeline'

/** What the two header rows show. */
export interface TimelineHeaderUnits {
  /** Without it there is only the bottom row. */
  readonly top?: TimelineUnit | undefined
  readonly bottom: TimelineUnit
  /** Clock hours of a cell, for `hour`. */
  readonly hours?: 1 | 3 | 6
}

/** Ticks of the bottom row in the server's HTML and the first client render. */
const INITIAL_TICKS = 60

/** No unit is longer than this, in days. */
const LONGEST = {
  hour: 0.25,
  day: 1.5,
  week: 7.5,
  month: 32,
  quarter: 93,
  year: 385,
}

/**
 * The units for a width of a day
 * (docs/plans/planning-timeline.md, "Zoom"). Whole dates have no hours.
 */
export function timelineUnitsAt(
  zoom: number,
  hasHours: boolean,
): TimelineHeaderUnits {
  if (hasHours && zoom >= 160) {
    const hours = zoom >= 960 ? 1 : zoom >= 320 ? 3 : 6
    return { top: 'day', bottom: 'hour', hours }
  }
  if (zoom >= 24) return { top: 'month', bottom: 'day' }
  if (zoom >= 7) return { top: 'month', bottom: 'week' }
  if (zoom >= 1.5) return { top: 'year', bottom: 'month' }
  if (zoom >= 0.4) return { top: 'year', bottom: 'quarter' }
  return { bottom: 'year' }
}

/** Where the first ticks of the range end, before anything is measured. */
export function initialTimelineEnd<TDate>(
  timeline: Timeline<TDate>,
  { bottom, hours }: TimelineHeaderUnits,
): number {
  return (
    timeline
      .ticks(bottom, 0, INITIAL_TICKS * LONGEST[bottom], hours)
      .slice(0, INITIAL_TICKS)
      .at(-1)?.to ?? 0
  )
}

export function timelineHeaders<TDate>(
  timeline: Timeline<TDate>,
  { top, bottom, hours }: TimelineHeaderUnits,
  from: number,
  to: number,
): {
  top: readonly TimelineTick<TDate>[]
  bottom: readonly TimelineTick<TDate>[]
} {
  return {
    top: top ? timeline.ticks(top, from, to) : [],
    bottom: timeline.ticks(bottom, from, to, hours),
  }
}
