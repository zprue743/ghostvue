import '@ghostvue/themes/recipes/line-chart.css';
import { GhostLineChart, } from '@ghostvue/vue';
/*
 * No chart CSS here: the opt-in stylesheet brings the look, and works inside a
 * theme scope. That is `.ghost-theme` on the app, or `.ghost-themed-scope` here.
 */
const points = Array.from({ length: 10 }, (_, i) => ({
    key: `week-${String(i + 1)}`,
    label: `Week ${String(i + 1)}`,
}));
function plan(key, label, counts) {
    return {
        key,
        label,
        values: counts.map((value, i) => ({
            pointKey: `week-${String(i + 1)}`,
            value,
        })),
    };
}
const series = [
    plan('free', 'Free', [118, 124, 131, 127, 139, 152, 158, 171, 169, 184]),
    plan('team', 'Team', [61, 64, 70, 74, 73, 81, 97, 104, 112, 121]),
    plan('business', 'Business', [22, 24, 23, 29, 31, 34, 33, 41, 46, 52]),
];
const lines = [{ value: 90, label: 'Team goal' }];
const marks = [
    { pointKey: 'week-6', label: 'New pricing' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostLineChart} */
    GhostLineChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Active workspaces by plan", points: (__VLS_unwrap(points, {})), series: (__VLS_unwrap(series, {})), referenceLines: (__VLS_unwrap(lines, {})), referencePoints: (__VLS_unwrap(marks, {})), interactiveLegend: true, yLabel: "Workspaces",
    }));
    const __VLS_2 = __VLS_1({
        label: "Active workspaces by plan",
        points: (__VLS_unwrap(points, {})),
        series: (__VLS_unwrap(series, {})),
        referenceLines: (__VLS_unwrap(lines, {})),
        referencePoints: (__VLS_unwrap(marks, {})),
        interactiveLegend: true,
        yLabel: "Workspaces",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [points, series, lines, marks,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
