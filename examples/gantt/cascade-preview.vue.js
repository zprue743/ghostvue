import '@ghostvue/themes/recipes/gantt.css';
import { isWeekend } from '@internationalized/date';
import { computed, shallowRef, useTemplateRef } from 'vue';
import { pushGanttSuccessors, rollUpGanttParents, } from '@ghostvue/core/gantt';
import { GhostButton } from '@ghostvue/themes';
import { CalendarDate, GhostGantt, } from '@ghostvue/vue';
/*
 * The chart asks to change one task. This page works out what else would move,
 * shows it over the accepted dates, and saves all of it or none of it.
 */
const june = (day) => new CalendarDate(2027, 6, day);
const span = (start, finish) => ({
    kind: 'span',
    start: june(start),
    finish: june(finish),
});
const range = { start: june(1), finish: june(22) };
const isNonWorkingDay = (date) => isWeekend(date, 'en-US');
const accepted = shallowRef([
    { id: 'release', title: 'Release', schedule: span(1, 11) },
    {
        id: 'design',
        parentId: 'release',
        title: 'Design',
        schedule: span(1, 3),
        editable: true,
    },
    {
        id: 'build',
        parentId: 'release',
        title: 'Build',
        schedule: span(4, 9),
        editable: true,
    },
    {
        id: 'docs',
        parentId: 'release',
        title: 'Docs',
        schedule: span(4, 7),
        editable: true,
    },
    {
        id: 'review',
        parentId: 'release',
        title: 'Review',
        schedule: span(10, 10),
        editable: true,
    },
    {
        id: 'launch',
        parentId: 'release',
        title: 'Launch',
        schedule: { kind: 'milestone', date: june(11) },
        editable: true,
    },
]);
const link = (predecessorId, successorId) => ({
    id: `${predecessorId}-${successorId}`,
    type: 'finish-to-start',
    predecessorId,
    successorId,
});
const dependencies = [
    link('design', 'build'),
    link('design', 'docs'),
    link('build', 'review'),
    link('review', 'launch'),
    link('docs', 'launch'),
];
/** The plan that waits for an answer, or none. */
const proposed = shallowRef();
const status = shallowRef('Give Design a later finish to see what else moves.');
const chart = useTemplateRef('chart');
// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
function withChanges(tasks, changes) {
    const byId = new Map(changes.map((change) => [change.taskId, change]));
    return tasks.map((task) => {
        const change = byId.get(task.id);
        return change ? { ...task, schedule: change.schedule } : task;
    });
}
/* A task whose dates would change gets its accepted ones as the baseline. */
const shown = computed(() => {
    const before = new Map(accepted.value.map((task) => [task.id, task]));
    return (proposed.value ?? accepted.value).map((task) => {
        const { schedule } = before.get(task.id) ?? task;
        return schedule === task.schedule || schedule.kind === 'unscheduled'
            ? task
            : { ...task, baseline: schedule };
    });
});
/** Shows a message and sends it through the chart's status element. */
function report(message) {
    status.value = message;
    chart.value?.announce(message);
}
/* A second edit before the answer adds to the same proposal. */
function onEditRequest({ taskId, proposed: schedule }) {
    const edited = withChanges(proposed.value ?? accepted.value, [
        { taskId, schedule },
    ]);
    const { changes } = pushGanttSuccessors(edited, dependencies, {
        isNonWorkingDay,
        from: [taskId],
    });
    const pushed = withChanges(edited, changes);
    proposed.value = withChanges(pushed, rollUpGanttParents(pushed));
    const count = changes.length;
    report(count === 0
        ? 'No other task moves. Accept or cancel the change.'
        : `${String(count)} more ${count === 1 ? 'task moves' : 'tasks move'} later. Accept or cancel the change.`);
}
function accept() {
    if (!proposed.value)
        return;
    // One save for the whole proposal, so that nobody sees half of it.
    accepted.value = proposed.value;
    proposed.value = undefined;
    report('The new plan is saved.');
}
function cancel() {
    if (!proposed.value)
        return;
    proposed.value = undefined;
    report('The plan is as it was.');
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(proposed, {});
    __VLS_withDotValue(portalHost, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "cascade" },
    });
    /** @type {__VLS_StyleScopedClasses['cascade']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "cascade__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['cascade__toolbar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", 'aria-disabled': (proposed.value ? undefined : 'true'),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        size: "sm",
        'aria-disabled': (proposed.value ? undefined : 'true'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (accept),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [proposed,];
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm", 'aria-disabled': (proposed.value ? undefined : 'true'),
    }));
    const __VLS_10 = __VLS_9({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: "sm",
        'aria-disabled': (proposed.value ? undefined : 'true'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_13.click} */
        onClick: (cancel),
    };
    void __VLS_14;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [proposed,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "cascade__status" },
    });
    /** @type {__VLS_StyleScopedClasses['cascade__status']} */ ;
    (__VLS_unwrap(status, {}));
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostGantt} */
    GhostGantt;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, ref: "chart", 'aria-label': "Release plan with a preview", tasks: (__VLS_unwrap(shown, {})), dependencies: (__VLS_unwrap(dependencies, {})), range: (__VLS_unwrap(range, {})), isNonWorkingDay: (__VLS_unwrap(isNonWorkingDay, {})), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_18 = __VLS_17({
        ...{ 'onEditRequest': {} },
        ref: "chart",
        'aria-label': "Release plan with a preview",
        tasks: (__VLS_unwrap(shown, {})),
        dependencies: (__VLS_unwrap(dependencies, {})),
        range: (__VLS_unwrap(range, {})),
        isNonWorkingDay: (__VLS_unwrap(isNonWorkingDay, {})),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    let __VLS_21;
    const __VLS_22 = {
        /** @type {typeof __VLS_21.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_22;
    var __VLS_19;
    var __VLS_20;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
    });
    // @ts-ignore
    [status, shown, dependencies, range, isNonWorkingDay, portalHost,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
