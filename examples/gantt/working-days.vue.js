import '@ghostvue/themes/recipes/gantt.css';
import { isWeekend } from '@internationalized/date';
import { shallowRef, useTemplateRef } from 'vue';
import { CalendarDate, GhostGantt, } from '@ghostvue/vue';
/*
 * The page knows which days are worked, how far each task is and what the
 * approved plan was. The chart shows all three and changes none of them.
 */
const june = (day) => new CalendarDate(2027, 6, day);
const span = (start, finish) => ({
    kind: 'span',
    start: june(start),
    finish: june(finish),
});
const range = { start: june(1), finish: june(18) };
const today = june(9);
/* Defined once: a new function on each render would be asked again each time. */
const holidays = new Set(['2027-06-07']);
const workedSaturdays = new Set(['2027-06-12']);
function isNonWorkingDay(date) {
    const key = date.toString();
    if (workedSaturdays.has(key))
        return false;
    return holidays.has(key) || isWeekend(date, 'en-US');
}
const tasks = shallowRef([
    {
        id: 'design',
        title: 'Design',
        schedule: span(1, 4),
        progress: 100,
        baseline: span(1, 3),
        editable: true,
    },
    {
        id: 'build',
        title: 'Build',
        schedule: span(4, 11),
        progress: 40,
        baseline: span(4, 9),
        editable: true,
    },
    {
        id: 'review',
        title: 'Review',
        schedule: span(12, 15),
        progress: 0,
        baseline: span(10, 11),
        editable: true,
    },
    {
        id: 'launch',
        title: 'Launch',
        schedule: { kind: 'milestone', date: june(17) },
        baseline: { kind: 'milestone', date: june(14) },
        editable: true,
    },
]);
// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
function onEditRequest(request) {
    tasks.value = tasks.value.map((task) => task.id === request.taskId ? { ...task, schedule: request.proposed } : task);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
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
        ...{ 'onEditRequest': {} }, 'aria-label': "Release plan against the approved dates", tasks: (__VLS_unwrap(tasks, {})), range: (__VLS_unwrap(range, {})), today: (__VLS_unwrap(today, {})), isNonWorkingDay: (isNonWorkingDay), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onEditRequest': {} },
        'aria-label': "Release plan against the approved dates",
        tasks: (__VLS_unwrap(tasks, {})),
        range: (__VLS_unwrap(range, {})),
        today: (__VLS_unwrap(today, {})),
        isNonWorkingDay: (isNonWorkingDay),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { bar: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        const [{ task }] = __VLS_vSlot(__VLS_nonNull(__VLS_8));
        if (task.progress) {
            (task.progress);
        }
        // @ts-ignore
        [tasks, range, today, portalHost,];
    }
    {
        const { empty: __VLS_9 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [];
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
