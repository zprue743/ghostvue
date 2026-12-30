import { CalendarDate, CalendarDateTime, Time, fromAbsolute, toCalendarDate, toCalendarDateTime, toTimeZone, toZoned, } from '@internationalized/date';
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
// Written out: bundlers keep a computed module constant that nothing uses.
const DAY = 86_400_000;
function instantMs(value) {
    return value.toDate().getTime();
}
/** The instant in the display zone. */
function inZone(value, timeZone) {
    return value.timeZone === timeZone ? value : toTimeZone(value, timeZone);
}
function zonedAt(ms, timeZone) {
    return fromAbsolute(ms, timeZone);
}
function offsetAt(ms, timeZone) {
    return zonedAt(ms, timeZone).offset;
}
// ---- Clock changes ---------------------------------------------------------------
/*
 * Offsets are sampled once per elapsed hour; a difference between two
 * samples is narrowed to the first millisecond with the new offset. Real
 * zones never change offset twice within an hour, so hourly sampling finds
 * every change while keeping a 31-day range to about 750 conversions.
 */
const SAMPLE_STEP = HOUR;
/** Clock changes with `start < at < end`, in instant order. */
export function findClockChanges(startMs, endMs, timeZone) {
    const changes = [];
    if (!(endMs > startMs))
        return changes;
    let previousMs = startMs;
    let previousOffset = offsetAt(startMs, timeZone);
    while (previousMs < endMs) {
        const nextMs = Math.min(previousMs + SAMPLE_STEP, endMs);
        const nextOffset = offsetAt(nextMs, timeZone);
        if (nextOffset !== previousOffset) {
            // Binary search for the first instant with the new offset.
            let low = previousMs;
            let high = nextMs;
            while (high - low > 1) {
                const middle = Math.floor((low + high) / 2);
                if (offsetAt(middle, timeZone) === previousOffset)
                    low = middle;
                else
                    high = middle;
            }
            if (high < endMs) {
                changes.push(describeChange(high, previousOffset, nextOffset, timeZone));
            }
        }
        previousMs = nextMs;
        previousOffset = nextOffset;
    }
    return changes;
}
/** Wall reading of an instant under a fixed offset. */
function readingAt(ms, offset) {
    const wall = new Date(ms + offset);
    return new CalendarDateTime(wall.getUTCFullYear(), wall.getUTCMonth() + 1, wall.getUTCDate(), wall.getUTCHours(), wall.getUTCMinutes(), wall.getUTCSeconds(), wall.getUTCMilliseconds());
}
function timeOf(value) {
    return new Time(value.hour, value.minute, value.second, value.millisecond);
}
function dateOf(value) {
    return new CalendarDate(value.year, value.month, value.day);
}
function describeChange(atMs, offsetBefore, offsetAfter, timeZone) {
    const before = readingAt(atMs, offsetBefore);
    const after = readingAt(atMs, offsetAfter);
    return {
        at: zonedAt(atMs, timeZone),
        date: dateOf(after),
        dateBefore: dateOf(before),
        offsetBefore,
        offsetAfter,
        localBefore: timeOf(before),
        localAfter: timeOf(after),
        direction: offsetAfter > offsetBefore ? 'forward' : 'back',
    };
}
/** The first instant of a local date in the zone (after a skipped midnight, the change). */
export function startOfLocalDay(date, timeZone) {
    const midnight = new CalendarDateTime(date.year, date.month, date.day);
    const earlier = toZoned(midnight, timeZone, 'earlier');
    const later = toZoned(midnight, timeZone, 'later');
    if (earlier.compare(later) === 0)
        return instantMs(earlier);
    // Repeated midnight: the date starts at the first reading. Skipped
    // midnight: 'earlier' reads on the previous date, so the date starts at
    // the first instant after the gap.
    return toCalendarDateTime(earlier).compare(midnight) === 0
        ? instantMs(earlier)
        : instantMs(later);
}
/** Whether a local date has at least one instant in the zone. */
export function localDateOccurs(date, timeZone) {
    const start = zonedAt(startOfLocalDay(date, timeZone), timeZone);
    return toCalendarDate(start).compare(date) === 0;
}
/**
 * Converts with `'earlier'` and `'later'`, never `'compatible'`, which would
 * silently pick an instant. A skipped reading's gap comes from the forward
 * clock change that contains it, never from the shifted readings of the two
 * conversions.
 */
