import { computed, mergeProps, provide, useTemplateRef } from 'vue';
import { ghostBreadcrumbContextKey, resolveBreadcrumbHtmlElement, } from './ghost-breadcrumb';
import { useConfigMessages } from './ghost-config-provider';
import { useGhostBreadcrumb } from './use-ghost-breadcrumb';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    as: 'nav',
    ariaLabel: undefined,
    messages: undefined,
});
const messages = useConfigMessages('breadcrumb', () => props.messages);
const { rootProps } = useGhostBreadcrumb({
    ariaLabel: () => props.ariaLabel ?? messages.value?.label,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
provide(ghostBreadcrumbContextKey, { messages });
const hostRef = useTemplateRef({});
const element = computed(() => resolveBreadcrumbHtmlElement(hostRef.value));
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus(options) {
        element.value?.focus(options);
    },
    blur() {
        element.value?.blur();
    },
});
const __VLS_defaults = {
    as: 'nav',
    ariaLabel: undefined,
    messages: undefined,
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
        ref: "host", ...(__VLS_unwrap(mergeProps, {})({ ...__VLS_unwrap(rootProps, {}) }, __VLS_ctx.$attrs)),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(mergeProps, {})({ ...__VLS_unwrap(rootProps, {}) }, __VLS_ctx.$attrs)),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_9 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_9({});
    // @ts-ignore
    [as, mergeProps, rootProps, $attrs,];
    var __VLS_6 = __VLS_5;
    // @ts-ignore
    [];
    return {
        __VLS_TemplateRefs: {},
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
