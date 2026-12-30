import { ref } from 'vue';
import { useGhostCheckbox } from '@ghostvue/vue';
const accepted = ref(false);
const { rootProps } = useGhostCheckbox({
    modelValue: accepted,
    onChange: (value) => {
        accepted.value = value;
    },
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ...(__VLS_unwrap(rootProps, {})),
        name: "tos",
    });
    // @ts-ignore
    [rootProps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
