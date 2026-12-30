import '@ghostvue/themes/recipes/pie-chart.css';
import '@ghostvue/themes/recipes/bar-chart.css';
import { GhostBarChart, GhostPieChart, } from '@ghostvue/vue';
/*
 * The same data twice. The pie shows that two parts make up about half. Which
 * of the five is largest is easier to see from the bars.
 */
const slices = [
    { key: 'search', label: 'Search', value: 230 },
    { key: 'direct', label: 'Direct', value: 220 },
    { key: 'referral', label: 'Referral', value: 200 },
    { key: 'email', label: 'Email', value: 180 },
    { key: 'social', label: 'Social', value: 170 },
];
const signups = {
    key: 'signups',
    label: 'Signups',
    values: slices.map(({ key, value }) => ({
        pointKey: key,
        value: value ?? 0,
    })),
};
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(slices, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "pie-or-bars ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['pie-or-bars']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostPieChart} */
    GhostPieChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Signups by source", slices: (slices.value),
    }));
    const __VLS_2 = __VLS_1({
        label: "Signups by source",
        slices: (slices.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostBarChart} */
    GhostBarChart;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        label: "Signups by source, as bars", orientation: "horizontal", valueLabels: true, points: (slices.value), series: ([__VLS_unwrap(signups, {})]), ...{ style: ({ '--ghost-bar-chart-rows': slices.value.length }) },
    }));
    const __VLS_7 = __VLS_6({
        label: "Signups by source, as bars",
        orientation: "horizontal",
        valueLabels: true,
        points: (slices.value),
        series: ([__VLS_unwrap(signups, {})]),
        ...{ style: ({ '--ghost-bar-chart-rows': slices.value.length }) },
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    // @ts-ignore
    [slices, slices, slices, signups,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
