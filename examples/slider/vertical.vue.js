import { ref } from 'vue';
import { GhostSlider } from '@ghostvue/themes';
const level = ref(60);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(level, {})), orientation: "vertical", 'aria-label': "Channel gain", min: (0), max: (100), valueText: (`${__VLS_unwrap(level, {})} percent`),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(level, {})),
        orientation: "vertical",
        'aria-label': "Channel gain",
        min: (0),
        max: (100),
        valueText: (`${__VLS_unwrap(level, {})} percent`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ style: {} },
    });
    (__VLS_unwrap(level, {}));
    // @ts-ignore
    [level, level, level,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
