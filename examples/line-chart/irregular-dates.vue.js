import { GhostLineChart, } from '@ghostvue/vue';
const points = [
    release('4.0', '2027-01-08', 'Jan 8'),
    release('4.0.1', '2027-01-12', 'Jan 12'),
    release('4.1', '2027-02-22', 'Feb 22'),
    release('4.1.1', '2027-02-26', 'Feb 26'),
    release('4.2', '2027-03-19', 'Mar 19'),
    release('4.3', '2027-04-23', 'Apr 23'),
    release('4.4', '2027-05-14', 'May 14'),
];
// Nobody counted Design's bugs at release 4.2. The point stays, without a
// value, so the chart shows a gap instead of joining the neighbors.
const counts = {
    platform: [14, 9, 21, 12, 10, 16, 8],
    design: [6, 5, 9, 7, undefined, 4, 3],
};
const series = [
    { key: 'platform', label: 'Platform', values: valuesOf(counts.platform) },
    { key: 'design', label: 'Design', values: valuesOf(counts.design) },
];
// Any growing number works. A date without a time is read as UTC, so the
// spacing is the same on the server and in every time zone.
function dateOf(point) {
    return Date.parse(point.date);
}
function release(version, date, label) {
    return { key: version, label, description: `release ${version}`, date };
}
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
        label: "Open bugs at each release", points: (__VLS_unwrap(points, {})), series: (__VLS_unwrap(series, {})), pointPosition: (dateOf), xLabel: "Date", yLabel: "Open bugs",
    }));
    const __VLS_2 = __VLS_1({
        label: "Open bugs at each release",
        points: (__VLS_unwrap(points, {})),
        series: (__VLS_unwrap(series, {})),
        pointPosition: (dateOf),
        xLabel: "Date",
        yLabel: "Open bugs",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [points, series,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
