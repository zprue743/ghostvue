import { computed } from 'vue';
import { useGhostMeter } from '@ghostvue/vue';
const { rootProps, context } = useGhostMeter({
    value: 3.4,
    max: 5,
    valueText: ({ value, max }) => `${String(value)} out of ${String(max)}`,
});
const filled = computed(() => Math.round((context.value?.percent ?? 0) / 20));
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "score" },
    });
    /** @type {__VLS_StyleScopedClasses['score']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "meter-composable-score",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...(__VLS_unwrap(rootProps, {})),
        ...{ class: "score__blocks" },
        'aria-labelledby': "meter-composable-score",
    });
    /** @type {__VLS_StyleScopedClasses['score__blocks']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((5));
    for (const [block] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
            key: (block),
            ...{ class: "score__block" },
            ...{ class: ({ 'score__block--filled': block <= __VLS_unwrap(filled, {}) }) },
        });
        /** @type {__VLS_StyleScopedClasses['score__block']} */ ;
        /** @type {__VLS_StyleScopedClasses['score__block--filled']} */ ;
        // @ts-ignore
        [rootProps, filled,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
