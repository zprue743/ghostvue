import '@ghostvue/themes/recipes/gantt.css';
import { CalendarDate, GhostGantt, } from '@ghostvue/vue';
// Dates are CalendarDate values: June 1–3 occupies three days in every time
// zone. The range and today are explicit so SSR and hydration agree.
const range = {
    start: new CalendarDate(2027, 6, 1),
    finish: new CalendarDate(2027, 6, 30),
};
const today = new CalendarDate(2027, 6, 4);
const day = (value) => new CalendarDate(2027, 6, value);
const tasks = [
    {
        id: 'release',
        title: 'Release',
        // A parent's span is app data; the chart never derives it.
        schedule: { kind: 'span', start: day(1), finish: day(10) },
    },
    {
        id: 'design',
        parentId: 'release',
        title: 'Design',
        schedule: { kind: 'span', start: day(1), finish: day(3) },
    },
    {
        id: 'build',
        parentId: 'release',
        title: 'Build',
        schedule: { kind: 'span', start: day(4), finish: day(6) },
    },
    {
        id: 'review',
        parentId: 'release',
        title: 'Review',
        schedule: { kind: 'span', start: day(7), finish: day(7) },
    },
    {
        id: 'launch',
        parentId: 'release',
        title: 'Launch',
        schedule: { kind: 'milestone', date: day(9) },
    },
    { id: 'docs', title: 'Docs', schedule: { kind: 'unscheduled' } },
];
const link = (id, from, to) => ({
    id,
    type: 'finish-to-start',
    predecessorId: from,
    successorId: to,
});
// `qa` is not in this schedule: Launch's row says so, and no connector is
// drawn for it.
const dependencies = [
    link('design-build', 'design', 'build'),
    link('build-review', 'build', 'review'),
    link('review-launch', 'review', 'launch'),
    link('qa-launch', 'qa', 'launch'),
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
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
        'aria-label': "Release plan", tasks: (__VLS_unwrap(tasks, {})), dependencies: (__VLS_unwrap(dependencies, {})), range: (__VLS_unwrap(range, {})), today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_2 = __VLS_1({
        'aria-label': "Release plan",
        tasks: (__VLS_unwrap(tasks, {})),
        dependencies: (__VLS_unwrap(dependencies, {})),
        range: (__VLS_unwrap(range, {})),
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { empty: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [tasks, dependencies, range, today,];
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
