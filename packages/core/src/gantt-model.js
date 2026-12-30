// ---- Dates ------------------------------------------------------------------
/** True when two schedules have the same kind and the same dates. */
export function isSameGanttSchedule(a, b) {
    if (a.kind !== b.kind)
        return false;
    if (a.kind === 'span' && b.kind === 'span') {
        return a.start.compare(b.start) === 0 && a.finish.compare(b.finish) === 0;
    }
    if (a.kind === 'milestone' && b.kind === 'milestone') {
        return a.date.compare(b.date) === 0;
    }
    return true;
}
/**
 * The schedule the chart renders. A span whose `finish` is before its `start`
 * is invalid app data and is rendered as unscheduled (with a development
 * warning from the component).
 */
export function effectiveGanttSchedule(task) {
    const schedule = task.schedule;
    if (schedule.kind === 'span' && schedule.finish.compare(schedule.start) < 0) {
        return { kind: 'unscheduled' };
    }
    return schedule;
}
/** True when `range.finish` is not before `range.start`. */
export function isValidGanttRange(range) {
    return range.finish.compare(range.start) >= 0;
}
// ---- Intent derivation --------------------------------------------------------
/**
 * Intent of a completed edit (spec "Intent derivation"), or `undefined` when
 * the proposal equals the authoritative schedule and nothing is emitted.
 *
 * A proposal of a different kind than a scheduled authoritative value cannot
 * come from the editor (its field set follows the authoritative kind), so it
 * is reported as `change-dates` rather than dropped.
 */
export function deriveGanttEditIntent(authoritative, proposed) {
    if (authoritative.kind === 'unscheduled')
        return 'schedule';
    if (isSameGanttSchedule(authoritative, proposed))
        return undefined;
    if (authoritative.kind === 'milestone' || proposed.kind === 'milestone') {
        return authoritative.kind === proposed.kind ? 'move' : 'change-dates';
    }
    const startShift = proposed.start.compare(authoritative.start);
    const finishShift = proposed.finish.compare(authoritative.finish);
    if (startShift !== 0 && finishShift === 0)
        return 'change-start';
    if (startShift === 0 && finishShift !== 0)
        return 'change-finish';
    return startShift === finishShift ? 'move' : 'change-dates';
}
/**
 * Builds the depth-first hierarchy in O(n): root tasks in array order, each
 * followed by its children in array order. A missing or cyclic `parentId`
 * renders the row at the root. Every task in a cycle becomes a root, so the
 * remaining tasks attached to it keep their place under it.
 */
export function buildGanttHierarchy(tasks) {
    const byId = new Map();
    const duplicateIds = [];
    for (const task of tasks) {
        if (byId.has(task.id))
            duplicateIds.push(task.id);
        else
            byId.set(task.id, task);
    }
    const unique = [...byId.values()];
    const missingParents = [];
    const declaredParent = new Map();
    for (const task of unique) {
        const parentId = task.parentId ?? null;
        if (parentId !== null && !byId.has(parentId)) {
            missingParents.push({ id: task.id, parentId });
            declaredParent.set(task.id, null);
        }
        else {
            declaredParent.set(task.id, parentId);
        }
    }
    // Each task has at most one parent pointer, so cycles are found by walking
    // each chain once and marking the nodes that close a loop (O(n) overall).
    const cyclic = new Set();
    const state = new Map();
    for (const task of unique) {
        const path = [];
        let current = task.id;
        while (current !== null && !state.has(current)) {
            state.set(current, 'visiting');
            path.push(current);
            current = declaredParent.get(current) ?? null;
        }
        if (current !== null && state.get(current) === 'visiting') {
            const loopStart = path.indexOf(current);
            for (const id of path.slice(loopStart))
                cyclic.add(id);
        }
        for (const id of path)
            state.set(id, 'done');
    }
    const cyclicParents = [];
    for (const task of unique) {
        if (cyclic.has(task.id)) {
            cyclicParents.push({ id: task.id, parentId: task.parentId ?? '' });
        }
    }
    const effectiveParent = (id) => cyclic.has(id) ? null : (declaredParent.get(id) ?? null);
    const children = new Map();
    for (const task of unique) {
        const parent = effectiveParent(task.id);
        const list = children.get(parent);
        if (list)
            list.push(task);
        else
            children.set(parent, [task]);
    }
    const rows = [];
    const entries = new Map();
    const parentIds = [];
    // Iterative depth-first walk, so a deep hierarchy cannot overflow the stack.
    const stack = [
        { tasks: children.get(null) ?? [], index: 0, level: 1 },
    ];
    while (stack.length > 0) {
        const frame = stack[stack.length - 1];
        if (!frame || frame.index >= frame.tasks.length) {
            stack.pop();
            continue;
        }
        const task = frame.tasks[frame.index];
        frame.index += 1;
        if (!task)
            continue;
        const own = children.get(task.id);
        const entry = {
            task,
            id: task.id,
            level: frame.level,
            parentId: effectiveParent(task.id),
            posInSet: frame.index,
            setSize: frame.tasks.length,
            hasChildren: own !== undefined && own.length > 0,
        };
        rows.push(entry);
        entries.set(task.id, entry);
        if (own && own.length > 0) {
            parentIds.push(task.id);
            stack.push({ tasks: own, index: 0, level: frame.level + 1 });
        }
    }
    return {
        byId,
        rows,
        entries,
        parentIds,
        problems: { duplicateIds, missingParents, cyclicParents },
    };
}
/** The edge of the predecessor and of the successor that each type links. */
export const GANTT_DEPENDENCY_EDGES = {
    'finish-to-start': ['finish', 'start'],
    'start-to-start': ['start', 'start'],
    'finish-to-finish': ['finish', 'finish'],
    'start-to-finish': ['start', 'finish'],
};
/**
 * Sorts out dependencies that the chart cannot draw: repeated ids and unknown
 * types. An end that names no task is allowed, and is not reported here.
 */
export function checkGanttDependencies(dependencies) {
    const seen = new Set();
    const unique = [];
    const duplicateIds = [];
    const unknownTypes = [];
    const badLags = [];
    for (const dependency of dependencies) {
        if (seen.has(dependency.id)) {
            duplicateIds.push(dependency.id);
            continue;
        }
        seen.add(dependency.id);
        const { id, type, lagDays = 0 } = dependency;
        if (!Object.hasOwn(GANTT_DEPENDENCY_EDGES, type)) {
            unknownTypes.push({ id, type });
            continue;
        }
        if (!Number.isInteger(lagDays))
            badLags.push({ id, lagDays });
        unique.push(dependency);
    }
    return { dependencies: unique, duplicateIds, unknownTypes, badLags };
}
