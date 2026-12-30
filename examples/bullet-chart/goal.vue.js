import '@ghostvue/themes/recipes/bullet-chart.css';
import { GhostBulletChart } from '@ghostvue/vue';
/*
 * One amount made of parts, against a goal. The table says how much is left,
 * so nobody has to measure the gap.
 */
const segments = [
    { key: 'platform', label: 'Platform', value: 18 },
    { key: 'design', label: 'Design', value: 9 },
    { key: 'support', label: 'Support', value: undefined },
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
        label: "Closed toward the six-week goal", segments: (__VLS_unwrap(segments, {})), target: ({ label: 'Goal', value: 40 }),
    }));
    const __VLS_2 = __VLS_1({
        label: "Closed toward the six-week goal",
        segments: (__VLS_unwrap(segments, {})),
        target: ({ label: 'Goal', value: 40 }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [segments,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
