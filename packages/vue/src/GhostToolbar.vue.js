import { computed, useAttrs, useTemplateRef } from 'vue';
import { useGhostToolbar } from './use-ghost-toolbar';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    orientation: 'horizontal',
    loop: true,
    dir: undefined,
    label: undefined,
    as: 'div',
});
const attrs = useAttrs();
const hostRef = useTemplateRef('host');
const { rootProps, focus, blur } = useGhostToolbar({
    element: () => hostRef.value ?? null,
    orientation: () => props.orientation,
    label: () => props.label,
    loop: () => props.loop,
    dir: () => props.dir,
});
const hostBindings = computed(() => {
    const { class: attrsClass, ...rest } = attrs;
    return {
        ...rest,
        ...rootProps.value,
        class: [attrsClass, rootProps.value.class].filter(Boolean),
    };
});
let __VLS_exposed;
defineExpose({
    get element() {
        return hostRef.value ?? null;
    },
    focus,
    blur,
});
const __VLS_defaults = {
    orientation: 'horizontal',
    loop: true,
    dir: undefined,
    label: undefined,
    as: 'div',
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
        ref: "host", ...(__VLS_unwrap(hostBindings, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(hostBindings, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_6 = {};
    // @ts-ignore
    [as, hostBindings,];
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
