import { ref } from 'vue';
import { GhostNumberInput } from '@ghostvue/themes';
const { defineProps, } = {};
const __VLS_props = defineProps();
const { size = 'lg', disabled, invalid, } = __VLS_props;
const retryDelay = ref(30);
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "retry-delay",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostNumberInput} */
    GhostNumberInput;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "retry-delay", modelValue: (__VLS_unwrap(retryDelay, {})), min: (0), max: (300), step: (15), locale: "en-US", formatOptions: ({ style: 'unit', unit: 'second', unitDisplay: 'long' }), decrementLabel: "Shorten retry delay", incrementLabel: "Lengthen retry delay", size: size, disabled: disabled, invalid: invalid, block: true, name: "retry-delay",
    }));
    const __VLS_2 = __VLS_1({
        id: "retry-delay",
        modelValue: (__VLS_unwrap(retryDelay, {})),
        min: (0),
        max: (300),
        step: (15),
        locale: "en-US",
        formatOptions: ({ style: 'unit', unit: 'second', unitDisplay: 'long' }),
        decrementLabel: "Shorten retry delay",
        incrementLabel: "Lengthen retry delay",
        size: size,
        disabled: disabled,
        invalid: invalid,
        block: true,
        name: "retry-delay",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [retryDelay,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
