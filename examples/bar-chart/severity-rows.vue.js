import { GhostBarChart, } from '@ghostvue/vue';
/*
 * Bar rows. The first chart has one series, so it draws no legend and no
 * totals. The second splits the same rows by age, and Right Arrow moves along
 * a row.
 */
const severities = [
    { key: 'critical', label: 'Critical' },
    { key: 'high', label: 'High' },
    { key: 'medium', label: 'Medium' },
    { key: 'low', label: 'Low' },
];
const open = [
    {
        key: 'open',
        label: 'Open findings',
        values: [
            { pointKey: 'critical', value: 3 },
            { pointKey: 'high', value: 14 },
            { pointKey: 'medium', value: 27 },
            { pointKey: 'low', value: 9 },
        ],
    },
];
const byAge = [
    {
        key: 'week',
        label: 'Under 7 days',
        values: [
            { pointKey: 'critical', value: 2 },
            { pointKey: 'high', value: 6 },
            { pointKey: 'medium', value: 8 },
            { pointKey: 'low', value: 1 },
        ],
    },
    {
        key: 'month',
        label: '7 to 30 days',
        values: [
            { pointKey: 'critical', value: 1 },
            { pointKey: 'high', value: 5 },
            { pointKey: 'medium', value: 12 },
            { pointKey: 'low', value: 3 },
        ],
    },
    {
        key: 'older',
        label: 'Over 30 days',
        values: [
            { pointKey: 'critical', value: 0 },
            { pointKey: 'high', value: 3 },
            { pointKey: 'medium', value: 7 },
            { pointKey: 'low', value: 5 },
        ],
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "severity-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['severity-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "bar-chart-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "bar-chart-demo__title" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo__title']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBarChart} */
    GhostBarChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        orientation: "horizontal", label: "Open findings by severity", points: (__VLS_unwrap(severities, {})), series: (__VLS_unwrap(open, {})), pointLabel: "Severity",
    }));
    const __VLS_2 = __VLS_1({
        orientation: "horizontal",
        label: "Open findings by severity",
        points: (__VLS_unwrap(severities, {})),
        series: (__VLS_unwrap(open, {})),
        pointLabel: "Severity",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "bar-chart-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "bar-chart-demo__title" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo__title']} */ ;
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostBarChart} */
    GhostBarChart;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        orientation: "horizontal", label: "Open findings by severity and age", points: (__VLS_unwrap(severities, {})), series: (__VLS_unwrap(byAge, {})), pointLabel: "Severity",
    }));
    const __VLS_7 = __VLS_6({
        orientation: "horizontal",
        label: "Open findings by severity and age",
        points: (__VLS_unwrap(severities, {})),
        series: (__VLS_unwrap(byAge, {})),
        pointLabel: "Severity",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    // @ts-ignore
    [severities, severities, open, byAge,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
