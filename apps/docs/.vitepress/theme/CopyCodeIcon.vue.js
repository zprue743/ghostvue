import { CHECK_ICON_PATH, COPY_ICON_PATH, COPY_ICON_RECT, COPY_ICON_VIEWBOX, } from './copy-code-icon';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(COPY_ICON_RECT, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "ghost-copy-icon" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-copy-icon']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        ...{ class: "ghost-copy-icon__copy" },
        viewBox: (__VLS_unwrap(COPY_ICON_VIEWBOX, {})),
        width: "16",
        height: "16",
        fill: "none",
        stroke: "currentColor",
        'stroke-width': "1.5",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-copy-icon__copy']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
        x: (COPY_ICON_RECT.value.x),
        y: (COPY_ICON_RECT.value.y),
        width: (COPY_ICON_RECT.value.width),
        height: (COPY_ICON_RECT.value.height),
        rx: (COPY_ICON_RECT.value.rx),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: (__VLS_unwrap(COPY_ICON_PATH, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        ...{ class: "ghost-copy-icon__check" },
        viewBox: (__VLS_unwrap(COPY_ICON_VIEWBOX, {})),
        width: "16",
        height: "16",
        fill: "none",
        stroke: "currentColor",
        'stroke-width': "1.75",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-copy-icon__check']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: (__VLS_unwrap(CHECK_ICON_PATH, {})),
    });
    // @ts-ignore
    [COPY_ICON_VIEWBOX, COPY_ICON_VIEWBOX, COPY_ICON_RECT, COPY_ICON_RECT, COPY_ICON_RECT, COPY_ICON_RECT, COPY_ICON_RECT, COPY_ICON_PATH, CHECK_ICON_PATH,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
