import '@ghostvue/themes/recipes/pie-chart.css';
import { computed, ref } from 'vue';
import { GhostPieChart } from '@ghostvue/vue';
/*
 * A zero and a missing value are not the same. Marketing spent nothing.
 * Support has not reported, so the total is incomplete, and the outline is
 * dashed because a full circle would pass for the whole.
 */
const reported = [
    { key: 'platform', label: 'Platform', value: 320 },
    { key: 'design', label: 'Design', value: 180 },
    { key: 'marketing', label: 'Marketing', value: 0 },
    { key: 'support', label: 'Support', value: null },
];
const view = ref('some');
const slices = computed(() => view.value === 'empty'
    ? []
    : reported.map((slice) => view.value === 'none' ? { ...slice, value: null } : slice));
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['missing-parts']} */ ;
    /** @type {__VLS_StyleScopedClasses['missing-parts']} */ ;
    /** @type {__VLS_StyleScopedClasses['missing-parts']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "missing-parts ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['missing-parts']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.select, __VLS_intrinsics.select)({
        value: (__VLS_unwrap(view, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "some",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "none",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "empty",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostPieChart | typeof GhostPieChart} */
    GhostPieChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Hours by team", slices: (__VLS_unwrap(slices, {})), messages: ({ partColumn: 'Team', valueColumn: 'Hours' }),
    }));
    const __VLS_2 = __VLS_1({
        label: "Hours by team",
        slices: (__VLS_unwrap(slices, {})),
        messages: ({ partColumn: 'Team', valueColumn: 'Hours' }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { center: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ total }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        (total.value ?? 'No data');
        if (total.value !== undefined) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.small, __VLS_intrinsics.small)({});
        }
        // @ts-ignore
        [view, slices,];
    }
    {
        const { empty: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
