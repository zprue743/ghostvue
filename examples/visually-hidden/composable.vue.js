import { useGhostVisuallyHidden } from '@ghostvue/vue';
const { rootProps } = useGhostVisuallyHidden();
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        type: "button",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        'aria-hidden': "true",
        viewBox: "0 0 16 16",
        width: "16",
        height: "16",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: "M4 5h8l-1 9H5L4 5zm2-2h4l.5 2h-5z",
        fill: "none",
        stroke: "currentColor",
        'stroke-width': "1.25",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...(__VLS_unwrap(rootProps, {})),
    });
    // @ts-ignore
    [rootProps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
