import { shallowRef, useTemplateRef } from 'vue';
import { CalendarDate, GhostGantt, } from '@ghostvue/vue';
const range = {
    start: new CalendarDate(2027, 6, 1),
    finish: new CalendarDate(2027, 6, 30),
};
const day = (value) => new CalendarDate(2027, 6, value);
const freeze = day(25);
// The application owns the schedule. The chart only proposes edits, so tasks
// are replaced immutably and never written by the chart.
const tasks = shallowRef([
    {
        id: 'release',
        title: 'Release',
        schedule: { kind: 'span', start: day(1), finish: day(10) },
    },
    {
        id: 'design',
        parentId: 'release',
        title: 'Design',
        schedule: { kind: 'span', start: day(1), finish: day(3) },
        editable: true,
    },
    {
        id: 'build',
        parentId: 'release',
        title: 'Build',
        schedule: { kind: 'span', start: day(4), finish: day(6) },
        editable: true,
    },
    {
        id: 'review',
        parentId: 'release',
        title: 'Review',
        schedule: { kind: 'span', start: day(7), finish: day(7) },
        editable: true,
    },
    {
        id: 'launch',
        parentId: 'release',
        title: 'Launch',
        schedule: { kind: 'milestone', date: day(9) },
        editable: true,
    },
    {
        id: 'docs',
        title: 'Docs',
        schedule: { kind: 'unscheduled' },
        editable: true,
    },
]);
const dependencies = [
    {
        id: 'design-build',
        type: 'finish-to-start',
        predecessorId: 'design',
        successorId: 'build',
    },
    {
        id: 'build-review',
        type: 'finish-to-start',
        predecessorId: 'build',
        successorId: 'review',
    },
    {
        id: 'review-launch',
        type: 'finish-to-start',
        predecessorId: 'review',
        successorId: 'launch',
    },
];
const taskErrors = shallowRef([]);
const selected = shallowRef([]);
const chart = useTemplateRef('chart');
const lastDay = (dates) => dates.kind === 'span' ? dates.finish : dates.date;
const firstDay = (dates) => dates.kind === 'span' ? dates.start : dates.date;
/* Moves a successor so it starts the day after `after`, keeping its duration. */
function startAfter(dates, after) {
    const shift = after.add({ days: 1 }).compare(firstDay(dates));
    return dates.kind === 'span'
        ? {
            kind: 'span',
            start: dates.start.add({ days: shift }),
            finish: dates.finish.add({ days: shift }),
        }
        : { kind: 'milestone', date: dates.date.add({ days: shift }) };
}
// Every request gets an observable answer: revised tasks (acceptance) or a
// new taskErrors entry object (rejection), even when the text repeats.
function onEditRequest(request) {
    const others = taskErrors.value.filter((entry) => entry.taskId !== request.taskId);
    const task = tasks.value.find((candidate) => candidate.id === request.taskId);
    if (!task)
        return;
    if (lastDay(request.proposed).compare(freeze) >= 0) {
        taskErrors.value = [
            ...others,
            {
                taskId: task.id,
                message: `${task.title} not moved: the release freeze starts June 25.`,
            },
        ];
        return;
    }
    // Accept, then apply this application's own policy: successors that would
    // start before their predecessor finishes move later, keeping duration.
    const schedules = new Map(tasks.value.map((candidate) => [candidate.id, candidate.schedule]));
    schedules.set(task.id, request.proposed);
    const moved = [];
    const queue = [task.id];
    while (queue.length > 0) {
        const id = queue.shift() ?? '';
        const finished = schedules.get(id);
        if (!finished || finished.kind === 'unscheduled')
            continue;
        for (const dependency of dependencies) {
            if (dependency.predecessorId !== id)
                continue;
            const next = schedules.get(dependency.successorId);
            if (!next || next.kind === 'unscheduled')
                continue;
            if (firstDay(next).compare(lastDay(finished)) > 0)
                continue;
            schedules.set(dependency.successorId, startAfter(next, lastDay(finished)));
            if (!moved.includes(dependency.successorId))
                moved.push(dependency.successorId);
            queue.push(dependency.successorId);
        }
    }
    // Revised dates and the cleared error arrive in one update.
    taskErrors.value = others;
    tasks.value = tasks.value.map((candidate) => {
        const schedule = schedules.get(candidate.id);
        return schedule && schedule !== candidate.schedule
            ? { ...candidate, schedule }
            : candidate;
    });
    if (moved.length > 0) {
        const titles = moved.map((id) => tasks.value.find((candidate) => candidate.id === id)?.title ?? id);
        const list = new Intl.ListFormat('en-US').format(titles);
        // The chart announces the accepted task; downstream changes are the
        // application's to describe.
        chart.value?.announce(`${list} moved to keep their dependencies.`);
    }
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostGantt | typeof GhostGantt} */
    GhostGantt;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, ref: "chart", selected: (__VLS_unwrap(selected, {})), ...{ class: "gantt-demo" }, 'aria-label': "Editable release plan", tasks: (__VLS_unwrap(tasks, {})), dependencies: (__VLS_unwrap(dependencies, {})), range: (__VLS_unwrap(range, {})), taskErrors: (__VLS_unwrap(taskErrors, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onEditRequest': {} },
        ref: "chart",
        selected: (__VLS_unwrap(selected, {})),
        ...{ class: "gantt-demo" },
        'aria-label': "Editable release plan",
        tasks: (__VLS_unwrap(tasks, {})),
        dependencies: (__VLS_unwrap(dependencies, {})),
        range: (__VLS_unwrap(range, {})),
        taskErrors: (__VLS_unwrap(taskErrors, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['gantt-demo']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { empty: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [selected, tasks, dependencies, range, taskErrors,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
