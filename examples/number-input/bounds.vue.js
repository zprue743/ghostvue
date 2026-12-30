import { ref } from 'vue';
import { GhostNumberInput } from '@ghostvue/vue';
const quantity = ref(3);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "quantity",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostNumberInput} */
    GhostNumberInput;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "quantity", modelValue: (__VLS_unwrap(quantity, {})), min: (1), max: (9), name: "quantity",
    }));
    const __VLS_2 = __VLS_1({
        id: "quantity",
        modelValue: (__VLS_unwrap(quantity, {})),
        min: (1),
        max: (9),
        name: "quantity",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [quantity,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
