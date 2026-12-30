import { useId } from 'vue';
import { GhostTagsInput } from '@ghostvue/themes';
const id = useId();
const labels = ['frontend', 'triage'];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: (__VLS_unwrap(id, {})),
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTagsInput} */
    GhostTagsInput;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: (__VLS_unwrap(id, {})), modelValue: (__VLS_unwrap(labels, {})), readonly: true, name: "labels",
    }));
    const __VLS_2 = __VLS_1({
        id: (__VLS_unwrap(id, {})),
        modelValue: (__VLS_unwrap(labels, {})),
        readonly: true,
        name: "labels",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [id, id, labels,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
