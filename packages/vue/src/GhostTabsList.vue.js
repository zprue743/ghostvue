import { computed, inject, mergeProps, useTemplateRef, watch } from 'vue';
import { ghostTabsContextKey, resolveTabsHtmlElement, } from './ghost-tabs';
import { useRovingFocus } from './use-roving-focus';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const __VLS_props = withDefaults(defineProps(), {
    as: 'div',
});
const injected = inject(ghostTabsContextKey);
if (!injected) {
    throw new Error('GhostTabsList must be used inside GhostTabs');
}
const context = injected;
const hostRef = useTemplateRef({});
const element = computed(() => resolveTabsHtmlElement(hostRef.value));
useRovingFocus(element, {
    orientation: () => context.orientation.value,
    dir: () => context.dir.value,
    loop: true,
});
watch(() => [
    context.modelValue.value,
    context.tabStopValue.value,
    context.registryVersion.value,
], () => {
    const list = element.value;
    if (list) {
        context.syncSelectionTabStops(list);
    }
}, { flush: 'post' });
function onFocusOut(event) {
    const list = element.value;
    if (!list) {
        return;
    }
    const related = event.relatedTarget;
    if (related instanceof Node && list.contains(related)) {
        return;
    }
    context.syncSelectionTabStops(list);
}
// Consumer attributes still win over the defaults below, but `mergeProps`
// joins `class` and `style` so a consumer class never drops `ghost-tabs-list`
// (which the theme selects on).
const listAttrs = computed(() => ({
    role: 'tablist',
    'aria-orientation': context.orientation.value,
    class: 'ghost-tabs-list',
    'data-part': 'list',
    'data-ghost-tabs': '',
}));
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
        ...{ 'onFocusout': {} }, ref: "host", ...(__VLS_unwrap(mergeProps, {})(__VLS_unwrap(listAttrs, {}), __VLS_ctx.$attrs)),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onFocusout': {} },
        ref: "host",
        ...(__VLS_unwrap(mergeProps, {})(__VLS_unwrap(listAttrs, {}), __VLS_ctx.$attrs)),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.focusout} */
        onFocusout: (onFocusOut),
    };
    void __VLS_6;
    var __VLS_7;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_9 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_10 = {};
    // @ts-ignore
    [as, mergeProps, listAttrs, $attrs,];
    var __VLS_8 = __VLS_7, __VLS_11 = __VLS_10;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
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
