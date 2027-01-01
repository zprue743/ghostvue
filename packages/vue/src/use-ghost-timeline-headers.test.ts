import { CalendarDate } from '@internationalized/date'
import { createDateTimeline } from '@ghostvue/core/timeline'
import { describe, expect, it } from 'vitest'

import {
  initialTimelineEnd,
  timelineHeaders,
  timelineUnitsAt,
} from './use-ghost-timeline-headers'

const tenYears = createDateTimeline({
  start: new CalendarDate(2025, 1, 1),
  finish: new CalendarDate(2034, 12, 31),
})

describe('timelineUnitsAt', () => {
  it.each([
    [2000, 'day', 'hour', 1],
    [960, 'day', 'hour', 1],
    [959, 'day', 'hour', 3],
    [320, 'day', 'hour', 3],
    [319, 'day', 'hour', 6],
    [160, 'day', 'hour', 6],
    [159, 'month', 'day', undefined],
    [24, 'month', 'day', undefined],
    [23.9, 'month', 'week', undefined],
    [7, 'month', 'week', undefined],
    [6.9, 'year', 'month', undefined],
    [1.5, 'year', 'month', undefined],
    [1.4, 'year', 'quarter', undefined],
    [0.4, 'year', 'quarter', undefined],
    [0.39, undefined, 'year', undefined],
  ])('shows at %d pixels a day: %s over %s', (zoom, top, bottom, hours) => {
    expect(timelineUnitsAt(zoom, true)).toEqual({ top, bottom, hours })
  })

  it('never shows hours for whole dates', () => {
    expect(timelineUnitsAt(2000, false)).toEqual({
      top: 'month',
      bottom: 'day',
    })
  })
})

describe('initialTimelineEnd', () => {
  it.each([36, 10, 3])('is the end of tick 60 at zoom %d', (zoom) => {
    const units = timelineUnitsAt(zoom, false)
    const end = initialTimelineEnd(tenYears, units)
    expect(timelineHeaders(tenYears, units, 0, end).bottom).toHaveLength(60)
  })

  it('is the end of a range with fewer ticks', () => {
    const units = timelineUnitsAt(0.2, false)
    expect(initialTimelineEnd(tenYears, units)).toBe(tenYears.length)
  })
})
