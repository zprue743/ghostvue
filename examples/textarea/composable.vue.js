import { useGhostTextarea } from '@ghostvue/vue';
const { rootProps } = useGhostTextarea({ defaultValue: 'Composable host.' });
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "composable-notes",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.textarea)({
        id: "composable-notes",
        ...(__VLS_unwrap(rootProps, {})),
    });
    // @ts-ignore
    [rootProps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
