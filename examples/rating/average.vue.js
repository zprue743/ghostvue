import { computed, ref } from 'vue';
import { GhostRating } from '@ghostvue/themes';
const previous = { total: 128, count: 37 };
const vote = ref(null);
const count = computed(() => previous.count + (vote.value === null ? 0 : 1));
const average = computed(() => (previous.total + (vote.value ?? 0)) / count.value);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(average, {});
    __VLS_withDotValue(vote, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "rating-average" },
    });
    /** @type {__VLS_StyleScopedClasses['rating-average']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "rating-average-score" },
    });
    /** @type {__VLS_StyleScopedClasses['rating-average-score']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostRating} */
    GhostRating;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        readonly: true, size: "sm", modelValue: (average.value), 'aria-label': "Average rating",
    }));
    const __VLS_2 = __VLS_1({
        readonly: true,
        size: "sm",
        modelValue: (average.value),
        'aria-label': "Average rating",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    (average.value.toFixed(1));
    (__VLS_unwrap(count, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "your-rating",
    });
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostRating} */
    GhostRating;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        modelValue: (vote.value), readonly: (vote.value !== null), 'aria-labelledby': "your-rating",
    }));
    const __VLS_7 = __VLS_6({
        modelValue: (vote.value),
        readonly: (vote.value !== null),
        'aria-labelledby': "your-rating",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    // @ts-ignore
    [average, average, count, vote, vote,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
