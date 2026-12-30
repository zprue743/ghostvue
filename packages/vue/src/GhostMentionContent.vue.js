import { computed, inject, onBeforeUnmount, useAttrs, useTemplateRef, watch, } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { fitAvailableHeight } from './fit-available-height';
import { usePortalDirection } from './ghost-config-provider';
import { ghostMentionContextKey, } from './ghost-mention';
import GhostPortal from './GhostPortal.vue';
import { textFieldCharacterRect } from './text-field-character-rect';
import { useDismissableLayer } from './use-dismissable-layer';
import { useFloatingWithMiddleware } from './use-floating';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    placement: 'bottom-start',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostMentionContextKey);
if (!injected) {
    throw new Error('GhostMentionContent must be used inside GhostMention');
}
const context = injected;
const { field, match, open } = context;
const attrs = useAttrs();
const host = useTemplateRef('host');
const listboxId = useGhostId('ghost-mention-listbox');
watch(listboxId, (id) => {
    context.listboxId.value = id;
}, { immediate: true });
watch(host, (element) => {
    context.surface.value = element;
}, { flush: 'post' });
onBeforeUnmount(() => {
    if (context.surface.value === host.value) {
        context.surface.value = null;
    }
});
const triggerPosition = computed(() => match.value?.start);
// Stays the same object while the query changes, so the list keeps its place
// until the next position is known.
const anchor = computed(() => {
    const element = field.value;
    const start = triggerPosition.value;
    return element && start !== undefined
        ? {
            contextElement: element,
            getBoundingClientRect: () => textFieldCharacterRect(element, start),
        }
        : null;
});
const surface = computed(() => (open.value ? host.value : null));
const floating = useFloatingWithMiddleware(anchor, surface, {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
}, fitAvailableHeight({
    property: '--ghost-mention-available-height',
    activeItem: () => context.highlighted.value?.element() ?? null,
}));
function updatePosition() {
    void floating.update();
}
// A longer query can wrap to the next line.
watch(match, updatePosition, { flush: 'post' });
// `useFloating` follows the ancestors of the field, but not its own text.
watch([field, open], ([element, isOpen], _previous, onCleanup) => {
    if (!element || !isOpen) {
        return;
    }
    element.addEventListener('scroll', updatePosition, { passive: true });
    onCleanup(() => {
        element.removeEventListener('scroll', updatePosition);
    });
});
useDismissableLayer(surface, {
    ignore: field,
    // The field handles `Escape`, and leaves it alone with a modifier key.
    disableEscape: true,
    onDismiss: context.hide,
});
/*
 * An open list without options is not a listbox: it must own options (axe
 * aria-required-children). `aria-busy` lets an empty one stand while loading.
 */
const isListbox = computed(() => context.loading.value || context.options.size > 0);
// Called during render, because attributes are not reactive in a computed.
function surfaceAttrs() {
    return {
        ...attrs,
        ...portalDirection(),
        class: ['ghost-mention-content', attrs.class],
        'data-part': 'content',
        'data-state': open.value ? 'open' : 'closed',
        'data-placement': open.value ? floating.placement.value : undefined,
        hidden: open.value ? undefined : true,
        style: open.value
            ? [
                {
                    position: floating.strategy.value,
                    left: `${String(floating.x.value)}px`,
                    top: `${String(floating.y.value)}px`,
                    ...(floating.isPositioned.value ? {} : { visibility: 'hidden' }),
                },
                attrs.style,
            ]
            : attrs.style,
    };
}
const consumerScopeAttrs = useConsumerScopeAttrs();
const portalDirection = usePortalDirection(props);
let __VLS_exposed;
defineExpose({
    get element() {
        return host.value;
    },
});
const __VLS_defaults = {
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
    __VLS_withDotValue(match, {});
    __VLS_withDotValue(isListbox, {});
    __VLS_withDotValue(context, {});
    if (match.value) {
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
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ onMousedown: () => { } },
            ref: "host",
            ...({ ...surfaceAttrs(), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            id: (__VLS_unwrap(listboxId, {})),
            role: (isListbox.value ? 'listbox' : undefined),
            'aria-label': (isListbox.value ? context.value.listLabel.value : undefined),
            'aria-busy': (context.value.loading.value || undefined),
            'data-part': "listbox",
        });
        const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_7({});
        // @ts-ignore
        [match, portalTo, portal, consumerScopeAttrs, listboxId, isListbox, isListbox, context, context,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
