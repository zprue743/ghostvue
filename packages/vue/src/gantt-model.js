import { effectiveGanttSchedule, GANTT_DEPENDENCY_EDGES, isValidGanttRange, } from '@ghostvue/core/gantt';
import { startOfWeek } from '@internationalized/date';
/*
 * Framework-neutral GhostGantt model (docs/components/gantt-spec.md): layout,
 * gestures, expansion and text. The rules for tasks, edits and dependencies are
 * in `@ghostvue/core/gantt`. Nothing here touches Vue, the DOM, or the clock,
 * so the rules can be tested alone and run identically on the server.
 *
 * Date rules: values are `CalendarDate`s compared with `compare()`. They are
 * never converted to `Date` for layout, so a span never shifts across time
 * zones or DST transitions. Formatting goes through `toDate('UTC')` with
 * `timeZone: 'UTC'` for the same reason.
 */
// ---- Dates ------------------------------------------------------------------
/** Inclusive day count of a span: June 1–3 is 3. */
export function spanDays(start, finish) {
    return finish.compare(start) + 1;
}
/** Day columns covered by `range`. */
export function rangeDays(range) {
    return isValidGanttRange(range) ? spanDays(range.start, range.finish) : 0;
}
/** The day width is large enough to drop a bar on a chosen date. */
export const canDragAtScale = (scale) => scale === 'day' || scale === 'week';
/*
 * Consecutive units over the range. `next` gives the start of the unit after
 * the one that holds a date; the first and last units are cut to the range.
 */
function timelineUnits(range, next, labelOf) {
    const units = [];
    const end = range.finish.add({ days: 1 });
    let date = range.start;
    while (date.compare(end) < 0) {
        const following = earlier(next(date), end);
        units.push({
            date,
            offset: date.compare(range.start),
            days: following.compare(date),
            label: labelOf(date),
        });
        date = following;
    }
    return units;
}
/**
 * The two label rows of the timeline header (spec "Time scale"). Weeks start
 * on the first day of the week in `locale`, as in GhostCalendar.
 */
export function timelineLabels(range, scale, locale, quarterLabel) {
    const formatted = (options) => {
        const formatter = new Intl.DateTimeFormat(locale, {
            ...options,
            timeZone: 'UTC',
        });
        return (date) => formatter.format(date.toDate('UTC'));
    };
    const nextMonths = (count) => (date) => date.set({ day: 1 }).add({ months: count - ((date.month - 1) % count) });
    const dayOfMonth = (date) => String(date.day);
    const wide = !canDragAtScale(scale);
    return {
        upper: wide
            ? timelineUnits(range, nextMonths(12), formatted({ year: 'numeric' }))
            : timelineUnits(range, nextMonths(1), formatted({ month: 'long', year: 'numeric' })),
        lower: scale === 'day'
            ? timelineUnits(range, (date) => date.add({ days: 1 }), dayOfMonth)
            : scale === 'week'
                ? timelineUnits(range, (date) => startOfWeek(date, locale).add({ days: 7 }), dayOfMonth)
                : scale === 'month'
                    ? timelineUnits(range, nextMonths(1), formatted({ month: 'short' }))
                    : timelineUnits(range, nextMonths(3), (date) => quarterLabel(Math.ceil(date.month / 3))),
    };
}
/**
 * Clips a schedule to the range. `undefined` means no timeline element: the
 * task is unscheduled, wholly outside the range, or the range is invalid.
 */
export function layoutBar(schedule, range) {
    if (!isValidGanttRange(range))
        return undefined;
    if (schedule.kind === 'milestone') {
        if (schedule.date.compare(range.start) < 0 ||
            schedule.date.compare(range.finish) > 0) {
            return undefined;
        }
        return { kind: 'milestone', offset: schedule.date.compare(range.start) };
    }
    if (schedule.kind !== 'span')
        return undefined;
    const clippedStart = schedule.start.compare(range.start) < 0;
    const clippedFinish = schedule.finish.compare(range.finish) > 0;
    const first = clippedStart ? range.start : schedule.start;
    const last = clippedFinish ? range.finish : schedule.finish;
    if (last.compare(first) < 0)
        return undefined;
    return {
        kind: 'span',
        offset: first.compare(range.start),
        days: spanDays(first, last),
        clippedStart,
        clippedFinish,
    };
}
/**
 * Asks once for each distinct date. The dates of a drag need no more questions:
 * a preview stays within the task's own dates and the range. A date whose
 * question throws counts as worked.
 */
