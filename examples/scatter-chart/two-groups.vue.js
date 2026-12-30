import '@ghostvue/themes/recipes/scatter-chart.css';
import { GhostScatterChart } from '@ghostvue/vue';
/*
 * Two groups of records, each at its own two numbers. The sentence above the
 * chart says what the cloud shows, because its shape is not put into words for
 * someone who cannot see it.
 */
/** Lines changed and hours to review of each change, by its issue key. */
const group = (key, label, records) => ({
    key,
    label,
    points: Object.entries(records).map(([id, [x, y]]) => ({
        key: id,
        label: id,
        x,
        y,
    })),
});
const series = [
    group('platform', 'Platform', {
        'GV-1041': [120, 3],
        'GV-1042': [40, 1],
        'GV-1045': [85, 4],
        'GV-1046': [210, 7],
        'GV-1050': [330, 12],
        'GV-1052': [160, 5],
        'GV-1053': [505, 26],
        'GV-1057': [620, 31],
        'GV-1060': [270, 9],
        'GV-1061': [18, 2],
        'GV-1066': [440, 25],
        'GV-1070': [890, 52],
    }),
    group('design', 'Design', {
        'GV-1043': [30, 2],
        'GV-1044': [140, 9],
        'GV-1047': [230, 14],
        'GV-1049': [75, 5],
        'GV-1051': [310, 18],
        'GV-1055': [410, 28],
        'GV-1058': [120, 7],
        'GV-1062': [560, 39],
        'GV-1064': [190, 11],
    }),
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chart-page ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['chart-page']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostScatterChart} */
    GhostScatterChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "chart" }, label: "Review time by change size", xLabel: "Lines changed", yLabel: "Hours to review", series: (__VLS_unwrap(series, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "chart" },
        label: "Review time by change size",
        xLabel: "Lines changed",
        yLabel: "Hours to review",
        series: (__VLS_unwrap(series, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['chart']} */ ;
    // @ts-ignore
    [series,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
