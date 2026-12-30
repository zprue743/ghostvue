import '@ghostvue/themes/recipes/pie-chart.css';
import { GhostPieChart } from '@ghostvue/vue';
/*
 * A full circle. The smallest part is far below 1%: it is still drawn, as a
 * line, and its share reads "<1%" and never "0%".
 */
const slices = [
    { key: 'desktop', label: 'Desktop', value: 6120 },
    { key: 'phone', label: 'Phone', value: 3480 },
    { key: 'tablet', label: 'Tablet', value: 390 },
    { key: 'tv', label: 'TV', value: 10 },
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
    /** @ts-ignore @type { | typeof GhostPieChart} */
    GhostPieChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Visits by device", shape: "pie", slices: (__VLS_unwrap(slices, {})), messages: ({ partColumn: 'Device', valueColumn: 'Visits' }),
    }));
    const __VLS_2 = __VLS_1({
        label: "Visits by device",
        shape: "pie",
        slices: (__VLS_unwrap(slices, {})),
        messages: ({ partColumn: 'Device', valueColumn: 'Visits' }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [slices,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