export function findNonWorkingDays(range, tasks, isNonWorkingDay, onError) {
    const origin = range.start;
    const asked = new Set();
    const days = new Set();
    const ask = (start, finish) => {
        const last = finish.compare(origin);
        for (let day = start.compare(origin); day <= last; day += 1) {
            if (asked.has(day))
                continue;
            asked.add(day);
            try {
                if (isNonWorkingDay(origin.add({ days: day })))
                    days.add(day);
            }
            catch (error) {
                onError(error);
            }
        }
    };
    ask(range.start, range.finish);
    for (const task of tasks) {
        const { schedule } = task;
        if (schedule.kind === 'span')
            ask(schedule.start, schedule.finish);
    }
    return { origin, days };
}
/** Runs of non-working days in the range, as day columns. */
export function nonWorkingRuns(range, { days }) {
    const runs = [];
    for (let day = 0; day < rangeDays(range); day += 1) {
        if (!days.has(day))
            continue;
        const run = runs.at(-1);
        if (run && run.offset + run.days === day)
            run.days += 1;
        else
            runs.push({ offset: day, days: 1 });
    }
    return runs;
}
/** Working days of a span, `undefined` for a milestone or no dates. */
export function countWorkingDays(schedule, { origin, days }) {
    if (schedule.kind !== 'span')
        return undefined;
    const last = schedule.finish.compare(origin);
    let count = 0;
    for (let day = schedule.start.compare(origin); day <= last; day += 1) {
        if (!days.has(day))
            count += 1;
    }
    return count;
}
// ---- Progress and baseline -------------------------------------------------------------
/** `task.progress` held between 0 and 100, `undefined` when it is not a finite number. */
export function readProgress({ progress }) {
    return typeof progress === 'number' && Number.isFinite(progress)
        ? Math.min(100, Math.max(0, progress))
        : undefined;
}
/**
 * The share of a visible bar that its progress fills, from 0 to 1. Progress is
 * a share of the whole task, so days cut off by the range are filled first.
 */
export function progressFill(schedule, bar, range, progress) {
    const done = (spanDays(schedule.start, schedule.finish) * progress) / 100;
    const hidden = Math.max(0, range.start.compare(schedule.start));
    return Math.min(1, Math.max(0, (done - hidden) / bar.days));
}
/**
 * `task.baseline`, `undefined` for a span that ends before it starts. A record
 * may have had a field of this name before the chart read it, so any other
 * value is left out too.
 */
export function readBaseline({ baseline, }) {
    switch (baseline?.kind) {
        case 'milestone':
            return baseline;
        case 'span':
            return baseline.finish.compare(baseline.start) < 0 ? undefined : baseline;
        default:
            return undefined;
    }
}
// ---- Gestures ----------------------------------------------------------------------
const earlier = (a, b) => a.compare(b) <= 0 ? a : b;
const later = (a, b) => (a.compare(b) >= 0 ? a : b);
const clampDate = (date, min, max) => earlier(later(date, min), max);
/**
 * Day offsets a move gesture may reach (spec "Range clamping"): with
 * authoritative dates `s`–`f`, `[min(0, range.start − s), max(0, range.finish
 * − f)]`. A task inside the range moves until either date reaches a boundary;
 * a clipped task can move back towards the range but never further out.
 * `undefined` when both bounds are `0`: the body has no move target.
 */
