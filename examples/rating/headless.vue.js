import { ref } from 'vue';
import { GhostRating } from '@ghostvue/vue';
const difficulty = ref(null);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['difficulty']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostRating | typeof GhostRating} */
    GhostRating;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(difficulty, {})), ...{ class: "difficulty" }, max: (3), 'aria-label': "Trail difficulty",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(difficulty, {})),
        ...{ class: "difficulty" },
        max: (3),
        'aria-label': "Trail difficulty",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['difficulty']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { item: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ value, fill }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "bar" },
            ...{ class: ({ filled: fill > 0 }) },
        });
        /** @type {__VLS_StyleScopedClasses['bar']} */ ;
        /** @type {__VLS_StyleScopedClasses['filled']} */ ;
        (value);
        // @ts-ignore
        [difficulty,];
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
