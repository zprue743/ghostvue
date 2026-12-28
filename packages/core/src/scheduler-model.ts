import {
  CalendarDate,
  CalendarDateTime,
  Time,
  fromAbsolute,
  toCalendarDate,
  toCalendarDateTime,
  toTimeZone,
  toZoned,
  type ZonedDateTime,
} from '@internationalized/date'

/*
 * Vue-free scheduler model (docs/components/scheduler-spec.md, "Time model",
 * "Consumer data"). Everything here is a pure function of its inputs: no
 * `new Date()`, no reading of the runtime's local zone, and no measurement, so
 * server and client compute the same layout.
 *
 * Instants are handled as epoch milliseconds internally and converted to the
 * display zone with `@internationalized/date`, which reads zone rules through
 * `Intl` with an explicit zone. The runtime's own `TZ` never enters.
 */

/** Stable event identity. Never an array index or DOM position. */
export type SchedulerEventId = string

/**
 * A start and an end instant. `end` is exclusive and must be after `start`.
 * The values may carry any time zone; the scheduler compares them as
 * instants and converts them to the display zone only for layout and text.
 */
export interface SchedulerInterval {
  readonly start: ZonedDateTime
  readonly end: ZonedDateTime
}

/**
 * The fields the scheduler reads from an event. Application records extend
 * this type; the scheduler passes the whole record to slots unchanged.
 */
export interface SchedulerEvent extends SchedulerInterval {
  /** Unique, stable ID. Identity for focus, selection, gestures and outcomes. */
  readonly id: SchedulerEventId
  /** Plain text. Event name, row name and announcement subject. */
  readonly title: string
  /** Whether Reschedule and dragging are offered. @default false */
  readonly editable?: boolean
}

/** Identifies a room, person or machine of the application. */
export type SchedulerResourceId = string

/**
 * The single request made for a confirmed, changed move, length or resource.
 * Both intervals are expressed in the display time zone at the moment of the
 * request, so each `ZonedDateTime` names one instant and its offset
 * unambiguously. `proposed` always has the same elapsed duration as
 * `original`, unless `resizable` allows this event to change it.
 */
export interface SchedulerRequest {
  readonly eventId: SchedulerEventId
  /** The event's authoritative times when the request was made. */
  readonly original: SchedulerInterval
  readonly proposed: SchedulerInterval
  /**
   * Present when `resources` is supplied. Equal IDs mean that the resource
   * does not change, which is always so unless `reassignable` allows it.
   */
  readonly resource?: {
    readonly original: SchedulerResourceId
    readonly proposed: SchedulerResourceId
  }
}

/** The application's answer to one request. */
export type SchedulerOutcome =
  | { readonly status: 'accepted' }
  | {
      readonly status: 'rejected'
      /** Complete, localized sentence. Shown visibly and announced. */
      readonly message: string
    }
  /**
   * The user gave up in a dialog of the application, such as "This one or
   * all?". Nothing is shown or announced, and an open editor keeps its draft.
   */
  | { readonly status: 'canceled' }

/**
 * Whether two shown events whose times intersect count as overlapping.
 * Called only for pairs whose intervals intersect; return `false` to say
 * that the pair does not overlap, for example because the events belong to
 * different resources. Must be pure, synchronous and symmetric, and should
 * decide from fields other than the times.
 *
 * Timeline lanes follow the same answers. Two events that share time and do
 * not count as overlapping can get the same lane, so the timeline draws one
 * over the other until application CSS, keyed by `eventAttrs`, places them
 * apart.
 */
export type SchedulerOverlapPredicate<
  TEvent extends SchedulerEvent = SchedulerEvent,
> = (a: TEvent, b: TEvent) => boolean

/** A clock change inside the visible range, in the display zone. */
export interface SchedulerClockChange {
  /** The first instant with the new offset. */
  readonly at: ZonedDateTime
  /** The local date of `at` under the new offset. */
  readonly date: CalendarDate
  /**
   * The local date of `localBefore`, which differs from `date` when the
   * change happens at midnight: in `America/Santiago` on 2027-04-03 the
   * clock goes from 12:00 AM on April 4 back to 11:00 PM on April 3.
   */
  readonly dateBefore: CalendarDate
  /** Offset before the change in milliseconds, as `ZonedDateTime.offset`. */
  readonly offsetBefore: number
  /** Offset after the change in milliseconds, as `ZonedDateTime.offset`. */
  readonly offsetAfter: number
  /**
   * The wall reading of `at` under the old offset: 2:00 AM for both Chicago
   * changes. The clock-change text names this time.
   */
  readonly localBefore: Time
  /**
   * The wall reading of `at` under the new offset: 3:00 AM for the Chicago
   * spring change, 1:00 AM for the fall change.
   */
  readonly localAfter: Time
  readonly direction: 'forward' | 'back'
}

