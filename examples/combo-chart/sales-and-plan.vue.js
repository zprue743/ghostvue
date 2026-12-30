import '@ghostvue/themes/recipes/combo-chart.css';
import { GhostComboChart, } from '@ghostvue/vue';
/*
 * Sales and their plan have the same unit, so they share one axis. The total of
 * the columns is what the line is compared with.
 */
const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
].map((label) => ({ key: label.toLowerCase(), label }));
const values = (numbers) => months.flatMap(({ key }, i) => {
    const value = numbers[i];
    return value === undefined ? [] : [{ pointKey: key, value }];
});
const sales = [
    {
        key: 'online',
        label: 'Online',
        values: values([42, 47, 51, 49, 58, 63, 66, 70]),
    },
    {
        key: 'stores',
        label: 'Stores',
        values: values([38, 36, 40, 35, 37, 34, 33, 31]),
    },
];
const plan = [
    {
        key: 'plan',
        label: 'Plan',
        values: values([80, 82, 85, 88, 91, 94, 97, 100]),
    },
];
const thousands = (value) => `$${String(value)}k`;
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
    /** @ts-ignore @type { | typeof GhostComboChart} */
    GhostComboChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Sales and plan by month", points: (__VLS_unwrap(months, {})), bars: (__VLS_unwrap(sales, {})), lines: (__VLS_unwrap(plan, {})), valueAxis: ({ label: 'Sales', formatValue: __VLS_unwrap(thousands, {}) }),
    }));
    const __VLS_2 = __VLS_1({
        label: "Sales and plan by month",
        points: (__VLS_unwrap(months, {})),
        bars: (__VLS_unwrap(sales, {})),
        lines: (__VLS_unwrap(plan, {})),
        valueAxis: ({ label: 'Sales', formatValue: __VLS_unwrap(thousands, {}) }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [months, sales, plan, thousands,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
