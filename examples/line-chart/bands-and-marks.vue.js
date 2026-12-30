import { GhostLineChart, } from '@ghostvue/vue';
/*
 * A band shows what is normal, and marked points say when something happened.
 * Neither is data: they are not in the legend or the keyboard path, and are
 * stated once in the chart's summary and once in the table caption. The outage
 * also explains the value of its week, so that point has a description.
 */
const points = Array.from({ length: 12 }, (_, i) => ({
    key: `week-${String(i + 1)}`,
    label: `Week ${String(i + 1)}`,
    ...(i === 4 ? { description: 'database outage' } : {}),
}));
const milliseconds = [
    212, 198, 224, 219, 463, 341, 236, 187, 164, 158, 171, 149,
];
const series = [
    {
        key: 'p95',
        label: 'Response time',
        values: points.map((point, i) => ({
            pointKey: point.key,
            value: milliseconds[i] ?? 0,
        })),
    },
];
const bands = [
    { from: 100, to: 250, label: 'Normal' },
];
const marks = [
    { pointKey: 'week-5', label: 'Outage' },
    { pointKey: 'week-6', label: 'New cache' },
    { pointKey: 'week-12', label: 'Version 5' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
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
        label: "Response time, in milliseconds", points: (__VLS_unwrap(points, {})), series: (__VLS_unwrap(series, {})), referenceBands: (__VLS_unwrap(bands, {})), referencePoints: (__VLS_unwrap(marks, {})),
    }));
    const __VLS_2 = __VLS_1({
        label: "Response time, in milliseconds",
        points: (__VLS_unwrap(points, {})),
        series: (__VLS_unwrap(series, {})),
        referenceBands: (__VLS_unwrap(bands, {})),
        referencePoints: (__VLS_unwrap(marks, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [points, series, bands, marks,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
