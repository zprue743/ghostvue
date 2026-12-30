import { ref } from 'vue';
import { GhostBarChart, GhostLineChart, } from '@ghostvue/vue';
/*
 * Two units, two charts. Both have the same week keys, so the week that is
 * inspected in one of them is shown in the other, and neither needs a second
 * axis.
 */
const weeks = Array.from({ length: 10 }, (_, i) => ({
    key: `week-${String(i + 1)}`,
    label: `Week ${String(i + 1)}`,
}));
const values = (numbers) => weeks.map((week, i) => ({ pointKey: week.key, value: numbers[i] ?? 0 }));
const latency = [
    {
        key: 'median',
        label: 'Median',
        values: values([120, 118, 125, 131, 190, 240, 180, 132, 124, 119]),
    },
    {
        key: 'slowest',
        label: 'Slowest 5%',
        values: values([310, 305, 322, 340, 520, 690, 480, 350, 330, 312]),
    },
];
const requests = [
    {
        key: 'web',
        label: 'Web',
        values: values([42, 44, 47, 52, 71, 88, 69, 50, 46, 45]),
    },
    {
        key: 'api',
        label: 'API',
        values: values([18, 19, 21, 24, 39, 52, 37, 23, 20, 19]),
    },
];
const week = ref();
const milliseconds = (value) => `${String(value)} ms`;
const thousands = (value) => `${String(value)}k`;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(week, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['linked-charts']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "linked-charts" },
    });
    /** @type {__VLS_StyleScopedClasses['linked-charts']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "line-chart-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['line-chart-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "line-chart-demo__title" },
    });
    /** @type {__VLS_StyleScopedClasses['line-chart-demo__title']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostLineChart} */
    GhostLineChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onInspect': {} }, label: "Response time", points: (__VLS_unwrap(weeks, {})), series: (__VLS_unwrap(latency, {})), formatValue: (__VLS_unwrap(milliseconds, {})), linkedPoint: (week.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onInspect': {} },
        label: "Response time",
        points: (__VLS_unwrap(weeks, {})),
        series: (__VLS_unwrap(latency, {})),
        formatValue: (__VLS_unwrap(milliseconds, {})),
        linkedPoint: (week.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.inspect} */
        onInspect: (...[$event]) => {
            void $event;
            return (week.value = $event?.pointKey);
            // @ts-ignore
            [weeks, latency, milliseconds, week, week,];
        },
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "bar-chart-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "bar-chart-demo__title" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo__title']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostBarChart} */
    GhostBarChart;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        ...{ 'onInspect': {} }, label: "Requests", points: (__VLS_unwrap(weeks, {})), series: (__VLS_unwrap(requests, {})), formatValue: (__VLS_unwrap(thousands, {})), linkedPoint: (week.value), interactiveLegend: true,
    }));
    const __VLS_9 = __VLS_8({
        ...{ 'onInspect': {} },
        label: "Requests",
        points: (__VLS_unwrap(weeks, {})),
        series: (__VLS_unwrap(requests, {})),
        formatValue: (__VLS_unwrap(thousands, {})),
        linkedPoint: (week.value),
        interactiveLegend: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    let __VLS_12;
    const __VLS_13 = {
        /** @type {typeof __VLS_12.inspect} */
        onInspect: (...[$event]) => {
            void $event;
            return (week.value = $event?.pointKey);
            // @ts-ignore
            [weeks, week, week, requests, thousands,];
        },
    };
    void __VLS_13;
    var __VLS_10;
    var __VLS_11;
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
