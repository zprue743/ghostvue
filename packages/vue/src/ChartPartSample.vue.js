const { defineProps, } = {};
const __VLS_props = defineProps();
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        'data-part': "sample",
        'aria-hidden': "true",
        focusable: "false",
        width: "16",
        height: "16",
        viewBox: "0 0 16 16",
        ...(__VLS_ctx.fill.attrs),
    });
    if (__VLS_ctx.fill.tile) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.pattern, __VLS_intrinsics.pattern)({
            id: (__VLS_ctx.fill.patternId),
            patternUnits: "userSpaceOnUse",
            width: (__VLS_ctx.fill.tile.size),
            height: (__VLS_ctx.fill.tile.size),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            ...(__VLS_ctx.fill.tile.path),
        });
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: "M0.5 0.5H15.5V15.5H0.5Z",
        fill: (__VLS_ctx.fill.paint),
        stroke: "currentColor",
    });
    // @ts-ignore
    [fill, fill, fill, fill, fill, fill, fill,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
