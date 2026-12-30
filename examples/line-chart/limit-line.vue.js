import { GhostLineChart, } from '@ghostvue/vue';
// Twelve reporting weeks. Keys are stable identities, never array indexes.
const points = Array.from({ length: 12 }, (_, i) => ({
    key: `2027-W${String(i + 1).padStart(2, '0')}`,
    label: `Week ${String(i + 1)}`,
}));
// Values are sparse: Platform has no entry for week 3, so the chart draws a
// gap there and its cell says "No data". Design's 0 in week 4 is a
// measurement and sits on the baseline.
const counts = {
    platform: [4, 5, undefined, 6, 3, 0, 7, 9, 8, 6, 10, 12],
    design: [2, 1, 3, 0, 3, 0, 2, 4, 3, 5, 4, 6],
};
const series = [
    { key: 'platform', label: 'Platform', values: valuesOf(counts.platform) },
    { key: 'design', label: 'Design', values: valuesOf(counts.design) },
];
// Not a series: the limit is drawn behind the data and stated once in the
// chart's summary and in the table caption. The arrow keys never stop on it.
const referenceLines = [
    { value: 8, label: 'Capacity' },
];
function valuesOf(list) {
    return points.flatMap((point, i) => {
        const value = list[i];
        return value === undefined ? [] : [{ pointKey: point.key, value }];
    });
}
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
        label: "Weekly issue closures by team", points: (__VLS_unwrap(points, {})), series: (__VLS_unwrap(series, {})), referenceLines: (__VLS_unwrap(referenceLines, {})), xLabel: "Week", yLabel: "Issues closed",
    }));
    const __VLS_2 = __VLS_1({
        label: "Weekly issue closures by team",
        points: (__VLS_unwrap(points, {})),
        series: (__VLS_unwrap(series, {})),
        referenceLines: (__VLS_unwrap(referenceLines, {})),
        xLabel: "Week",
        yLabel: "Issues closed",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [points, series, referenceLines,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
