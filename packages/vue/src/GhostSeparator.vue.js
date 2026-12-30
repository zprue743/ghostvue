import { useGhostSeparator } from './use-ghost-separator';
const { defineProps, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    decorative: false,
    orientation: 'horizontal',
});
const { as, rootProps } = useGhostSeparator({
    as: () => props.as,
    decorative: () => props.decorative,
    orientation: () => props.orientation,
});
const __VLS_defaults = {
    decorative: false,
    orientation: 'horizontal',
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
    const __VLS_0 = (__VLS_unwrap(as, {}));
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...(__VLS_unwrap(rootProps, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...(__VLS_unwrap(rootProps, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [as, rootProps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
export default {};
