import { ref } from 'vue';
import { GhostNumberInput } from '@ghostvue/vue';
const pageSize = ref(25);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "page-size",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostNumberInput} */
    GhostNumberInput;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "page-size", modelValue: (__VLS_unwrap(pageSize, {})), min: (5), max: (100), step: (5), name: "page-size",
    }));
    const __VLS_2 = __VLS_1({
        id: "page-size",
        modelValue: (__VLS_unwrap(pageSize, {})),
        min: (5),
        max: (100),
        step: (5),
        name: "page-size",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (__VLS_unwrap(pageSize, {}));
    // @ts-ignore
    [pageSize, pageSize,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
