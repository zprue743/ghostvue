import '@ghostvue/themes/recipes/bar-chart.css';
import '@ghostvue/themes/recipes/line-chart.css';
import { ref } from 'vue';
import { GhostBarChart, GhostLineChart, } from '@ghostvue/vue';
/*
 * The numbers of the chart with two axes, in two charts. They are linked by
 * week, each has its own scale from 0, and nothing suggests that the line and
 * the columns meet anywhere.
 */
const weeks = Array.from({ length: 12 }, (_, i) => ({
    key: `week-${String(i + 1)}`,
    label: `Week ${String(i + 1)}`,
}));
const values = (numbers) => weeks.flatMap(({ key }, i) => {
    const value = numbers[i];
    return value === undefined ? [] : [{ pointKey: key, value }];
});
const deployments = [
    {
        key: 'deployments',
        label: 'Deployments',
        values: values([14, 18, 17, 22, 26, 31, 29, 34, 33, 38, 41, 44]),
    },
];
const errors = [
    {
        key: 'errors',
        label: 'Error rate',
        values: values([2.4, 2.1, 2.6, 2.2, 1.9, 2.3, 3.8, 2.2, 1.8, 2, 1.7, 1.9]),
    },
];
const week = ref();
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(week, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['two-charts']} */ ;
    /** @type {__VLS_StyleScopedClasses['two-charts']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "two-charts ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['two-charts']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBarChart} */
    GhostBarChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onInspect': {} }, label: "Deployments", points: (__VLS_unwrap(weeks, {})), series: (__VLS_unwrap(deployments, {})), linkedPoint: (week.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onInspect': {} },
        label: "Deployments",
        points: (__VLS_unwrap(weeks, {})),
        series: (__VLS_unwrap(deployments, {})),
        linkedPoint: (week.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.inspect} */
        onInspect: (...[$event]) => {
            void $event;
            return (week.value = $event?.pointKey);
            // @ts-ignore
            [weeks, deployments, week, week,];
        },
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({});
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostLineChart} */
    GhostLineChart;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        ...{ 'onInspect': {} }, label: "Error rate", points: (__VLS_unwrap(weeks, {})), series: (__VLS_unwrap(errors, {})), formatValue: ((value) => value.toFixed(1)), yLabel: "Errors per 1,000 requests", directLabels: "never", linkedPoint: (week.value),
    }));
    const __VLS_9 = __VLS_8({
        ...{ 'onInspect': {} },
        label: "Error rate",
        points: (__VLS_unwrap(weeks, {})),
        series: (__VLS_unwrap(errors, {})),
        formatValue: ((value) => value.toFixed(1)),
        yLabel: "Errors per 1,000 requests",
        directLabels: "never",
        linkedPoint: (week.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    let __VLS_12;
    const __VLS_13 = {
        /** @type {typeof __VLS_12.inspect} */
        onInspect: (...[$event]) => {
            void $event;
            return (week.value = $event?.pointKey);
            // @ts-ignore
            [weeks, week, week, errors,];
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
