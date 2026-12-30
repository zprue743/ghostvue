import '@ghostvue/themes/recipes/bar-chart.css';
import { GhostBarChart, } from '@ghostvue/vue';
/*
 * No chart CSS here: the opt-in stylesheet brings the look, and works inside a
 * theme scope. That is `.ghost-theme` on the app, or `.ghost-themed-scope`
 * here. A row chart needs its number of rows, because CSS cannot count them.
 */
const teams = [
    { key: 'growth', label: 'Growth' },
    { key: 'billing', label: 'Billing' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'core', label: 'Core' },
    { key: 'search', label: 'Search' },
];
function kind(key, label, hours) {
    return {
        key,
        label,
        values: teams.map((team, i) => ({
            pointKey: team.key,
            value: hours[i] ?? 0,
        })),
    };
}
const series = [
    kind('features', 'Features', [58, 41, 66, 39, 52]),
    kind('fixes', 'Fixes', [24, 37, 18, 29, 21]),
    kind('support', 'Support', [12, 26, 9, 34, 8]),
];
const lines = [{ value: 100, label: 'Capacity' }];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(teams, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBarChart} */
    GhostBarChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Planned hours by team", points: (teams.value), series: (__VLS_unwrap(series, {})), referenceLines: (__VLS_unwrap(lines, {})), ...{ style: ({ '--ghost-bar-chart-rows': teams.value.length }) }, orientation: "horizontal", interactiveLegend: true, valueLabel: "Hours",
    }));
    const __VLS_2 = __VLS_1({
        label: "Planned hours by team",
        points: (teams.value),
        series: (__VLS_unwrap(series, {})),
        referenceLines: (__VLS_unwrap(lines, {})),
        ...{ style: ({ '--ghost-bar-chart-rows': teams.value.length }) },
        orientation: "horizontal",
        interactiveLegend: true,
        valueLabel: "Hours",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [teams, teams, series, lines,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