export function moveOffsetBounds(schedule, range) {
    if (!isValidGanttRange(range) || schedule.kind === 'unscheduled')
        return undefined;
    const first = schedule.kind === 'span' ? schedule.start : schedule.date;
    const last = schedule.kind === 'span' ? schedule.finish : schedule.date;
    const min = Math.min(0, range.start.compare(first));
    const max = Math.max(0, range.finish.compare(last));
    return min === 0 && max === 0 ? undefined : { min, max };
}
const NO_TARGETS = {
    move: false,
    start: false,
    finish: false,
};
const withinRange = (date, range) => date.compare(range.start) >= 0 && date.compare(range.finish) <= 0;
/** Gesture targets of an editable task; callers pass non-editable tasks no targets. */
export function gestureTargets(schedule, range) {
    if (!isValidGanttRange(range) || schedule.kind === 'unscheduled')
        return NO_TARGETS;
    const move = moveOffsetBounds(schedule, range) !== undefined;
    if (schedule.kind === 'milestone')
        return { move, start: false, finish: false };
    return {
        move,
        start: withinRange(schedule.start, range),
        finish: withinRange(schedule.finish, range),
    };
}
/**
 * Whole-day offset for a horizontal pointer movement (spec "Day snapping").
 * `deltaPixels` is the physical movement plus the chart's horizontal scroll
 * since activation; it is negated in RTL before rounding, so a half day
 * rounds the same way in both directions. Returns `0` (never `-0`) for an
 * unmeasurable day width.
 *
 * With `pressed`, the place of the press in day columns from `range.start`, the
 * offset is to the day under the pointer, however far into its own day the
 * press was.
 */
export function snapDayOffset(deltaPixels, dayWidth, dir, pressed) {
    if (!(dayWidth > 0) || !Number.isFinite(deltaPixels))
        return 0;
    const logical = dir === 'rtl' ? -deltaPixels : deltaPixels;
    if (pressed !== undefined) {
        return Math.floor(pressed + logical / dayWidth) - Math.floor(pressed);
    }
    const days = Math.round(logical / dayWidth);
    return days === 0 ? 0 : days;
}
/**
 * First dates drawn for a task that has none: from the day of the press to the
 * day `offset` days from it, in either direction, inside `range`.
 */
export function drawnDates(from, offset, range) {
    const to = clampDate(from.add({ days: offset }), range.start, range.finish);
    return { kind: 'span', start: earlier(from, to), finish: later(from, to) };
}
/**
 * Preview dates of a gesture `offset` days from the authoritative schedule
 * (spec "Day snapping" and "Range clamping"). A move keeps the duration and
 * clamps the offset; a resize moves one edge, clamped to the range and to
 * the other edge (minimum one day). `undefined` when the schedule has no such
 * target.
 */
export function gesturePreview(schedule, kind, offset, range) {
    if (schedule.kind === 'unscheduled' || !isValidGanttRange(range))
        return undefined;
    if (kind === 'move') {
        const bounds = moveOffsetBounds(schedule, range);
        if (!bounds)
            return undefined;
        const days = Math.min(bounds.max, Math.max(bounds.min, offset));
        return schedule.kind === 'milestone'
            ? { kind: 'milestone', date: schedule.date.add({ days }) }
            : {
                kind: 'span',
                start: schedule.start.add({ days }),
                finish: schedule.finish.add({ days }),
            };
    }
    if (schedule.kind !== 'span')
        return undefined;
    const targets = gestureTargets(schedule, range);
    if (kind === 'change-start') {
        if (!targets.start)
            return undefined;
        const start = clampDate(schedule.start.add({ days: offset }), range.start, earlier(schedule.finish, range.finish));
        return { kind: 'span', start, finish: schedule.finish };
    }
    if (!targets.finish)
        return undefined;
    const finish = clampDate(schedule.finish.add({ days: offset }), later(schedule.start, range.start), range.finish);
    return { kind: 'span', start: schedule.start, finish };
}
// ---- Hierarchy ------------------------------------------------------------------
/**
 * Rows not hidden by a collapsed ancestor, in display order. `expanded` may
 * hold IDs that are not parents or not in `tasks`; they are ignored here.
 */
