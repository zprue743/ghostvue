import { computed, inject, useAttrs, useTemplateRef, watch } from 'vue';
import { createOnce } from './create-once';
import { collapsibleHostAllowsAnimationShell, ghostCollapsibleContextKey, resolveCollapsibleHtmlElement, } from './ghost-collapsible';
import { useContentPartId } from './registration-owner';
import { containsFocus } from './use-auto-disclosure';
import { useCollapsibleContentHidden } from './use-collapsible-content-hidden';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'div',
    disableAnimation: false,
    lazy: false,
});
const injected = inject(ghostCollapsibleContextKey);
if (!injected) {
    throw new Error('GhostCollapsibleContent must be used inside GhostCollapsible');
}
const context = injected;
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const element = computed(() => resolveCollapsibleHtmlElement(hostRef.value));
const contentId = useContentPartId(context, () => true);
const hasContent = createOnce(() => context.isOpen.value, () => props.lazy);
const hasExplicitLabel = computed(() => {
    return (typeof attrs['aria-label'] === 'string' ||
        typeof attrs['aria-labelledby'] === 'string');
});
const hasDataThemed = computed(() => 'data-themed' in attrs);
const useThemedAnimationShell = computed(() => hasDataThemed.value && collapsibleHostAllowsAnimationShell(props.as));
const dataAnimationOff = computed(() => props.disableAnimation || attrs['data-animation'] === 'off');
const panelHidden = useCollapsibleContentHidden({
    isOpen: () => context.isOpen.value,
    host: hostRef,
    disableAnimation: () => props.disableAnimation,
    dataAnimationOff: () => dataAnimationOff.value,
    hasDataThemed: () => hasDataThemed.value,
});
// Closing hides the element with focus, or removes it, and the browser then
// drops the focus to the page. So look before the update and act after it.
let closedOverFocus = false;
watch(context.isOpen, (open) => {
    closedOverFocus = !open && containsFocus(element.value);
});
watch(context.isOpen, () => {
    const panel = element.value;
    if (!closedOverFocus || !panel)
        return;
    const { activeElement, body } = panel.ownerDocument;
    // Only focus that is lost, or about to be. The app may have moved it.
    if (activeElement && activeElement !== body && !containsFocus(panel))
        return;
    const trigger = panel.getRootNode().getElementById(context.triggerId.value);
    // A native `disabled` refuses focus by itself.
    if (trigger?.getAttribute('aria-disabled') !== 'true')
        trigger?.focus();
}, { flush: 'post' });
const contentAttrs = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'id' && key !== 'hidden') {
            rest[key] = value;
        }
    }
    const result = {
        ...rest,
        id: contentId.value,
        ...(panelHidden.value ? { hidden: true } : {}),
        'data-part': 'content',
        'data-state': context.isOpen.value ? 'open' : 'closed',
        ...(props.disableAnimation ? { 'data-animation': 'off' } : {}),
    };
    if (!hasExplicitLabel.value && context.triggerRegistered.value) {
        result['aria-labelledby'] = context.triggerId.value;
    }
    return result;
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
    disableAnimation: false,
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
    __VLS_withDotValue(useThemedAnimationShell, {});
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...{ class: "ghost-collapsible-content" }, ...(__VLS_unwrap(contentAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...{ class: "ghost-collapsible-content" },
        ...(__VLS_unwrap(contentAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    /** @type {__VLS_StyleScopedClasses['ghost-collapsible-content']} */ ;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    if (useThemedAnimationShell.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "content-inner",
        });
        if (__VLS_unwrap(hasContent, {})()) {
            var __VLS_8 = {};
        }
    }
    else if (__VLS_unwrap(hasContent, {})()) {
        var __VLS_10 = {};
    }
    // @ts-ignore
    [as, contentAttrs, useThemedAnimationShell, hasContent, hasContent,];
    var __VLS_6 = __VLS_5, __VLS_9 = __VLS_8, __VLS_11 = __VLS_10;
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
