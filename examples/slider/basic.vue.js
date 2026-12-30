import { ref } from 'vue';
import { GhostSlider } from '@ghostvue/vue';
const amount = ref(35);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['ghost-slider']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-slider']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-slider']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-slider']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-slider']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(amount, {})), 'aria-label': "Donation amount slider", min: (0), max: (100), step: (5),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(amount, {})),
        'aria-label': "Donation amount slider",
        min: (0),
        max: (100),
        step: (5),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (__VLS_unwrap(amount, {}));
    // @ts-ignore
    [amount, amount,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
