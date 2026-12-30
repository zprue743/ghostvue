import '@ghostvue/themes/recipes/gantt.css';
import { computed, shallowRef, useTemplateRef } from 'vue';
import { GhostButton } from '@ghostvue/themes';
import { CalendarDate, GhostGantt, } from '@ghostvue/vue';
/*
 * The chart asks for one change at a time and never keeps a history. This page
 * accepts each change, so it also knows what to undo. A step keeps the dates the
 * person changed; the parent's span is derived again and is never stored.
 */
const range = {
    start: new CalendarDate(2027, 6, 1),
    finish: new CalendarDate(2027, 6, 30),
};
const day = (value) => new CalendarDate(2027, 6, value);
const tasks = shallowRef([
    {
        id: 'release',
        title: 'Release',
        schedule: { kind: 'span', start: day(1), finish: day(9) },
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
        schedule: { kind: 'span', start: day(4), finish: day(8) },
        editable: true,
    },
    {
        id: 'launch',
        parentId: 'release',
        title: 'Launch',
        schedule: { kind: 'milestone', date: day(9) },
        editable: true,
    },
]);
const undoable = shallowRef([]);
const redoable = shallowRef([]);
const status = shallowRef('');
const chart = useTemplateRef('chart');
// The editor teleports here: inside the theme scope, outside the key listener.
const portalHost = useTemplateRef('portalHost');
const nextUndo = computed(() => undoable.value.at(-1));
const nextRedo = computed(() => redoable.value.at(-1));
/** The first and last day of a schedule, or none for an unscheduled task. */
function daysOf(schedule) {
    if (schedule.kind === 'span')
        return [schedule.start, schedule.finish];
    return schedule.kind === 'milestone' ? [schedule.date] : [];
}
function isSameSchedule(a, b) {
    return a.kind === b.kind && daysOf(a).join() === daysOf(b).join();
}
/*
 * The list with one task's new dates, and this page's own rule applied: Release
 * spans its children. The chart never derives a parent.
 */
function withSchedule(taskId, schedule) {
    const next = tasks.value.map((task) => task.id === taskId ? { ...task, schedule } : task);
    const days = next
        .filter((task) => task.parentId === 'release')
        .flatMap((task) => daysOf(task.schedule))
        .sort((a, b) => a.compare(b));
    const start = days[0];
    const finish = days.at(-1);
    if (!start || !finish)
        return next;
    return next.map((task) => task.id === 'release'
        ? { ...task, schedule: { kind: 'span', start, finish } }
        : task);
}
function onEditRequest(request) {
    const task = tasks.value.find((candidate) => candidate.id === request.taskId);
    if (!task)
        return;
    const step = {
        taskId: task.id,
        title: task.title,
        before: task.schedule,
        after: request.proposed,
    };
    undoable.value = [...undoable.value, step];
    // A new change starts a new future.
    redoable.value = [];
    status.value = '';
    tasks.value = withSchedule(task.id, request.proposed);
}
/*
 * Puts one side of a step back, or refuses when the task no longer has the dates
 * the step left it with: someone else changed it, and undoing would silently
 * discard their work. A refused step is dropped, because it stays out of date.
 */