/** A typed local date and time that falls in a forward clock change. */
export interface SchedulerSkippedTime {
  readonly date: CalendarDate
  readonly typed: Time
  /**
   * The gap's first reading with its date, from the clock change whose gap
   * contains the typed date and time (`dateBefore` + `localBefore`).
   * Readings from `gapStart` up to, not including, `gapEnd` do not occur:
   * 2027-03-14 2:00 AM to 3:00 AM in Chicago; 2:00 AM to 2:30 AM in
   * `Australia/Lord_Howe`; 2011-12-30 12:00 AM to 2011-12-31 12:00 AM in
   * `Pacific/Apia`, where the whole date was skipped.
   */
  readonly gapStart: CalendarDateTime
  /** The first reading after the gap (`date` + `localAfter`). */
  readonly gapEnd: CalendarDateTime
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
// Written out: bundlers keep a computed module constant that nothing uses.
const DAY = 86_400_000

function instantMs(value: ZonedDateTime): number {
  return value.toDate().getTime()
}

/** The instant in the display zone. */
function inZone(value: ZonedDateTime, timeZone: string): ZonedDateTime {
  return value.timeZone === timeZone ? value : toTimeZone(value, timeZone)
}

function zonedAt(ms: number, timeZone: string): ZonedDateTime {
  return fromAbsolute(ms, timeZone)
}

function offsetAt(ms: number, timeZone: string): number {
  return zonedAt(ms, timeZone).offset
}

// ---- Clock changes ---------------------------------------------------------------

/*
 * Offsets are sampled once per elapsed hour; a difference between two
 * samples is narrowed to the first millisecond with the new offset. Real
 * zones never change offset twice within an hour, so hourly sampling finds
 * every change while keeping a 31-day range to about 750 conversions.
 */
const SAMPLE_STEP = HOUR

/** Clock changes with `start < at < end`, in instant order. */
export function findClockChanges(
  startMs: number,
  endMs: number,
  timeZone: string,
): SchedulerClockChange[] {
  const changes: SchedulerClockChange[] = []
  if (!(endMs > startMs)) return changes
  let previousMs = startMs
  let previousOffset = offsetAt(startMs, timeZone)
  while (previousMs < endMs) {
    const nextMs = Math.min(previousMs + SAMPLE_STEP, endMs)
    const nextOffset = offsetAt(nextMs, timeZone)
    if (nextOffset !== previousOffset) {
      // Binary search for the first instant with the new offset.
      let low = previousMs
      let high = nextMs
      while (high - low > 1) {
        const middle = Math.floor((low + high) / 2)
        if (offsetAt(middle, timeZone) === previousOffset) low = middle
        else high = middle
      }
      if (high < endMs) {
        changes.push(describeChange(high, previousOffset, nextOffset, timeZone))
      }
    }
    previousMs = nextMs
    previousOffset = nextOffset
  }
  return changes
}

/** Wall reading of an instant under a fixed offset. */
function readingAt(ms: number, offset: number): CalendarDateTime {
  const wall = new Date(ms + offset)
  return new CalendarDateTime(
    wall.getUTCFullYear(),
    wall.getUTCMonth() + 1,
    wall.getUTCDate(),
    wall.getUTCHours(),
    wall.getUTCMinutes(),
    wall.getUTCSeconds(),
    wall.getUTCMilliseconds(),
  )
}

function timeOf(value: CalendarDateTime): Time {
  return new Time(value.hour, value.minute, value.second, value.millisecond)
}

function dateOf(value: CalendarDateTime): CalendarDate {
  return new CalendarDate(value.year, value.month, value.day)
}

function describeChange(
  atMs: number,
  offsetBefore: number,
  offsetAfter: number,
  timeZone: string,
): SchedulerClockChange {
  const before = readingAt(atMs, offsetBefore)
  const after = readingAt(atMs, offsetAfter)
  return {
    at: zonedAt(atMs, timeZone),
    date: dateOf(after),
    dateBefore: dateOf(before),
    offsetBefore,
    offsetAfter,
    localBefore: timeOf(before),
    localAfter: timeOf(after),
    direction: offsetAfter > offsetBefore ? 'forward' : 'back',
  }
}

/** The first instant of a local date in the zone (after a skipped midnight, the change). */
export function startOfLocalDay(date: CalendarDate, timeZone: string): number {
  const midnight = new CalendarDateTime(date.year, date.month, date.day)
  const earlier = toZoned(midnight, timeZone, 'earlier')
  const later = toZoned(midnight, timeZone, 'later')
  if (earlier.compare(later) === 0) return instantMs(earlier)
  // Repeated midnight: the date starts at the first reading. Skipped
  // midnight: 'earlier' reads on the previous date, so the date starts at
  // the first instant after the gap.
  return toCalendarDateTime(earlier).compare(midnight) === 0
    ? instantMs(earlier)
    : instantMs(later)
}

/** Whether a local date has at least one instant in the zone. */
export function localDateOccurs(date: CalendarDate, timeZone: string): boolean {
  const start = zonedAt(startOfLocalDay(date, timeZone), timeZone)
  return toCalendarDate(start).compare(date) === 0
}

// ---- Typed times ----------------------------------------------------------------

/** A typed date and time classified in the display zone (spec "Typed times"). */
export type SchedulerTypedTime =
  | { readonly kind: 'unique'; readonly instant: ZonedDateTime }
  | {
      readonly kind: 'repeated'
      readonly first: ZonedDateTime
      readonly second: ZonedDateTime
    }
  | { readonly kind: 'skipped'; readonly gap: SchedulerSkippedTime }

/**
 * Converts with `'earlier'` and `'later'`, never `'compatible'`, which would
 * silently pick an instant. A skipped reading's gap comes from the forward
 * clock change that contains it, never from the shifted readings of the two
 * conversions.
 */
export function classifyTypedTime(
  date: CalendarDate,
  time: Time,
  timeZone: string,
): SchedulerTypedTime {
  const wall = new CalendarDateTime(
    date.year,
    date.month,
    date.day,
    time.hour,
    time.minute,
    time.second,
    time.millisecond,
  )
  const earlier = toZoned(wall, timeZone, 'earlier')
  const later = toZoned(wall, timeZone, 'later')
  if (earlier.compare(later) === 0) return { kind: 'unique', instant: earlier }
  if (
    toCalendarDateTime(earlier).compare(wall) === 0 &&
    toCalendarDateTime(later).compare(wall) === 0
  ) {
    return { kind: 'repeated', first: earlier, second: later }
  }
  // The change lies between the two conversions; widen by a day each side
  // so a gap that starts on the previous date or ends on the next is found.
  const changes = findClockChanges(
    instantMs(earlier) - DAY,
    instantMs(later) + DAY,
    timeZone,
  )
  for (const change of changes) {
    if (change.direction !== 'forward') continue
    const gapStart = toDateTime(change.dateBefore, change.localBefore)
    const gapEnd = toDateTime(change.date, change.localAfter)
    if (wall.compare(gapStart) >= 0 && wall.compare(gapEnd) < 0) {
      return {
        kind: 'skipped',
        gap: { date, typed: time, gapStart, gapEnd },
      }
    }
  }
  // Unreachable for real zone data; treat the reading as its earlier instant
  // read back, which keeps the editor from proposing a time it cannot name.
  /* v8 ignore next 2 */
  return {
    kind: 'skipped',
    gap: {
      date,
      typed: time,
      gapStart: toCalendarDateTime(earlier),
      gapEnd: toCalendarDateTime(later),
    },
  }
}

function toDateTime(date: CalendarDate, time: Time): CalendarDateTime {
  return new CalendarDateTime(
    date.year,
    date.month,
    date.day,
    time.hour,
    time.minute,
    time.second,
    time.millisecond,
  )
}

// ---- Layout ----------------------------------------------------------------------------

/** One shown event with its derived layout (spec "Consumer data"). */
export interface SchedulerEntry<TEvent extends SchedulerEvent> {
  readonly event: TEvent
  readonly id: SchedulerEventId
  /** Index in `events`, for SSR-stable element IDs. */
  readonly ordinal: number
  /** Position in display order. */
  readonly index: number
  readonly startMs: number
  readonly endMs: number
  /** Elapsed minutes from `range.start`, clipped to the range. */
  readonly offset: number
  readonly length: number
  readonly clippedStart: boolean
  readonly clippedEnd: boolean
  readonly lane: number
  readonly lanes: number
  /** Titles of the other shown events that overlap, in display order. */
  readonly overlaps: readonly string[]
  /** Local date (display zone) the agenda lists the event under. */
  readonly day: CalendarDate
}

export interface SchedulerLayoutProblems {
  readonly duplicateIds: readonly SchedulerEventId[]
  readonly invertedIds: readonly SchedulerEventId[]
}

export interface SchedulerAgendaDay<TEvent extends SchedulerEvent> {
  readonly date: CalendarDate
  /** `YYYY-MM-DD`, a stable key. */
  readonly key: string
  readonly entries: readonly SchedulerEntry<TEvent>[]
}

export interface SchedulerLayout<TEvent extends SchedulerEvent> {
  readonly validRange: boolean
  readonly startMs: number
  readonly endMs: number
  /** Elapsed minutes in the range. */
  readonly rangeMinutes: number
  /** Shown events in display order. */
  readonly entries: readonly SchedulerEntry<TEvent>[]
  readonly entryById: ReadonlyMap<SchedulerEventId, SchedulerEntry<TEvent>>
  readonly days: readonly SchedulerAgendaDay<TEvent>[]
  readonly clockChanges: readonly SchedulerClockChange[]
  readonly problems: SchedulerLayoutProblems
}

const everyPair = () => true

/** Whether two intervals overlap; `end` is exclusive, so back-to-back events do not. */
function intervalsOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && bStart < aEnd
}

