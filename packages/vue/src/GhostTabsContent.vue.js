import { computed, inject, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { createOnce } from './create-once';
import { ghostTabsContextKey, resolveTabsHtmlElement, } from './ghost-tabs';
import { createRegistrationOwner } from './registration-owner';
import { trackReactiveReads } from './track-reactive-reads';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'div',
    lazy: false,
});
const context = inject(ghostTabsContextKey);
if (!context) {
    throw new Error('GhostTabsContent must be used inside GhostTabs');
}
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const element = computed(() => resolveTabsHtmlElement(hostRef.value));
const defaultPanelId = useGhostId('ghost-tabs-content');
const panelId = computed(() => {
    const custom = attrs['id'];
    return typeof custom === 'string' && custom.length > 0
        ? custom
        : defaultPanelId.value;
});
const triggerId = computed(() => {
    trackReactiveReads(context.registryVersion);
    return context.getTriggerId(props.value);
});
const active = computed(() => context.isSelected(props.value));
const hasContent = createOnce(() => active.value, () => props.lazy);
const owner = createRegistrationOwner(context.registerPanel);
owner.claim(props.value);
watch(panelId, (id) => {
    context.registerPanel(props.value, id);
}, { immediate: true });
watch(() => props.value, (value, previous) => {
    if (owner.release(previous)) {
        context.unregisterPanel(previous);
    }
    owner.claim(value);
    context.registerPanel(value, panelId.value);
});
onUnmounted(() => {
    if (owner.release(props.value)) {
        context.unregisterPanel(props.value);
    }
});
const contentAttrs = computed(() => {
    const rest = { ...attrs };
    delete rest['id'];
    const labeledBy = triggerId.value;
    const base = {
        ...rest,
        id: panelId.value,
        role: 'tabpanel',
        // Keep the consumer class beside the part class instead of replacing it.
        class: ['ghost-tabs-content', attrs.class],
        tabindex: active.value ? 0 : -1,
        'data-part': 'content',
        'data-ghost-tabs': '',
        'data-state': active.value ? 'active' : 'inactive',
    };
    if (labeledBy) {
        base['aria-labelledby'] = labeledBy;
    }
    return base;
});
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
    lazy: false,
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
    __VLS_withDotValue(active, {});
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...(__VLS_unwrap(contentAttrs, {})), hidden: (!active.value),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(contentAttrs, {})),
        hidden: (!active.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    if (__VLS_unwrap(hasContent, {})()) {
        var __VLS_8 = {};
    }
    // @ts-ignore
    [as, contentAttrs, active, hasContent,];
    var __VLS_6 = __VLS_5, __VLS_9 = __VLS_8;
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
