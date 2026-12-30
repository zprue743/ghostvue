import { computed, inject, nextTick, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { getTabbableElements, isFocusable } from './get-tabbable-elements';
import { getTriggerTabNeighbor } from './get-trigger-tab-neighbor';
import { ghostPopoverContextKey, resolvePopoverHtmlElement, } from './ghost-popover';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { usePortalDirection } from './ghost-config-provider';
import GhostPortal from './GhostPortal.vue';
import { hasFocusableAncestor, keepFocusAfterPress, } from './outside-press-focus';
import { useContentPartId } from './registration-owner';
import { revealInContainer } from './reveal-in-container';
import { useBranchDismissableLayer } from './use-dismissable-layer';
import { isLeavingTabSequence, useFocusScope } from './use-focus-scope';
import { useGhostPresence } from './use-ghost-presence';
import { useScrollableFloating } from './use-scrollable-floating';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'div',
    placement: 'bottom',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
});
const injected = inject(ghostPopoverContextKey);
if (!injected) {
    throw new Error('GhostPopoverContent must be used inside GhostPopover');
}
const context = injected;
const attrs = useAttrs();
const hostRef = useTemplateRef({});
// Logical `isOpen` drives dismissal and focus, released immediately on
// close; presence only keeps the node mounted while its own exit motion runs.
// Closing before the first position resolved skips retention: the surface was
// still `visibility: hidden`, so there is nothing to animate out.
const presence = useGhostPresence({
    present: () => context.isOpen.value,
    element: () => resolvePopoverHtmlElement(hostRef.value),
    disabled: () => !isPositioned.value,
});
/** Mounted surface, live while `'open'` or `'exiting'`. */
const presentElement = computed(() => presence.isPresent.value ? resolvePopoverHtmlElement(hostRef.value) : null);
/** Open-gated surface used by the interactive subsystems. */
const contentElement = computed(() => context.isOpen.value ? presentElement.value : null);
const contentId = useContentPartId(context, () => context.isOpen.value);
// Bound to the mounted surface so coordinates, `data-placement` and scroll
// tracking persist through the exit instead of snapping to (0, 0).
const floating = useScrollableFloating(() => context.triggerElement.value, presentElement, {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
    property: '--ghost-popover-available-height',
});
const shouldRestoreFocus = shallowRef(true);
watch(() => context.isOpen.value, (open) => {
    if (open) {
        shouldRestoreFocus.value = true;
    }
}, { immediate: true });
/**
 * The content takes the place right after its trigger in the Tab order,
 * portaled or inline. Inline, that is the browser's own order; portaled, the
 * four edges are routed here (spec: Tab order amendment). Leaving with Tab
 * never closes the non-modal popover and restores nothing.
 */
