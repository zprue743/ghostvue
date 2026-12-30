import '@ghostvue/themes/recipes/gantt.css';
import { CalendarDate, GhostGantt, } from '@ghostvue/vue';
/*
 * One link of each type. The chart shows a link and its lag as you supply
 * them. It never moves a date to satisfy one.
 */
const june = (day) => new CalendarDate(2027, 6, day);
const span = (start, finish) => ({
    kind: 'span',
    start: june(start),
    finish: june(finish),
});
const range = { start: june(1), finish: june(15) };
const tasks = [
    { id: 'write', title: 'Write', schedule: span(1, 4) },
    { id: 'edit', title: 'Edit', schedule: span(3, 7) },
    { id: 'layout', title: 'Layout', schedule: span(5, 9) },
    { id: 'print', title: 'Print', schedule: span(12, 14) },
    { id: 'support', title: 'Old edition on sale', schedule: span(2, 13) },
];
const dependencies = [
    {
        id: 'write-edit',
        type: 'start-to-start',
        lagDays: 2,
        predecessorId: 'write',
        successorId: 'edit',
    },
    {
        id: 'edit-layout',
        type: 'finish-to-finish',
        lagDays: 2,
        predecessorId: 'edit',
        successorId: 'layout',
    },
    {
        id: 'layout-print',
        type: 'finish-to-start',
        lagDays: 2,
        predecessorId: 'layout',
        successorId: 'print',
    },
    {
        id: 'print-support',
        type: 'start-to-finish',
        lagDays: 1,
        predecessorId: 'print',
        successorId: 'support',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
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
        ...{ class: "magazine-plan" }, 'aria-label': "Magazine plan", tasks: (__VLS_unwrap(tasks, {})), dependencies: (__VLS_unwrap(dependencies, {})), range: (__VLS_unwrap(range, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "magazine-plan" },
        'aria-label': "Magazine plan",
        tasks: (__VLS_unwrap(tasks, {})),
        dependencies: (__VLS_unwrap(dependencies, {})),
        range: (__VLS_unwrap(range, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['magazine-plan']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { empty: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [tasks, dependencies, range,];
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