export function visibleGanttRows(hierarchy, expanded) {
    const visible = [];
    const shown = new Set();
    for (const entry of hierarchy.rows) {
        const parent = entry.parentId;
        if (parent === null || (shown.has(parent) && expanded.has(parent))) {
            visible.push(entry);
            shown.add(entry.id);
        }
    }
    return visible;
}
/**
 * The visible, collapsed ancestor row that hides `id`: the outermost
 * collapsed ancestor, since every ancestor above it is expanded. `undefined`
 * when the task is visible or not in the hierarchy.
 */
export function hiddenInAncestor(hierarchy, expanded, id) {
    let outermost;
    let current = hierarchy.entries.get(id);
    while (current && current.parentId !== null) {
        const parent = hierarchy.entries.get(current.parentId);
        if (!parent)
            break;
        if (!expanded.has(parent.id))
            outermost = parent;
        current = parent;
    }
    return outermost;
}
/**
 * Dependencies cell lines per task, in `dependencies` array order, built in
 * O(n + m). A link with both endpoints missing produces nothing.
 */
export function buildDependencyLines(hierarchy, dependencies, expanded) {
    const lines = new Map();
    const push = (id, line) => {
        const list = lines.get(id);
        if (list)
            list.push(line);
        else
            lines.set(id, [line]);
    };
    const contextFor = (dependency, otherId) => ({
        dependency,
        other: hierarchy.byId.get(otherId),
        otherId,
        otherHiddenIn: hiddenInAncestor(hierarchy, expanded, otherId)?.task,
    });
    for (const dependency of dependencies) {
        const { predecessorId, successorId } = dependency;
        if (hierarchy.byId.has(successorId)) {
            push(successorId, {
                dependency,
                direction: 'after',
                context: contextFor(dependency, predecessorId),
                dangling: !hierarchy.byId.has(predecessorId),
            });
        }
        if (hierarchy.byId.has(predecessorId)) {
            push(predecessorId, {
                dependency,
                direction: 'before',
                context: contextFor(dependency, successorId),
                dangling: !hierarchy.byId.has(successorId),
            });
        }
    }
    return lines;
}
/** Where an edge is drawn. A milestone has one date, so one place, for both. */
export function edgeDay(schedule, edge, range) {
    if (schedule.kind === 'milestone') {
        return schedule.date.compare(range.start) + 0.5;
    }
    return edge === 'start'
        ? schedule.start.compare(range.start)
        : schedule.finish.compare(range.start) + 1;
}
/**
 * The edge that a link dropped at `day` joins: the nearer one of the unclipped
 * dates, and always the start of a milestone.
 */
export function nearestEdge(schedule, day, range) {
    const distance = (edge) => Math.abs(day - edgeDay(schedule, edge, range));
    return distance('start') <= distance('finish') ? 'start' : 'finish';
}
/**
 * Connectors for links whose endpoints are both visible and scheduled, from
 * the predecessor's edge to the successor's edge that the type names. Positions
 * use the unclipped dates, so a connector to a clipped bar points past the range
 * edge rather than to the clip. Overlapping or backwards links are laid out
 * as supplied.
 */
export function layoutConnectors(visibleRows, dependencies, range, 
/** The schedule drawn for a task; a gesture preview substitutes its dates. */
scheduleOf = effectiveGanttSchedule) {
    if (!isValidGanttRange(range))
        return [];
    const rowIndex = new Map();
    visibleRows.forEach((entry, index) => rowIndex.set(entry.id, index));
    const result = [];
    for (const dependency of dependencies) {
        const fromRow = rowIndex.get(dependency.predecessorId);
        const toRow = rowIndex.get(dependency.successorId);
        if (fromRow === undefined || toRow === undefined)
            continue;
        const from = visibleRows[fromRow];
        const to = visibleRows[toRow];
        if (!from || !to)
            continue;
        const fromSchedule = scheduleOf(from.task);
        const toSchedule = scheduleOf(to.task);
        if (fromSchedule.kind === 'unscheduled' ||
            toSchedule.kind === 'unscheduled')
            continue;
        const [fromEdge, toEdge] = GANTT_DEPENDENCY_EDGES[dependency.type];
        const fromDay = edgeDay(fromSchedule, fromEdge, range);
        const toDay = edgeDay(toSchedule, toEdge, range);
        result.push({ dependency, fromDay, fromRow, toDay, toRow });
    }
    return result;
}
// ---- Focus recovery --------------------------------------------------------------
/**
 * Where focus goes when the focused row's task is removed (spec "Recovery
 * after removal"): the next visible row after the removed row's previous
 * position, else the previous visible row, else `null` for the empty chart.
 * `previousOrder` is the visible order before the update.
 */
