import { computed, inject, useAttrs, useTemplateRef } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { usePortalDirection } from './ghost-config-provider';
import GhostPortal from './GhostPortal.vue';
import { ghostTooltipContextKey, resolveTooltipHtmlElement, } from './ghost-tooltip';
import { useContentPartId } from './registration-owner';
import { useEscapeDismissableLayer } from './use-dismissable-layer';
import { useFloating } from './use-floating';
import { useMovedSurface } from './use-moved-surface';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const props = withDefaults(defineProps(), {
    as: 'div',
    placement: 'top',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
});
const injected = inject(ghostTooltipContextKey);
if (!injected) {
    throw new Error('GhostTooltipContent must be used inside GhostTooltip');
}
const context = injected;
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const contentElement = computed(() => context.isOpen.value ? resolveTooltipHtmlElement(hostRef.value) : null);
const contentId = useContentPartId(context, () => context.isOpen.value);
const floating = useFloating(() => context.triggerElement.value, contentElement, {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
});
// Joins the shared layer stack for `Escape` ordering only: the topmost open
// overlay (this tooltip, or a dialog/popover/menu opened above it) handles each
// `Escape`, so one press never closes both a tooltip and the dialog under it.
// Escape-only layers stay out of outside-pointer dismissal and modal focus
// ownership. The layer exists only while open (`contentElement` is `null` when
// closed), so no document listener remains once the tooltip hides.
useEscapeDismissableLayer(contentElement, () => {
    context.hideImmediate();
});
// `useFloating` reports a new anchor as not positioned until its coordinates
// resolve, which is before the next paint. A tooltip that moves between
// triggers stays visible through that.
const isMovedSurface = useMovedSurface(() => context.sharedTriggers?.activeTrigger.value != null, contentElement, floating.isPositioned);
const isPositioned = computed(() => !context.triggerRegistered.value ||
    floating.isPositioned.value ||
    isMovedSurface.value);
const slotValue = computed(() => context.sharedTriggers?.activeTrigger.value?.value());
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
            key !== 'onPointerleave') {
            rest[key] = value;
        }
    }
    const hoverable = !context.disableHoverableContent.value;
    return {
        ...rest,
        ...portalDirection(),
        id: contentId.value,
        role: attrs['role'] ?? 'tooltip',
        'data-part': 'content',
        'data-state': context.isOpen.value ? 'open' : 'closed',
        ...(hoverable ? { 'data-hoverable': '' } : {}),
    };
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
const contentStyle = computed(() => [
    {
        position: floating.strategy.value,
        left: `${String(floating.x.value)}px`,
        top: `${String(floating.y.value)}px`,
        ...(isPositioned.value ? {} : { visibility: 'hidden' }),
        ...(!context.disableHoverableContent.value
            ? { pointerEvents: 'auto' }
            : { pointerEvents: 'none' }),
    },
    attrs.style,
]);
let __VLS_exposed;
defineExpose({
    get element() {
        return contentElement.value;
    },
    focus(options) {
        contentElement.value?.focus(options);
    },
    blur() {
        contentElement.value?.blur();
    },
});
// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs();
const __VLS_defaults = {
    as: 'div',
    placement: 'top',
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
    __VLS_withDotValue(context, {});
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
    if (context.value.isOpen.value) {
        const __VLS_6 = (__VLS_ctx.as);
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ...{ 'onPointerenter': {} }, ...{ 'onPointerleave': {} }, ref: "host", ...{ class: (['ghost-tooltip-content', attrs.value.class]) }, ...{ style: (__VLS_unwrap(contentStyle, {})) }, ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }));
        const __VLS_8 = __VLS_7({
            ...{ 'onPointerenter': {} },
            ...{ 'onPointerleave': {} },
            ref: "host",
            ...{ class: (['ghost-tooltip-content', attrs.value.class]) },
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
        var __VLS_14;
        /** @type {__VLS_StyleScopedClasses['ghost-tooltip-content']} */ ;
        var __VLS_9;
        var __VLS_10;
        const { default: __VLS_16 } = __VLS_nonNull(__VLS_9.slots);
        const __VLS_18 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_18({
            value: (__VLS_unwrap(slotValue, {})),
        });
        // @ts-ignore
        [portalTo, portal, context, as, attrs, contentStyle, contentAttrs, consumerScopeAttrs, slotValue,];
    }
    // @ts-ignore
    [];
    var __VLS_15 = __VLS_14;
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