export function classifyTypedTime(date, time, timeZone) {
    const wall = new CalendarDateTime(date.year, date.month, date.day, time.hour, time.minute, time.second, time.millisecond);
    const earlier = toZoned(wall, timeZone, 'earlier');
    const later = toZoned(wall, timeZone, 'later');
    if (earlier.compare(later) === 0)
        return { kind: 'unique', instant: earlier };
    if (toCalendarDateTime(earlier).compare(wall) === 0 &&
        toCalendarDateTime(later).compare(wall) === 0) {
        return { kind: 'repeated', first: earlier, second: later };
    }
    // The change lies between the two conversions; widen by a day each side
    // so a gap that starts on the previous date or ends on the next is found.
    const changes = findClockChanges(instantMs(earlier) - DAY, instantMs(later) + DAY, timeZone);
    for (const change of changes) {
        if (change.direction !== 'forward')
            continue;
        const gapStart = toDateTime(change.dateBefore, change.localBefore);
        const gapEnd = toDateTime(change.date, change.localAfter);
        if (wall.compare(gapStart) >= 0 && wall.compare(gapEnd) < 0) {
            return {
                kind: 'skipped',
                gap: { date, typed: time, gapStart, gapEnd },
            };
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
    };
}
function toDateTime(date, time) {
    return new CalendarDateTime(date.year, date.month, date.day, time.hour, time.minute, time.second, time.millisecond);
}
const everyPair = () => true;
/** Whether two intervals overlap; `end` is exclusive, so back-to-back events do not. */
function intervalsOverlap(aStart, aEnd, bStart, bEnd) {
    return aStart < bEnd && bStart < aEnd;
}
/**
 * Display order, overlap groups, lanes, overlap text and agenda days, in
 * O(n log n) plus one step per pair of events that share time. Recomputed
 * only when `events`, `range`, `timeZone` or the overlap relation change.
 * `counts` is asked once per pair that shares time, the earlier event in
 * display order first.
 */
export function layoutSchedule(events, range, timeZone, counts = everyPair) {
    const startMs = instantMs(range.start);
    const endMs = instantMs(range.end);
    const validRange = endMs > startMs;
    const seen = new Set();
    const duplicateIds = [];
    const invertedIds = [];
    const candidates = [];
    events.forEach((event, ordinal) => {
        if (seen.has(event.id)) {
            duplicateIds.push(event.id);
            return;
        }
        seen.add(event.id);
        const eventStart = instantMs(event.start);
        const eventEnd = instantMs(event.end);
        if (!(eventEnd > eventStart)) {
            invertedIds.push(event.id);
            return;
        }
        if (!validRange || !intervalsOverlap(eventStart, eventEnd, startMs, endMs))
            return;
        candidates.push({ event, ordinal, startMs: eventStart, endMs: eventEnd });
    });
    candidates.sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs || a.ordinal - b.ordinal);
    // An overlap group is every event connected through the relation. Each
    // event takes the lowest lane that no earlier event it overlaps holds, and
    // the group's lane count is its highest lane plus one. When every pair that
    // shares time overlaps, that is the group's maximum concurrency.
    const lanes = [];
    const neighbors = candidates.map(() => []);
    // An event is in the group of the event it points to; one that points to
    // itself names its group.
    const groups = candidates.map((_, index) => index);
    const groupOf = (index) => {
        const next = groups[index] ?? index;
        return next === index ? index : (groups[index] = groupOf(next));
    };
    candidates.forEach((candidate, index) => {
        // Only earlier events are neighbors yet; they all have their lanes.
        const held = new Set(neighbors[index]?.map((other) => lanes[other]));
        let lane = 0;
        while (held.has(lane))
            lane += 1;
        lanes.push(lane);
        // Starts only increase, so the first event past this one's end is the last.
        for (let next = index + 1; next < candidates.length; next += 1) {
            const other = candidates[next];
            if (!other || other.startMs >= candidate.endMs)
                break;
            if (!counts(candidate.event, other.event))
                continue;
            neighbors[index]?.push(next);
            neighbors[next]?.push(index);
            groups[groupOf(next)] = groupOf(index);
        }
    });
    const laneCounts = new Map();
    lanes.forEach((lane, index) => {
        const group = groupOf(index);
        laneCounts.set(group, Math.max(laneCounts.get(group) ?? 1, lane + 1));
    });
    const entries = candidates.map((candidate, index) => {
        const shownStart = Math.max(candidate.startMs, startMs);
        const shownEnd = Math.min(candidate.endMs, endMs);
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
            overlaps: (neighbors[index] ?? []).flatMap((other) => candidates[other]?.event.title ?? []),
            day: toCalendarDate(zonedAt(shownStart, timeZone)),
        };
    });
    const entryById = new Map();
    for (const entry of entries)
        entryById.set(entry.id, entry);
    const days = [];
    if (validRange) {
        const first = toCalendarDate(zonedAt(startMs, timeZone));
        const last = toCalendarDate(zonedAt(endMs - 1, timeZone));
        const byDay = new Map();
        for (const entry of entries) {
            const key = entry.day.toString();
            const list = byDay.get(key);
            if (list)
                list.push(entry);
            else
                byDay.set(key, [entry]);
        }
        // Counted, not "until past the last date": adding a day to 9999-12-31
        // returns the same date, so waiting for a later one would never finish.
        const dayCount = last.compare(first) + 1;
        for (let offset = 0; offset < dayCount; offset += 1) {
            const date = first.add({ days: offset });
            // A date skipped by a clock change (Pacific/Apia, 2011-12-30) has no
            // instant of its own: its first instant reads as the next date.
            if (!localDateOccurs(date, timeZone))
                continue;
            const key = date.toString();
            days.push({ date, key, entries: byDay.get(key) ?? [] });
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
    };
}
/**
 * The events in `layout` that `moved` would overlap at a proposed interval, in
 * display order. Give the layout a range that contains the interval: an event
 * outside the range is not in it. `moved` is passed to `countsAsOverlap` as
 * supplied, with its current times.
 */
export function findScheduleOverlaps(layout, moved, interval, countsAsOverlap = everyPair) {
    const startMs = instantMs(interval.start);
    const endMs = instantMs(interval.end);
    return layout.entries
        .filter((entry) => entry.id !== moved.id &&
        intervalsOverlap(startMs, endMs, entry.startMs, entry.endMs) &&
        countsAsOverlap(moved, entry.event))
        .map((entry) => entry.event);
}
// ---- Requests ----------------------------------------------------------------------
/**
 * The request for a new start and, when `durationMs` is given, a new length:
 * both intervals in the display zone, `proposed.end` the new start plus the
 * elapsed duration in milliseconds (spec "Requests"). Without `durationMs`
 * the authoritative duration is kept, as for every move.
 */
export function buildSchedulerRequest(event, proposedStart, timeZone, durationMs) {
    const duration = durationMs ?? instantMs(event.end) - instantMs(event.start);
    const start = inZone(proposedStart, timeZone);
    return {
        eventId: event.id,
        original: {
            start: inZone(event.start, timeZone),
            end: inZone(event.end, timeZone),
        },
        proposed: { start, end: start.add({ milliseconds: duration }) },
    };
}