function tabExit(backward, ignore = []) {
    const trigger = context.triggerElement.value;
    const content = contentElement.value;
    if (!trigger || !content)
        return null;
    if (backward) {
        // A trigger disabled or hidden while the content stays open cannot take
        // focus; leave the key to the browser rather than swallow it.
        return isFocusable(trigger) ? trigger : null;
    }
    // From the trigger's position: a widget that manages focus itself can take
    // the trigger out of the Tab order.
    return getTriggerTabNeighbor(trigger, false, [content, ...ignore], true);
}
function resolveTab(event) {
    const trigger = context.triggerElement.value;
    const content = contentElement.value;
    if (!props.portal || !trigger || !content || !trigger.isConnected) {
        return null;
    }
    const active = document.activeElement;
    const backward = event.shiftKey;
    const stops = getTabbableElements(content);
    if (active && content.contains(active)) {
        return isLeavingTabSequence(content, stops, active, backward)
            ? tabExit(backward)
            : null;
    }
    if (active === trigger) {
        // Content with no stops is skipped, as inline: the browser default
        // reaches the stop after the trigger.
        return backward ? null : (stops[0] ?? null);
    }
    if (backward && active !== null && active === tabExit(false)) {
        return stops.at(-1) ?? trigger;
    }
    return null;
}
useBranchDismissableLayer(contentElement, {
    tab: { resolve: resolveTab, exit: tabExit },
    ignore: () => context.triggerElement.value,
    onDismiss: (reason, event) => {
        // Allow outside clicks on other focusable controls (or their child spans/SVGs)
        // to keep focus instead of pulling focus back to the trigger on close.
        const skipRestore = reason === 'outside-pointer' && hasFocusableAncestor(event.target);
        shouldRestoreFocus.value = !skipRestore;
        context.close();
        if (reason === 'outside-pointer' && !skipRestore) {
            keepFocusAfterPress(() => context.isOpen.value);
        }
        if (skipRestore) {
            // Scope the suppression to this dismissal only so a controlled parent
            // that ignores `update:open` still restores focus on a later close.
            void nextTick(() => {
                if (context.isOpen.value) {
                    shouldRestoreFocus.value = true;
                }
            });
        }
    },
});
// Wait for positioning readiness (visibility: hidden removed) and post-mount
// portal placement before handing the element to useFocusScope. When no trigger
// anchor is registered, skip the positioning gate so standalone content still
// becomes visible and receives focus.
const isPositioned = computed(() => !context.triggerRegistered.value || floating.isPositioned.value);
const focusTarget = shallowRef(null);
let opener = null;
watch([() => context.isOpen.value, contentElement, isPositioned], ([open, el, positioned]) => {
    if (!open || !el) {
        focusTarget.value = null;
        return;
    }
    if (positioned && focusTarget.value !== el) {
        opener = document.activeElement;
        focusTarget.value = el;
    }
}, { immediate: true, flush: 'post' });
useFocusScope(focusTarget, {
    trapped: false,
    autoFocus: () => !context.openedAtMount.value,
    restoreFocus: shouldRestoreFocus,
    // Reached with the opener gone when the app replaced the trigger meanwhile.
    returnFocus: () => opener?.isConnected ? null : context.triggerElement.value,
});
// The first control of a long popover can be below the part that shows. `post`,
// so focus on open has run.
watch(focusTarget, (content) => {
    const control = content?.querySelector(':focus');
    if (content && control)
        revealInContainer(control, content, 'nearest');
}, { flush: 'post' });
const hasExplicitLabel = computed(() => attrs['aria-label'] !== undefined || attrs['aria-labelledby'] !== undefined);
const portalDirection = usePortalDirection(props);
const contentAttrs = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'id' &&
            key !== 'class' &&
            key !== 'style' &&
            key !== 'role' &&
            key !== 'tabindex') {
            rest[key] = value;
        }
    }
    const result = {
        ...rest,
        ...portalDirection(),
        id: contentId.value,
        role: attrs['role'] ?? 'dialog',
        // Not before focus on open has run: it would take the content for its first
        // control.
        tabindex: attrs['tabindex'] ??
            (floating.isScrollable.value && focusTarget.value ? 0 : -1),
        'data-part': 'content',
        'data-state': presence.dataState.value,
    };
    if (!hasExplicitLabel.value && context.triggerRegistered.value) {
        result['aria-labelledby'] = context.triggerId.value;
    }
    if (presence.isExiting.value) {
        // Out of the accessibility tree and unfocusable while it fades; a
        // consumer `inert` is passed through above and returns on reopen.
        result['inert'] = true;
    }
    return result;
});
const contentStyle = computed(() => [
    {
        position: floating.strategy.value,
        left: `${String(floating.x.value)}px`,
        top: `${String(floating.y.value)}px`,
        ...(isPositioned.value ? {} : { visibility: 'hidden' }),
    },
    attrs.style,
    // After consumer style: a departing surface never intercepts clicks meant
    // for the controls it still covers mid-fade.
    presence.isExiting.value ? { pointerEvents: 'none' } : undefined,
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
    placement: 'bottom',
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
            ref: "host", ...{ class: (['ghost-popover-content', attrs.value.class]) }, ...{ style: (__VLS_unwrap(contentStyle, {})) }, ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }));
        const __VLS_8 = __VLS_7({
            ref: "host",
            ...{ class: (['ghost-popover-content', attrs.value.class]) },
            ...{ style: (__VLS_unwrap(contentStyle, {})) },
            ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_11;
        /** @type {__VLS_StyleScopedClasses['ghost-popover-content']} */ ;
        var __VLS_9;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_9.slots);
        var __VLS_14 = {};
        // @ts-ignore
        [portalTo, portal, presence, as, attrs, contentStyle, contentAttrs, consumerScopeAttrs,];
    }
    // @ts-ignore
    [];
    var __VLS_12 = __VLS_11, __VLS_15 = __VLS_14;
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
