import '@ghostvue/themes/recipes/gantt.css';
import { isWeekend } from '@internationalized/date';
import { computed, shallowRef, useTemplateRef } from 'vue';
import { findGanttSlack, pushGanttSuccessors, } from '@ghostvue/core/gantt';
import { CalendarDate, GhostGantt, } from '@ghostvue/vue';
/*
 * The page works out how far each task can slip before the last date moves. The
 * chart calculates nothing: it gets a word in the row and an attribute for CSS.
 */
const june = (day) => new CalendarDate(2027, 6, day);
const span = (start, finish) => ({
    kind: 'span',
    start: june(start),
    finish: june(finish),
});
const range = { start: june(1), finish: june(22) };
const isNonWorkingDay = (date) => isWeekend(date, 'en-US');
const tasks = shallowRef([
    { id: 'design', title: 'Design', schedule: span(1, 3), editable: true },
    { id: 'build', title: 'Build', schedule: span(4, 9), editable: true },
    { id: 'docs', title: 'Docs', schedule: span(4, 7), editable: true },
    { id: 'review', title: 'Review', schedule: span(10, 10), editable: true },
    {
        id: 'launch',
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
const plan = computed(() => findGanttSlack(tasks.value, dependencies, { isNonWorkingDay }));
const isCritical = (id) => (plan.value.slack.get(id) ?? 1) <= 0;
/* The text says it too, because an outline is not read aloud. */
function slackText(id) {
    const days = plan.value.slack.get(id);
    if (days === undefined)
        return '';
    if (days <= 0)
        return 'Critical';
    return `${String(days)} ${days === 1 ? 'day' : 'days'} of slack`;
}
// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
function save(changes) {
    const byId = new Map(changes.map((change) => [change.taskId, change]));
    tasks.value = tasks.value.map((task) => {
        const change = byId.get(task.id);
        return change ? { ...task, schedule: change.schedule } : task;
    });
}
/* This page saves at once, and moves what follows out of the way. */
function onEditRequest({ taskId, proposed }) {
    save([{ taskId, schedule: proposed }]);
    save(pushGanttSuccessors(tasks.value, dependencies, {
        isNonWorkingDay,
        from: [taskId],
    }).changes);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['critical-path__slack']} */ ;
    /** @type {__VLS_StyleScopedClasses['critical-path']} */ ;
    /** @type {__VLS_StyleScopedClasses['critical-path']} */ ;
    /** @type {__VLS_StyleScopedClasses['critical-path']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostGantt | typeof GhostGantt} */
    GhostGantt;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, ...{ class: "critical-path" }, 'aria-label': "Release plan with its critical path", tasks: (__VLS_unwrap(tasks, {})), dependencies: (__VLS_unwrap(dependencies, {})), range: (__VLS_unwrap(range, {})), isNonWorkingDay: (__VLS_unwrap(isNonWorkingDay, {})), taskAttrs: ((task) => ({ 'data-critical': __VLS_unwrap(isCritical, {})(task.id) })), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onEditRequest': {} },
        ...{ class: "critical-path" },
        'aria-label': "Release plan with its critical path",
        tasks: (__VLS_unwrap(tasks, {})),
        dependencies: (__VLS_unwrap(dependencies, {})),
        range: (__VLS_unwrap(range, {})),
        isNonWorkingDay: (__VLS_unwrap(isNonWorkingDay, {})),
        taskAttrs: ((task) => ({ 'data-critical': __VLS_unwrap(isCritical, {})(task.id) })),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['critical-path']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { task: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        const [{ task }] = __VLS_vSlot(__VLS_nonNull(__VLS_8));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "critical-path__title" },
        });
        /** @type {__VLS_StyleScopedClasses['critical-path__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (task.title);
        (' ');
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "critical-path__slack" },
        });
        /** @type {__VLS_StyleScopedClasses['critical-path__slack']} */ ;
        (slackText(task.id));
        // @ts-ignore
        [tasks, dependencies, range, isNonWorkingDay, isCritical, portalHost,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
    });
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
