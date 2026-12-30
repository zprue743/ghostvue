import '@ghostvue/themes/recipes/pie-chart.css';
import { GhostPieChart } from '@ghostvue/vue';
/*
 * A donut with its total in the middle. The table next to it is the legend
 * and has every value, so nothing depends on hovering or on color.
 */
const slices = [
    { key: 'rent', label: 'Rent', value: 1200 },
    { key: 'food', label: 'Food', value: 540 },
    { key: 'transport', label: 'Transport', value: 210 },
    { key: 'fun', label: 'Fun', value: 150 },
];
const formatValue = (value) => `$${value.toLocaleString('en-US')}`;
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
    /** @ts-ignore @type { | typeof GhostPieChart} */
    GhostPieChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Spending in November", slices: (__VLS_unwrap(slices, {})), formatValue: (__VLS_unwrap(formatValue, {})),
    }));
    const __VLS_2 = __VLS_1({
        label: "Spending in November",
        slices: (__VLS_unwrap(slices, {})),
        formatValue: (__VLS_unwrap(formatValue, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [slices, formatValue,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