function restore(step, side) {
    const expected = side === 'before' ? step.after : step.before;
    const task = tasks.value.find((candidate) => candidate.id === step.taskId);
    if (!task || !isSameSchedule(task.schedule, expected))
        return false;
    tasks.value = withSchedule(step.taskId, step[side]);
    return true;
}
/** Shows a result and sends it through the chart's status element. */
function report(message) {
    status.value = message;
    chart.value?.announce(message);
}
function undo() {
    const step = nextUndo.value;
    if (!step)
        return;
    undoable.value = undoable.value.slice(0, -1);
    if (restore(step, 'before')) {
        redoable.value = [...redoable.value, step];
        report(`Undid the change to ${step.title}.`);
    }
    else {
        report(`${step.title} has changed since, so it can't be undone.`);
    }
}
function redo() {
    const step = nextRedo.value;
    if (!step)
        return;
    redoable.value = redoable.value.slice(0, -1);
    if (restore(step, 'after')) {
        undoable.value = [...undoable.value, step];
        report(`Redid the change to ${step.title}.`);
    }
    else {
        report(`${step.title} has changed since, so it can't be redone.`);
    }
}
/* The Edit dates dialog is teleported to `portalHost`, so typing in it never reaches this listener. */
function onKeydown(event) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey)
        return;
    const key = event.key.toLowerCase();
    if (key === 'z') {
        if (event.shiftKey)
            redo();
        else
            undo();
    }
    else if (key === 'y' && !event.shiftKey) {
        redo();
    }
    else {
        return;
    }
    event.preventDefault();
}
/* A change from someone else is not this person's to undo, so it adds no step. */
function teammateMovesBuild() {
    tasks.value = withSchedule('build', {
        kind: 'span',
        start: day(10),
        finish: day(14),
    });
    report('A teammate moved Build to June 10 to June 14.');
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(nextUndo, {});
    __VLS_withDotValue(nextRedo, {});
    __VLS_withDotValue(portalHost, {});
    __VLS_withDotValue(status, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ onKeydown: (onKeydown) },
        ...{ class: "undo" },
    });
    /** @type {__VLS_StyleScopedClasses['undo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "undo__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['undo__toolbar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm", 'aria-keyshortcuts': "Control+Z Meta+Z", 'aria-disabled': (nextUndo.value ? undefined : 'true'),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: "sm",
        'aria-keyshortcuts': "Control+Z Meta+Z",
        'aria-disabled': (nextUndo.value ? undefined : 'true'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (undo),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    (nextUndo.value ? ` ${nextUndo.value.title}` : '');
    // @ts-ignore
    [nextUndo, nextUndo, nextUndo,];
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm", 'aria-keyshortcuts': "Control+Shift+Z Meta+Shift+Z Control+Y", 'aria-disabled': (nextRedo.value ? undefined : 'true'),
    }));
    const __VLS_10 = __VLS_9({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: "sm",
        'aria-keyshortcuts': "Control+Shift+Z Meta+Shift+Z Control+Y",
        'aria-disabled': (nextRedo.value ? undefined : 'true'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_13.click} */
        onClick: (redo),
    };
    void __VLS_14;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    (nextRedo.value ? ` ${nextRedo.value.title}` : '');
    // @ts-ignore
    [nextRedo, nextRedo, nextRedo,];
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "undo__teammate" }, variant: "ghost", tone: "neutral", size: "sm",
    }));
    const __VLS_18 = __VLS_17({
        ...{ 'onClick': {} },
        ...{ class: "undo__teammate" },
        variant: "ghost",
        tone: "neutral",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    let __VLS_21;
    const __VLS_22 = {
        /** @type {typeof __VLS_21.click} */
        onClick: (teammateMovesBuild),
    };
    void __VLS_22;
    /** @type {__VLS_StyleScopedClasses['undo__teammate']} */ ;
    var __VLS_19;
    var __VLS_20;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
    // @ts-ignore
    [];
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostGantt} */
    GhostGantt;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, ref: "chart", 'aria-label': "Release plan with undo", tasks: (__VLS_unwrap(tasks, {})), range: (__VLS_unwrap(range, {})), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_26 = __VLS_25({
        ...{ 'onEditRequest': {} },
        ref: "chart",
        'aria-label': "Release plan with undo",
        tasks: (__VLS_unwrap(tasks, {})),
        range: (__VLS_unwrap(range, {})),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    let __VLS_29;
    const __VLS_30 = {
        /** @type {typeof __VLS_29.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_30;
    var __VLS_27;
    var __VLS_28;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "undo__status" },
    });
    /** @type {__VLS_StyleScopedClasses['undo__status']} */ ;
    (status.value || 'Move a task, then undo it.');
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
    });
    // @ts-ignore
    [tasks, range, portalHost, status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
