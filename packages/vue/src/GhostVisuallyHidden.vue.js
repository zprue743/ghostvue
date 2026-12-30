import { useGhostVisuallyHidden } from './use-ghost-visually-hidden';
const { defineProps, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    as: 'span',
    focusable: false,
});
// Template comments become nodes in development and break single-root fallthrough.
const { rootProps } = useGhostVisuallyHidden({
    focusable: () => props.focusable,
});
const __VLS_defaults = {
    as: 'span',
    focusable: false,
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
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...(__VLS_unwrap(rootProps, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...(__VLS_unwrap(rootProps, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_6 = {};
    // @ts-ignore
    [as, rootProps,];
    var __VLS_7 = __VLS_6;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
