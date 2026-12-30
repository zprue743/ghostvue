import { useGhostProgress } from '@ghostvue/vue';
const { rootProps, indicatorProps } = useGhostProgress({
    label: 'Uploading report',
    value: 40,
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['ghost-progress']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...(__VLS_unwrap(rootProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ...(__VLS_unwrap(indicatorProps, {})),
    });
    // @ts-ignore
    [rootProps, indicatorProps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
