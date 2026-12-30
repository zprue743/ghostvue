import { GhostLineChart, } from '@ghostvue/vue';
/*
 * Small trend charts, one measure each. The latest value is text next to the
 * title, so the line only has to show the trend. Each chart is still a full
 * GhostLineChart: one Tab stop, arrow keys, and the exact values behind a
 * button.
 */
const scans = Array.from({ length: 12 }, (_, i) => ({
    key: `scan-${String(i + 1)}`,
    label: `Scan ${String(i + 1)}`,
}));
function trend(label, counts) {
    const series = [
        {
            key: 'count',
            label,
            values: scans.map((scan, i) => ({
                pointKey: scan.key,
                value: counts[i] ?? 0,
            })),
        },
    ];
    return { label, series, latest: counts.at(-1) };
}
const trends = [
    trend('Open findings', [42, 40, 41, 36, 33, 35, 30, 28, 24, 25, 21, 18]),
    trend('New findings', [6, 4, 7, 3, 2, 5, 1, 2, 0, 3, 1, 2]),
    trend('Days to fix', [19, 18, 18, 16, 17, 14, 15, 12, 11, 11, 9, 8]),
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(scans, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "small-charts" },
    });
    /** @type {__VLS_StyleScopedClasses['small-charts']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(trends, {})));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
            key: (item.label),
            ...{ class: "line-chart-demo" },
        });
        /** @type {__VLS_StyleScopedClasses['line-chart-demo']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
            ...{ class: "line-chart-demo__title small-charts__title" },
        });
        /** @type {__VLS_StyleScopedClasses['line-chart-demo__title']} */ ;
        /** @type {__VLS_StyleScopedClasses['small-charts__title']} */ ;
        (item.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "small-charts__latest" },
        });
        /** @type {__VLS_StyleScopedClasses['small-charts__latest']} */ ;
        (item.latest);
        (scans.value.at(-1)?.label);
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostLineChart} */
        GhostLineChart;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            label: (item.label), points: (scans.value), series: (item.series), directLabels: "never",
        }));
        const __VLS_3 = __VLS_2({
            label: (item.label),
            points: (scans.value),
            series: (item.series),
            directLabels: "never",
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        // @ts-ignore
        [trends, scans, scans,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
