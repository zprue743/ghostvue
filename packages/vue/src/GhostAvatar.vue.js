import { useTemplateRef } from 'vue';
import { useGhostAvatar } from './use-ghost-avatar';
const { defineProps, defineExpose, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    src: undefined,
    alt: undefined,
    name: undefined,
    as: 'span',
});
const { imageProps, initials, rootProps, showFallback, showImage } = useGhostAvatar({
    alt: () => props.alt,
    name: () => props.name,
    src: () => props.src,
});
const element = useTemplateRef('element');
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
const __VLS_defaults = {
    src: undefined,
    alt: undefined,
    name: undefined,
    as: 'span',
};
void __VLS_defaults;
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
    __VLS_withDotValue(showImage, {});
    __VLS_withDotValue(imageProps, {});
    __VLS_withDotValue(showFallback, {});
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "element", ...(__VLS_unwrap(rootProps, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "element",
        ...(__VLS_unwrap(rootProps, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    if (showImage.value && imageProps.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.img)({
            ...(imageProps.value),
        });
    }
    if (showFallback.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-part': "fallback",
        });
        var __VLS_6 = {};
        (__VLS_unwrap(initials, {}));
    }
    // @ts-ignore
    [as, rootProps, showImage, imageProps, imageProps, showFallback, initials,];
    var __VLS_7 = __VLS_6;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
