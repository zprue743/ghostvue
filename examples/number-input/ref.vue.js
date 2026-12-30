import { ref, useTemplateRef } from 'vue';
import { GhostNumberInput } from '@ghostvue/vue';
const control = useTemplateRef('control');
const value = ref(10);
function bump() {
    control.value?.increment();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "editable-score",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostNumberInput} */
    GhostNumberInput;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "editable-score", ref: "control", modelValue: (__VLS_unwrap(value, {})), min: (0), max: (100), name: "score",
    }));
    const __VLS_2 = __VLS_1({
        id: "editable-score",
        ref: "control",
        modelValue: (__VLS_unwrap(value, {})),
        min: (0),
        max: (100),
        name: "score",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (bump) },
        type: "button",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (__VLS_unwrap(value, {}));
    // @ts-ignore
    [value, value,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
