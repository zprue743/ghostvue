import { computed, inject, nextTick, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { usePortalDirection } from './ghost-config-provider';
import GhostPortal from './GhostPortal.vue';
import { ghostHoverCardContextKey, resolveHoverCardHtmlElement, } from './ghost-hover-card';
import { getTabbableElements, isFocusable } from './get-tabbable-elements';
import { getTriggerTabNeighbor } from './get-trigger-tab-neighbor';
import { useContentPartId } from './registration-owner';
import { useBranchDismissableLayer } from './use-dismissable-layer';
import { isLeavingTabSequence } from './use-focus-scope';
import { useGhostPresence } from './use-ghost-presence';
import { useMovedSurface } from './use-moved-surface';
import { useScrollableFloating } from './use-scrollable-floating';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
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
const injected = inject(ghostHoverCardContextKey);
if (!injected) {
    throw new Error('GhostHoverCardContent must be used inside GhostHoverCard');
}
const context = injected;
const attrs = useAttrs();
const hostRef = useTemplateRef({});
// Logical `isOpen` drives dismissal, released immediately on
// close; presence only keeps the node mounted while its own exit motion runs.
// Closing before the first position resolved skips retention: the surface was
// still `visibility: hidden`, so there is nothing to animate out.
const presence = useGhostPresence({
    present: () => context.isOpen.value,
    element: () => resolveHoverCardHtmlElement(hostRef.value),
    disabled: () => !isPositioned.value || context.sharedTriggers?.skipExit.value === true,
});
/** Mounted surface, live while `'open'` or `'exiting'`. */
const presentElement = computed(() => presence.isPresent.value ? resolveHoverCardHtmlElement(hostRef.value) : null);
/** Open-gated surface used by the interactive subsystems. */
const contentElement = computed(() => context.isOpen.value ? presentElement.value : null);
const contentId = useContentPartId(context, () => context.isOpen.value);
watch(contentElement, (el) => {
    context.setContentElement(el);
}, { immediate: true, flush: 'post' });
onUnmounted(() => {
    context.setContentElement(null);
});
// Bound to the mounted surface so coordinates, `data-placement` and scroll
// tracking persist through the exit instead of snapping to (0, 0).
const floating = useScrollableFloating(() => context.triggerElement.value, presentElement, {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
    property: '--ghost-hover-card-available-height',
    // A shared card shows another record at its next trigger.
    subject: () => context.sharedTriggers?.activeTrigger.value,
});
// `useFloating` reports a new anchor as not positioned until its coordinates
// resolve, which is before the next paint. A card that moves between triggers
// stays visible and focusable through that.
const isMovedSurface = useMovedSurface(() => context.sharedTriggers?.activeTrigger.value != null, presentElement, floating.isPositioned);
const isPositioned = computed(() => !context.triggerRegistered.value ||
    floating.isPositioned.value ||
    isMovedSurface.value);
const slotValue = computed(() => context.sharedTriggers?.activeTrigger.value?.value());
/**
 * The card takes the place right after its trigger in the Tab order, so its
 * links stay keyboard reachable with the default portal (spec: Tab order
 * amendment). Opening never moves focus; Tab from the trigger is the only
 * route in. Routing never closes the card: the usual `closeDelay` after focus
 * and pointer leave both trigger and card still applies.
 */
function tabExit(backward, ignore = []) {
    const trigger = context.triggerElement.value;
    const content = contentElement.value;
    if (!trigger || !content)
        return null;
    if (context.sharedTriggers?.activeTrigger.value &&
        !getTabbableElements(document).includes(trigger)) {
        // A cell of a roving grid that the pointer opened. The card still sits
        // right after it, between the stops on either side.
        return getTriggerTabNeighbor(trigger, backward, [content, ...ignore], true);
    }
    if (backward) {
        // A trigger disabled or hidden while the content stays open cannot take
        // focus; leave the key to the browser rather than swallow it.
        return isFocusable(trigger) ? trigger : null;
    }
    return getTriggerTabNeighbor(trigger, false, [content, ...ignore]);
}
function resolveTab(event) {
    const trigger = context.triggerElement.value;
    const content = contentElement.value;
    // Inline after its only trigger, the browser's own order is the right one.
    // Inline among several, the card is after whichever trigger comes last.
    const isInline = !props.portal;
    if ((isInline && !context.sharedTriggers?.activeTrigger.value) ||
        !trigger ||
        !content ||
        !trigger.isConnected) {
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
    if (active === trigger && !backward) {
        return stops[0] ?? null;
    }
    if (isInline && active instanceof HTMLElement && active !== document.body) {
        // The active trigger is the only way in, so step over the card from
        // anything else that is next to it in the document.
        const next = getTriggerTabNeighbor(active, backward, [], true);
        if (next && content.contains(next)) {
            return getTriggerTabNeighbor(active, backward, [content], true);
        }
    }
    return null;
}
useBranchDismissableLayer(contentElement, {
    tab: { resolve: resolveTab, exit: tabExit },
    ignore: () => context.sharedTriggers?.activeTrigger.value
        ? context.sharedTriggers.elements()
        : context.triggerElement.value,
    disableEscape: () => !context.closeOnEscape.value,
    onDismiss: (reason) => {
        // The press itself decides where focus goes.
        returnsFocus = reason !== 'outside-pointer';
        context.hideImmediate();
        void nextTick(() => {
            returnsFocus = true;
        });
    },
});
// Focus inside a card that closes would drop to the body with it, so it goes
// back to the trigger first. `sync`, while the card is still in the DOM.
let returnsFocus = true;
watch(() => context.isOpen.value, (open) => {
    const trigger = context.triggerElement.value;
    if (!open &&
        returnsFocus &&
        trigger &&
        isFocusable(trigger) &&
        resolveHoverCardHtmlElement(hostRef.value)?.contains(document.activeElement)) {
        trigger.focus({ preventScroll: true });
        // Focus on a trigger starts its `openDelay`. This cancels it.
        context.hideImmediate();
    }
}, { flush: 'sync' });
const hasExplicitLabel = computed(() => attrs['aria-label'] !== undefined || attrs['aria-labelledby'] !== undefined);
const portalDirection = usePortalDirection(props);
const contentAttrs = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'id' &&
            key !== 'class' &&
            key !== 'style' &&
            key !== 'role' &&
            key !== 'tabindex' &&
            key !== 'onPointerenter' &&
            key !== 'onPointerleave' &&
            key !== 'onFocusin' &&
            key !== 'onFocusout') {
            rest[key] = value;
        }
    }
    const result = {
        ...rest,
        ...portalDirection(),
        id: contentId.value,
        role: attrs['role'] ?? 'dialog',
        tabindex: attrs['tabindex'] ?? (floating.isScrollable.value ? 0 : -1),
        'data-part': 'content',
        'data-state': presence.dataState.value,
        'data-hoverable': '',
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
function invokeAttrHandler(handler, event) {
    if (typeof handler === 'function') {
        ;
        handler(event);
    }
    else if (Array.isArray(handler)) {
        for (const fn of handler) {
            if (typeof fn === 'function') {
                ;
                fn(event);
            }
        }
    }
}
function handlePointerEnter(event) {
    invokeAttrHandler(attrs['onPointerenter'], event);
    if (event.defaultPrevented) {
        return;
    }
    context.notifyContentPointerEnter();
}
function handlePointerLeave(event) {
    invokeAttrHandler(attrs['onPointerleave'], event);
    if (event.defaultPrevented) {
        return;
    }
    context.notifyContentPointerLeave();
}
function handleFocusIn(event) {
    invokeAttrHandler(attrs['onFocusin'], event);
    if (event.defaultPrevented) {
        return;
    }
    hasFocusInside = true;
    context.notifyContentFocusIn();
}
function handleFocusOut(event) {
    invokeAttrHandler(attrs['onFocusout'], event);
    if (event.defaultPrevented) {
        return;
    }
    if (event.relatedTarget instanceof Node &&
        context.contentElement.value?.contains(event.relatedTarget)) {
        return;
    }
    hasFocusInside = false;
    context.notifyContentFocusOut(event.relatedTarget);
}
// Removing the focused element, such as a button that a click replaces, sends
// `focusout` in Chromium only. Elsewhere the card would never close by itself.
let hasFocusInside = false;
watch(contentElement, (element, _previous, onCleanup) => {
    hasFocusInside = false;
    if (!element)
        return;
    const observer = new MutationObserver(() => {
        if (hasFocusInside && !element.contains(document.activeElement)) {
            hasFocusInside = false;
            context.notifyContentFocusOut(null);
        }
    });
    observer.observe(element, { childList: true, subtree: true });
    onCleanup(() => {
        observer.disconnect();
    });
});
const contentStyle = computed(() => [
    {
        position: floating.strategy.value,
        left: `${String(floating.x.value)}px`,
        top: `${String(floating.y.value)}px`,
        ...(isPositioned.value ? {} : { visibility: 'hidden' }),
        pointerEvents: 'auto',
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
            ...{ 'onPointerenter': {} }, ...{ 'onPointerleave': {} }, ...{ 'onFocusin': {} }, ...{ 'onFocusout': {} }, ref: "host", ...{ class: (['ghost-hover-card-content', attrs.value.class]) }, ...{ style: (__VLS_unwrap(contentStyle, {})) }, ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }));
        const __VLS_8 = __VLS_7({
            ...{ 'onPointerenter': {} },
            ...{ 'onPointerleave': {} },
            ...{ 'onFocusin': {} },
            ...{ 'onFocusout': {} },
            ref: "host",
            ...{ class: (['ghost-hover-card-content', attrs.value.class]) },
            ...{ style: (__VLS_unwrap(contentStyle, {})) },
            ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        let __VLS_11;
        const __VLS_12 = {
            /** @type {typeof __VLS_11.pointerenter} */
            onPointerenter: (handlePointerEnter),
        };
        void __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_11.pointerleave} */
            onPointerleave: (handlePointerLeave),
        };
        void __VLS_13;
        const __VLS_14 = {
            /** @type {typeof __VLS_11.focusin} */
            onFocusin: (handleFocusIn),
        };
        void __VLS_14;
        const __VLS_15 = {
            /** @type {typeof __VLS_11.focusout} */
            onFocusout: (handleFocusOut),
        };
        void __VLS_15;
        var __VLS_16;
        /** @type {__VLS_StyleScopedClasses['ghost-hover-card-content']} */ ;
        var __VLS_9;
        var __VLS_10;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_9.slots);
        const __VLS_20 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_20({
            value: (__VLS_unwrap(slotValue, {})),
        });
        // @ts-ignore
        [portalTo, portal, presence, as, attrs, contentStyle, contentAttrs, consumerScopeAttrs, slotValue,];
    }
    // @ts-ignore
    [];
    var __VLS_17 = __VLS_16;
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