/**
 * Display order, overlap groups, lanes, overlap text and agenda days, in
 * O(n log n) plus one step per pair of events that share time. Recomputed
 * only when `events`, `range`, `timeZone` or the overlap relation change.
 * `counts` is asked once per pair that shares time, the earlier event in
 * display order first.
 */
export function layoutSchedule<TEvent extends SchedulerEvent>(
  events: readonly TEvent[],
  range: SchedulerInterval,
  timeZone: string,
  counts: SchedulerOverlapPredicate<TEvent> = everyPair,
): SchedulerLayout<TEvent> {
  const startMs = instantMs(range.start)
  const endMs = instantMs(range.end)
  const validRange = endMs > startMs
  const seen = new Set<SchedulerEventId>()
  const duplicateIds: SchedulerEventId[] = []
  const invertedIds: SchedulerEventId[] = []
  const candidates: {
    event: TEvent
    ordinal: number
    startMs: number
    endMs: number
  }[] = []

  events.forEach((event, ordinal) => {
    if (seen.has(event.id)) {
      duplicateIds.push(event.id)
      return
    }
    seen.add(event.id)
    const eventStart = instantMs(event.start)
    const eventEnd = instantMs(event.end)
    if (!(eventEnd > eventStart)) {
      invertedIds.push(event.id)
      return
    }
    if (!validRange || !intervalsOverlap(eventStart, eventEnd, startMs, endMs))
      return
    candidates.push({ event, ordinal, startMs: eventStart, endMs: eventEnd })
  })

  candidates.sort(
    (a, b) =>
      a.startMs - b.startMs || a.endMs - b.endMs || a.ordinal - b.ordinal,
  )

  // An overlap group is every event connected through the relation. Each
  // event takes the lowest lane that no earlier event it overlaps holds, and
  // the group's lane count is its highest lane plus one. When every pair that
  // shares time overlaps, that is the group's maximum concurrency.
  const lanes: number[] = []
  const neighbors: number[][] = candidates.map(() => [])
  // An event is in the group of the event it points to; one that points to
  // itself names its group.
  const groups = candidates.map((_, index) => index)
  const groupOf = (index: number): number => {
    const next = groups[index] ?? index
    return next === index ? index : (groups[index] = groupOf(next))
  }
  candidates.forEach((candidate, index) => {
    // Only earlier events are neighbors yet; they all have their lanes.
    const held = new Set(neighbors[index]?.map((other) => lanes[other]))
    let lane = 0
    while (held.has(lane)) lane += 1
    lanes.push(lane)
    // Starts only increase, so the first event past this one's end is the last.
    for (let next = index + 1; next < candidates.length; next += 1) {
      const other = candidates[next]
      if (!other || other.startMs >= candidate.endMs) break
      if (!counts(candidate.event, other.event)) continue
      neighbors[index]?.push(next)
      neighbors[next]?.push(index)
      groups[groupOf(next)] = groupOf(index)
    }
  })
  const laneCounts = new Map<number, number>()
  lanes.forEach((lane, index) => {
    const group = groupOf(index)
    laneCounts.set(group, Math.max(laneCounts.get(group) ?? 1, lane + 1))
  })

  const entries: SchedulerEntry<TEvent>[] = candidates.map(
    (candidate, index) => {
      const shownStart = Math.max(candidate.startMs, startMs)
      const shownEnd = Math.min(candidate.endMs, endMs)
      return {
        event: candidate.event,
        id: candidate.event.id,
        ordinal: candidate.ordinal,
        index,
        startMs: candidate.startMs,
        endMs: candidate.endMs,
        offset: (shownStart - startMs) / MINUTE,
        length: (shownEnd - shownStart) / MINUTE,
        clippedStart: candidate.startMs < startMs,
        clippedEnd: candidate.endMs > endMs,
        lane: lanes[index] ?? 0,
        lanes: laneCounts.get(groupOf(index)) ?? 1,
        overlaps: (neighbors[index] ?? []).flatMap(
          (other) => candidates[other]?.event.title ?? [],
        ),
        day: toCalendarDate(zonedAt(shownStart, timeZone)),
      }
    },
  )

  const entryById = new Map<SchedulerEventId, SchedulerEntry<TEvent>>()
  for (const entry of entries) entryById.set(entry.id, entry)

  const days: SchedulerAgendaDay<TEvent>[] = []
  if (validRange) {
    const first = toCalendarDate(zonedAt(startMs, timeZone))
    const last = toCalendarDate(zonedAt(endMs - 1, timeZone))
    const byDay = new Map<string, SchedulerEntry<TEvent>[]>()
    for (const entry of entries) {
      const key = entry.day.toString()
      const list = byDay.get(key)
      if (list) list.push(entry)
      else byDay.set(key, [entry])
    }
    // Counted, not "until past the last date": adding a day to 9999-12-31
    // returns the same date, so waiting for a later one would never finish.
    const dayCount = last.compare(first) + 1
    for (let offset = 0; offset < dayCount; offset += 1) {
      const date = first.add({ days: offset })
      // A date skipped by a clock change (Pacific/Apia, 2011-12-30) has no
      // instant of its own: its first instant reads as the next date.
      if (!localDateOccurs(date, timeZone)) continue
      const key = date.toString()
      days.push({ date, key, entries: byDay.get(key) ?? [] })
    }
  }

  return {
    validRange,
    startMs,
    endMs,
    rangeMinutes: validRange ? (endMs - startMs) / MINUTE : 0,
    entries,
    entryById,
    days,
    clockChanges: validRange ? findClockChanges(startMs, endMs, timeZone) : [],
    problems: { duplicateIds, invertedIds },
  }
}

