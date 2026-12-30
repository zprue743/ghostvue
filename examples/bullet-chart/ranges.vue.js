import '@ghostvue/themes/recipes/bullet-chart.css';
import { GhostBulletChart } from '@ghostvue/vue';
/*
 * One amount with ranges behind it. Each range has a row, so the shades are
 * named, and the row of the range that holds the score says so.
 */
const ranges = [
    { to: 50, label: 'Poor' },
    { to: 80, label: 'Fair' },
    { to: 100, label: 'Good' },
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
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBulletChart} */
    GhostBulletChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Customer satisfaction", segments: ([{ key: 'score', label: 'Score', value: 74 }]), target: ({ label: 'Goal', value: 85 }), ranges: (__VLS_unwrap(ranges, {})),
    }));
    const __VLS_2 = __VLS_1({
        label: "Customer satisfaction",
        segments: ([{ key: 'score', label: 'Score', value: 74 }]),
        target: ({ label: 'Goal', value: 85 }),
        ranges: (__VLS_unwrap(ranges, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [ranges,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