export function recoveryTarget(previousOrder, removedId, nextVisible) {
    const index = previousOrder.indexOf(removedId);
    if (index !== -1) {
        for (let next = index + 1; next < previousOrder.length; next += 1) {
            const id = previousOrder[next];
            if (id !== undefined && nextVisible.has(id))
                return id;
        }
        for (let previous = index - 1; previous >= 0; previous -= 1) {
            const id = previousOrder[previous];
            if (id !== undefined && nextVisible.has(id))
                return id;
        }
    }
    const [first] = nextVisible;
    return first ?? null;
}
// ---- Text ----------------------------------------------------------------------------
/**
 * Month and day in `locale`, formatted in UTC from the date's UTC midnight,
 * so no viewing time zone can shift it.
 */
export function createGanttDateFormatter(locale) {
    const formatter = new Intl.DateTimeFormat(locale, {
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
    });
    return (date) => formatter.format(date.toDate('UTC'));
}
/** "June 1 to June 3", "June 7", "June 9", or "not scheduled". */
function briefDates(schedule, format) {
    if (schedule.kind === 'milestone')
        return format(schedule.date);
    if (schedule.kind === 'unscheduled')
        return 'not scheduled';
    return schedule.start.compare(schedule.finish) === 0
        ? format(schedule.start)
        : `${format(schedule.start)} to ${format(schedule.finish)}`;
}
/** "1 day" or "3 days". */
const countOf = (count, unit) => `${String(count)} ${unit}${count === 1 ? '' : 's'}`;
const gestureWord = (gesture) => gesture === 'move' ? 'Move' : 'Resize';
function endpointName(context) {
    return context.other
        ? context.other.title
        : `a missing task, ${context.otherId},`;
}
/** "finish-to-start", or "finish-to-start, 2 days lag". */
function linkText({ type, lagDays = 0 }) {
    if (lagDays === 0 || !Number.isInteger(lagDays))
        return type;
    return `${type}, ${countOf(Math.abs(lagDays), 'day')} ${lagDays > 0 ? 'lag' : 'lead'}`;
}
/** "finishes" or "starts": the edge that the link names at one end. */
function edgeVerb({ type }, end) {
    const [from, to] = GANTT_DEPENDENCY_EDGES[type];
    return (end === 'from' ? from : to) === 'start' ? 'starts' : 'finishes';
}
function endpointNotes(context) {
    const link = linkText(context.dependency);
    if (!context.other)
        return ` (${link}; not in this schedule)`;
    let notes = ` (${link})`;
    if (effectiveGanttSchedule(context.other).kind === 'unscheduled') {
        notes += ' (not scheduled)';
    }
    if (context.otherHiddenIn) {
        notes += ` (hidden in ${context.otherHiddenIn.title})`;
    }
    return notes;
}
/** "June 1 to June 3, 3 days", or "June 9" for a milestone. */
const datesWithLength = (dates, format) => dates.kind === 'span'
    ? `${briefDates(dates, format)}, ${countOf(spanDays(dates.start, dates.finish), 'day')}`
    : format(dates.date);
