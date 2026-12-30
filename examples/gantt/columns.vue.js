import '@ghostvue/themes/recipes/gantt.css';
import { computed, shallowRef, useTemplateRef } from 'vue';
import { GhostBadge, GhostCheckbox, } from '@ghostvue/themes';
import { CalendarDate, GhostGantt, } from '@ghostvue/vue';
const day = (value) => new CalendarDate(2027, 6, value);
const range = { start: day(1), finish: day(30) };
const today = day(4);
const tasks = shallowRef([
    {
        id: 'design',
        title: 'Design',
        schedule: { kind: 'span', start: day(1), finish: day(3) },
        editable: true,
    },
    {
        id: 'build',
        title: 'Build',
        schedule: { kind: 'span', start: day(4), finish: day(8) },
        editable: true,
    },
    {
        id: 'review',
        title: 'Review',
        schedule: { kind: 'span', start: day(9), finish: day(10) },
        editable: true,
    },
    {
        id: 'launch',
        title: 'Launch',
        schedule: { kind: 'milestone', date: day(11) },
        editable: true,
    },
]);
const link = (from, to) => ({
    id: `${from}-${to}`,
    type: 'finish-to-start',
    predecessorId: from,
    successorId: to,
});
const dependencies = [
    link('design', 'build'),
    link('build', 'review'),
    link('review', 'launch'),
];
/* What the app knows about its tasks. The chart asks for it by task. */
const details = {
    design: { owner: 'Ada', status: 'Done' },
    build: { owner: 'Grace', status: 'In progress' },
    review: { owner: 'Ada', status: 'Blocked' },
    launch: { owner: '', status: 'Planned' },
};
const tones = {
    Done: 'success',
    'In progress': 'accent',
    Blocked: 'danger',
};
const owner = {
    id: 'owner',
    header: 'Owner',
    // An empty text is an empty cell: nobody owns the launch yet.
    text: (task) => details[task.id]?.owner ?? '',
};
const status = {
    id: 'status',
    header: 'Status',
    text: (task) => details[task.id]?.status ?? '',
};
/*
 * Task and Dates always come first. Without 'dependencies' that column is out
 * of view, and screen readers still hear what each task waits for.
 */
const showsDependencies = shallowRef(false);
const columns = computed(() => showsDependencies.value
    ? [owner, status, 'dependencies']
    : [owner, status]);
// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
function onEditRequest({ taskId, proposed }) {
    tasks.value = tasks.value.map((task) => task.id === taskId ? { ...task, schedule: proposed } : task);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
    __VLS_withDotValue(tones, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "plan" },
    });
    /** @type {__VLS_StyleScopedClasses['plan']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "plan__toggle" },
    });
    /** @type {__VLS_StyleScopedClasses['plan__toggle']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(showsDependencies, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(showsDependencies, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostGantt | typeof GhostGantt} */
    GhostGantt;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, ...{ class: "plan__chart" }, 'aria-label': "Release plan with owners", tasks: (__VLS_unwrap(tasks, {})), dependencies: (__VLS_unwrap(dependencies, {})), columns: (__VLS_unwrap(columns, {})), range: (__VLS_unwrap(range, {})), today: (__VLS_unwrap(today, {})), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_7 = __VLS_6({
        ...{ 'onEditRequest': {} },
        ...{ class: "plan__chart" },
        'aria-label': "Release plan with owners",
        tasks: (__VLS_unwrap(tasks, {})),
        dependencies: (__VLS_unwrap(dependencies, {})),
        columns: (__VLS_unwrap(columns, {})),
        range: (__VLS_unwrap(range, {})),
        today: (__VLS_unwrap(today, {})),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    let __VLS_10;
    const __VLS_11 = {
        /** @type {typeof __VLS_10.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_11;
    /** @type {__VLS_StyleScopedClasses['plan__chart']} */ ;
    var __VLS_8;
    var __VLS_9;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_8.slots);
    {
        const { cell: __VLS_13 } = __VLS_nonNull(__VLS_8.slots);
        const [{ column, task }] = __VLS_vSlot(__VLS_nonNull(__VLS_13));
        if (column.id === 'status') {
            let __VLS_14;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
                // @ts-ignore
                tone: (tones.value[column.text(task)] ?? 'neutral'),
            }));
            const __VLS_16 = __VLS_15({
                tone: (tones.value[column.text(task)] ?? 'neutral'),
            }, ...__VLS_functionalComponentArgsRest(__VLS_15));
            var __VLS_17;
            const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
            (column.text(task));
            // @ts-ignore
            [showsDependencies, tasks, dependencies, columns, range, today, portalHost, tones,];
        }
        else {
            (column.text(task));
        }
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
