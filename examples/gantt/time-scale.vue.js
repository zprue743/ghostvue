import '@ghostvue/themes/recipes/gantt.css';
import { shallowRef, useTemplateRef } from 'vue';
import { GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import { CalendarDate, GhostGantt, } from '@ghostvue/vue';
/*
 * The page owns the scale and renders the control for it. The chart keeps the
 * focused task, or the date in the middle, in place when the scale changes.
 */
const scales = [
    { value: 'day', label: 'Days' },
    { value: 'week', label: 'Weeks' },
    { value: 'month', label: 'Months' },
    { value: 'quarter', label: 'Quarters' },
];
const timeScale = shallowRef('month');
const date = (month, day) => new CalendarDate(2027, month, day);
const range = { start: date(1, 1), finish: date(12, 31) };
const today = date(3, 15);
const tasks = shallowRef([
    {
        id: 'research',
        title: 'Research',
        schedule: { kind: 'span', start: date(1, 11), finish: date(2, 19) },
        editable: true,
    },
    {
        id: 'prototype',
        title: 'Prototype',
        schedule: { kind: 'span', start: date(2, 22), finish: date(4, 30) },
        editable: true,
    },
    {
        id: 'beta',
        title: 'Beta',
        schedule: { kind: 'span', start: date(5, 3), finish: date(8, 27) },
        editable: true,
    },
    {
        id: 'freeze',
        title: 'Code freeze',
        schedule: { kind: 'span', start: date(8, 30), finish: date(8, 31) },
        editable: true,
    },
    {
        id: 'launch',
        title: 'Launch',
        schedule: { kind: 'milestone', date: date(9, 14) },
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
    link('research', 'prototype'),
    link('prototype', 'beta'),
    link('beta', 'freeze'),
    link('freeze', 'launch'),
];
function onEditRequest(request) {
    tasks.value = tasks.value.map((task) => task.id === request.taskId ? { ...task, schedule: request.proposed } : task);
}
// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
const isTimeScale = (value) => scales.some((scale) => scale.value === value);
function setTimeScale(value) {
    if (isTimeScale(value))
        timeScale.value = value;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "roadmap" },
    });
    /** @type {__VLS_StyleScopedClasses['roadmap']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(timeScale, {})), 'aria-label': "Time scale",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(timeScale, {})),
        'aria-label': "Time scale",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (setTimeScale),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_8 = __VLS_tryAsConstant((__VLS_unwrap(scales, {})));
    for (const [scale] of __VLS_vFor(__VLS_nonNull(__VLS_8))) {
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            key: (scale.value), ...{ class: "roadmap__scale" }, value: (scale.value),
        }));
        const __VLS_11 = __VLS_10({
            key: (scale.value),
            ...{ class: "roadmap__scale" },
            value: (scale.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        /** @type {__VLS_StyleScopedClasses['roadmap__scale']} */ ;
        var __VLS_12;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
        (scale.label);
        // @ts-ignore
        [timeScale, scales,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostGantt | typeof GhostGantt} */
    GhostGantt;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, ...{ class: "roadmap__chart" }, 'aria-label': "Roadmap 2027", tasks: (__VLS_unwrap(tasks, {})), dependencies: (__VLS_unwrap(dependencies, {})), range: (__VLS_unwrap(range, {})), today: (__VLS_unwrap(today, {})), timeScale: (__VLS_unwrap(timeScale, {})), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_17 = __VLS_16({
        ...{ 'onEditRequest': {} },
        ...{ class: "roadmap__chart" },
        'aria-label': "Roadmap 2027",
        tasks: (__VLS_unwrap(tasks, {})),
        dependencies: (__VLS_unwrap(dependencies, {})),
        range: (__VLS_unwrap(range, {})),
        today: (__VLS_unwrap(today, {})),
        timeScale: (__VLS_unwrap(timeScale, {})),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_16));
    let __VLS_20;
    const __VLS_21 = {
        /** @type {typeof __VLS_20.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_21;
    /** @type {__VLS_StyleScopedClasses['roadmap__chart']} */ ;
    var __VLS_18;
    var __VLS_19;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_18.slots);
    {
        const { empty: __VLS_23 } = __VLS_nonNull(__VLS_18.slots);
        // @ts-ignore
        [timeScale, tasks, dependencies, range, today, portalHost,];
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