function taskDetails(context) {
    const { workingDays, progress, baseline, format } = context;
    const sentences = [];
    if (workingDays !== undefined) {
        sentences.push(`${countOf(workingDays, 'working day')}.`);
    }
    if (progress !== undefined) {
        // Rounded down, so that 99.6 is not read as complete.
        sentences.push(`${String(Math.floor(progress))}% complete.`);
    }
    if (baseline)
        sentences.push(`Baseline ${datesWithLength(baseline, format)}.`);
    return sentences.join(' ');
}
/** English defaults for every {@link GanttMessages} member. */
export const defaultGanttMessages = {
    columnTask: 'Task',
    columnDates: 'Dates',
    columnDependencies: 'Dependencies',
    editDates: (task) => `Edit dates: ${task.title}`,
    editDatesButton: (task) => `Edit dates for ${task.title}`,
    editDatesButtonLabel: 'Edit dates',
    fieldStart: 'Start',
    fieldFinish: 'Finish',
    fieldDate: 'Date',
    save: 'Save',
    cancel: 'Cancel',
    dateRequired: (field) => field === 'start'
        ? 'Enter a start date.'
        : field === 'finish'
            ? 'Enter a finish date.'
            : 'Enter a date.',
    finishBeforeStart: 'Finish must be on or after start.',
    dates: (schedule, format) => {
        if (schedule.kind === 'unscheduled')
            return 'Not scheduled';
        if (schedule.kind === 'milestone') {
            return `Milestone, ${format(schedule.date)}`;
        }
        return datesWithLength(schedule, format);
    },
    taskDetails,
    quarter: (quarter) => `Q${String(quarter)}`,
    dependencyBefore: (context) => `Before ${endpointName(context)} ${edgeVerb(context.dependency, 'to')}${endpointNotes(context)}`,
    dependencyAfter: (context) => `After ${endpointName(context)} ${edgeVerb(context.dependency, 'from')}${endpointNotes(context)}`,
    changedDuringEdit: (task, gesture, format) => `${task.title} changed to ${briefDates(effectiveGanttSchedule(task), format)}. ${gestureWord(gesture)} canceled.`,
    editorRefreshed: (task, format) => `${task.title} changed to ${briefDates(effectiveGanttSchedule(task), format)}. Review the dates and save again.`,
    noLongerShown: (title) => `${title} is no longer shown.`,
    canceled: (_title, gesture) => `${gestureWord(gesture)} canceled.`,
    scheduleUpdated: (task, format) => `${task.title}: ${briefDates(effectiveGanttSchedule(task), format)}.`,
};
/** Defaults merged with consumer overrides; `undefined` members keep the default. */
export function resolveGanttMessages(overrides) {
    if (!overrides)
        return defaultGanttMessages;
    const d = defaultGanttMessages;
    return {
        columnTask: overrides.columnTask ?? d.columnTask,
        columnDates: overrides.columnDates ?? d.columnDates,
        columnDependencies: overrides.columnDependencies ?? d.columnDependencies,
        editDates: overrides.editDates ?? d.editDates,
        editDatesButton: overrides.editDatesButton ?? d.editDatesButton,
        editDatesButtonLabel: overrides.editDatesButtonLabel ?? d.editDatesButtonLabel,
        fieldStart: overrides.fieldStart ?? d.fieldStart,
        fieldFinish: overrides.fieldFinish ?? d.fieldFinish,
        fieldDate: overrides.fieldDate ?? d.fieldDate,
        save: overrides.save ?? d.save,
        cancel: overrides.cancel ?? d.cancel,
        taskDetails: overrides.taskDetails ?? d.taskDetails,
        dateRequired: overrides.dateRequired ?? d.dateRequired,
        finishBeforeStart: overrides.finishBeforeStart ?? d.finishBeforeStart,
        dates: overrides.dates ?? d.dates,
        quarter: overrides.quarter ?? d.quarter,
        dependencyBefore: overrides.dependencyBefore ?? d.dependencyBefore,
        dependencyAfter: overrides.dependencyAfter ?? d.dependencyAfter,
        changedDuringEdit: overrides.changedDuringEdit ?? d.changedDuringEdit,
        editorRefreshed: overrides.editorRefreshed ?? d.editorRefreshed,
        noLongerShown: overrides.noLongerShown ?? d.noLongerShown,
        canceled: overrides.canceled ?? d.canceled,
        scheduleUpdated: overrides.scheduleUpdated ?? d.scheduleUpdated,
    };
}
