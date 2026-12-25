import { fromAbsolute, parseZonedDateTime } from '@internationalized/date'

import type { SchedulerEvent, SchedulerInterval } from '../src/ghost-scheduler'

const CHICAGO = 'America/Chicago'
const june8 = (time: string) =>
  parseZonedDateTime(`2027-06-08T${time}-05:00[${CHICAGO}]`)

export interface ResourceEvent extends SchedulerEvent {
  readonly resource: 'north' | 'south' | 'both'
}

/**
 * Two telescopes on one timeline (docs/components/scheduler-spec.md,
 * "Two-resource fixture").
 */
export const twoResourceRange: SchedulerInterval = {
  start: june8('08:00'),
  end: june8('14:00'),
}

export const twoResourceEvents = (): ResourceEvent[] => [
  {
    id: 'n1',
    title: 'North deep field',
    resource: 'north',
    start: june8('09:00'),
    end: june8('11:00'),
    editable: true,
  },
  {
    id: 's1',
    title: 'South comet watch',
    resource: 'south',
    start: june8('09:30'),
    end: june8('10:30'),
    editable: true,
  },
  {
    id: 'n2',
    title: 'North calibration',
    resource: 'north',
    start: june8('10:30'),
    end: june8('11:30'),
    editable: true,
  },
  {
    id: 's2',
    title: 'South survey',
    resource: 'south',
    start: june8('11:00'),
    end: june8('12:00'),
    editable: true,
  },
]

export const sameResource = (a: ResourceEvent, b: ResourceEvent): boolean =>
  a.resource === b.resource || a.resource === 'both' || b.resource === 'both'

/**
 * The performance fixture (docs/components/scheduler-spec.md, "Performance"):
 * 600 events over a 7-day range that includes the November clock change, in
 * 100 clusters of 6 overlapping events, on two resources.
 */
export const performanceRange: SchedulerInterval = {
  start: parseZonedDateTime(`2027-11-01T00:00-05:00[${CHICAGO}]`),
  end: parseZonedDateTime(`2027-11-08T00:00-06:00[${CHICAGO}]`),
}

const MINUTE = 60_000

export function performanceEvents(): ResourceEvent[] {
  const first = performanceRange.start.toDate().getTime()
  return Array.from({ length: 600 }, (_, index) => {
    const cluster = Math.floor(index / 6)
    const position = index % 6
    // A cluster every 100 minutes, whose six events all share its half hour.
    const start = first + (cluster * 100 + position * 5) * MINUTE
    const minutes = 30 + position * 5
    return {
      id: `event-${String(index)}`,
      title: `Event ${String(index)}`,
      resource: position % 2 === 0 ? 'north' : 'south',
      start: fromAbsolute(start, CHICAGO),
      end: fromAbsolute(start + minutes * MINUTE, CHICAGO),
      editable: true,
    }
  })
}
