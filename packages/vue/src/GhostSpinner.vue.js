import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { useGhostSpinner } from './use-ghost-spinner';
const { defineProps, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    label: 'Loading',
});
// Hidden text is the live-region message. Status names come from the author
// (`aria-label`), so contents must stay in the tree to be announced.
const { label: message, rootProps } = useGhostSpinner({
    label: () => props.label,
});
const __VLS_defaults = {
    label: 'Loading',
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...(__VLS_unwrap(rootProps, {})),
    });
    const __VLS_0 = GhostVisuallyHidden || GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    (__VLS_unwrap(message, {}));
    // @ts-ignore
    [rootProps, message,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
export default {};
