import { computed, inject, nextTick, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostMenubarContextKey, ghostMenubarMenuContextKey, resolveMenubarHtmlElement, } from './ghost-menubar';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { usePortalDirection } from './ghost-config-provider';
import GhostPortal from './GhostPortal.vue';
import { isImeComposing } from './is-ime-composing';
import { useContentPartId } from './registration-owner';
import { useFocusScope } from './use-focus-scope';
import { useGhostMenuRoot } from './use-ghost-menu-root';
import { focusFirstMenuItem, focusLastMenuItem, } from './use-ghost-menu-collection';
import { useMenuFloating } from './use-menu-floating';
import { useMenuPresence } from './use-menu-presence';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'div',
    placement: 'bottom-start',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
});
const injected = inject(ghostMenubarMenuContextKey);
if (!injected) {
    throw new Error('GhostMenubarContent must be used inside GhostMenubarMenu');
}
const context = injected;
const menubarContext = inject(ghostMenubarContextKey);
if (!menubarContext) {
    throw new Error('GhostMenubarContent must be used inside GhostMenubar');
}
const menubar = menubarContext;
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const presence = useMenuPresence({
    open: () => context.isOpen.value,
    element: () => resolveMenubarHtmlElement(hostRef.value),
    positioned: () => isPositioned.value,
    replaced: menubar.hasOpenMenu,
});
const { presentElement, openElement: contentElement } = presence;
const contentId = useContentPartId(context, () => context.isOpen.value);
const floating = useMenuFloating(() => context.triggerElement.value, presentElement, {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
}, () => level);
const { level, shouldRestoreFocus } = useGhostMenuRoot(context, contentElement, menubar.openAdjacentMenu);
const isPositioned = computed(() => !context.triggerRegistered.value || floating.isPositioned.value);
const focusTarget = shallowRef(null);
watch([() => context.isOpen.value, contentElement, isPositioned], ([open, el, positioned]) => {
    if (!open || !el) {
        focusTarget.value = null;
        return;
    }
    if (positioned && focusTarget.value !== el) {
        focusTarget.value = el;
    }
}, { immediate: true, flush: 'post' });
watch([focusTarget, isPositioned, () => context.focusLastOnOpen.value], ([el, positioned]) => {
    if (!el || !positioned) {
        return;
    }
    void nextTick(() => {
        if (!context.isOpen.value || focusTarget.value !== el) {
            return;
        }
        const focusLast = context.focusLastOnOpen.value;
        if (focusLast) {
            focusLastMenuItem(el);
        }
        else {
            focusFirstMenuItem(el);
        }
    });
}, { flush: 'post' });
useFocusScope(focusTarget, {
    trapped: false,
    autoFocus: false,
    restoreFocus: shouldRestoreFocus,
});
function handleKeydown(event) {
    // Child triggers handle forward first, and inline child surfaces own their arrows.
    if (event.defaultPrevented ||
        isImeComposing(event) ||
        // Browser and system shortcuts, such as Alt+Left for back.
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') ||
        !(event.target instanceof Element) ||
        event.target.closest('[data-ghost-menu-level]') !== contentElement.value)
        return;
    event.preventDefault();
    level.root.adjacent?.(event.key);
}
const portalDirection = usePortalDirection(props);
const contentAttrs = computed(() => {
    return {
        // A menu needs a name; its trigger is the default unless the consumer
        // labels the content.
        'aria-labelledby': attrs['aria-label'] === undefined && context.triggerRegistered.value
            ? context.triggerId.value
            : undefined,
        ...attrs,
        ...portalDirection(),
        // The template merges these two.
        class: undefined,
        style: undefined,
        id: contentId.value,
        role: attrs['role'] ?? 'menu',
        tabindex: attrs['tabindex'] ?? -1,
        'data-part': 'content',
        'data-ghost-menu-level': '',
        'data-state': presence.dataState.value,
        ...presence.exitAttrs.value,
    };
});
const contentStyle = computed(() => [
    {
        position: floating.strategy.value,
        left: `${String(floating.x.value)}px`,
        top: `${String(floating.y.value)}px`,
        ...(isPositioned.value ? {} : { visibility: 'hidden' }),
    },
    attrs.style,
    presence.exitStyle.value,
]);
let __VLS_exposed;
defineExpose({
    get element() {
        return presentElement.value;
    },
    focus(options) {
        presentElement.value?.focus(options);
    },
    blur() {
        presentElement.value?.blur();
    },
});
// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs();
const __VLS_defaults = {
    as: 'div',
    placement: 'bottom-start',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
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
    __VLS_withDotValue(presence, {});
    __VLS_withDotValue(attrs, {});
    const __VLS_0 = GhostPortal || GhostPortal;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        to: (__VLS_ctx.portalTo), disabled: (!__VLS_ctx.portal),
    }));
    const __VLS_2 = __VLS_1({
        to: (__VLS_ctx.portalTo),
        disabled: (!__VLS_ctx.portal),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    if (presence.value.isPresent.value) {
        const __VLS_6 = (__VLS_ctx.as);
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ...{ 'onKeydown': {} }, ref: "host", ...{ class: (['ghost-menubar-content', attrs.value.class]) }, ...{ style: (__VLS_unwrap(contentStyle, {})) }, ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }));
        const __VLS_8 = __VLS_7({
            ...{ 'onKeydown': {} },
            ref: "host",
            ...{ class: (['ghost-menubar-content', attrs.value.class]) },
            ...{ style: (__VLS_unwrap(contentStyle, {})) },
            ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        let __VLS_11;
        const __VLS_12 = {
            /** @type {typeof __VLS_11.keydown} */
            onKeydown: (handleKeydown),
        };
        void __VLS_12;
        var __VLS_13;
        /** @type {__VLS_StyleScopedClasses['ghost-menubar-content']} */ ;
        var __VLS_9;
        var __VLS_10;
        const { default: __VLS_15 } = __VLS_nonNull(__VLS_9.slots);
        var __VLS_16 = {};
        // @ts-ignore
        [portalTo, portal, presence, as, attrs, contentStyle, contentAttrs, consumerScopeAttrs,];
    }
    // @ts-ignore
    [];
    var __VLS_14 = __VLS_13, __VLS_17 = __VLS_16;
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
