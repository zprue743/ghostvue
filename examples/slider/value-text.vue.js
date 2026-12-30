import { ref } from 'vue';
import { GhostSlider } from '@ghostvue/vue';
const score = ref(72);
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
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(score, {})), 'aria-label': "Match quality", min: (0), max: (100), valueText: "72 percent match",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(score, {})),
        'aria-label': "Match quality",
        min: (0),
        max: (100),
        valueText: "72 percent match",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [score,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