/**
 * The events in `layout` that `moved` would overlap at a proposed interval, in
 * display order. Give the layout a range that contains the interval: an event
 * outside the range is not in it. `moved` is passed to `countsAsOverlap` as
 * supplied, with its current times.
 */
export function findScheduleOverlaps<TEvent extends SchedulerEvent>(
  layout: SchedulerLayout<TEvent>,
  moved: TEvent,
  interval: SchedulerInterval,
  countsAsOverlap: SchedulerOverlapPredicate<TEvent> = everyPair,
): TEvent[] {
  const startMs = instantMs(interval.start)
  const endMs = instantMs(interval.end)
  return layout.entries
    .filter(
      (entry) =>
        entry.id !== moved.id &&
        intervalsOverlap(startMs, endMs, entry.startMs, entry.endMs) &&
        countsAsOverlap(moved, entry.event),
    )
    .map((entry) => entry.event)
}

// ---- Requests ----------------------------------------------------------------------

/**
 * The request for a new start and, when `durationMs` is given, a new length:
 * both intervals in the display zone, `proposed.end` the new start plus the
 * elapsed duration in milliseconds (spec "Requests"). Without `durationMs`
 * the authoritative duration is kept, as for every move.
 */
export function buildSchedulerRequest(
  event: SchedulerEvent,
  proposedStart: ZonedDateTime,
  timeZone: string,
  durationMs?: number,
): SchedulerRequest {
  const duration = durationMs ?? instantMs(event.end) - instantMs(event.start)
  const start = inZone(proposedStart, timeZone)
  return {
    eventId: event.id,
    original: {
      start: inZone(event.start, timeZone),
      end: inZone(event.end, timeZone),
    },
    proposed: { start, end: start.add({ milliseconds: duration }) },
  }
}
