import { computed, inject, nextTick, onBeforeUnmount, useAttrs, useTemplateRef, watch, } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { fitAvailableHeight } from './fit-available-height';
import { usePortalDirection } from './ghost-config-provider';
import { ghostTimePickerContextKey, } from './ghost-time-picker';
import GhostPortal from './GhostPortal.vue';
import { invokeAttrHandler } from './invoke-attr-handler';
import { revealInContainer } from './reveal-in-container';
import { timePickerOptionId } from './time-picker-value';
import { useDismissableLayer } from './use-dismissable-layer';
import { useFloatingWithMiddleware } from './use-floating';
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
const injected = inject(ghostTimePickerContextKey);
if (!injected) {
    throw new Error('GhostTimePickerContent must be used inside GhostTimePicker');
}
const context = injected;
// In setup: the input renders first, so the server sends it as a plain input,
// and it becomes a combobox on hydration.
onBeforeUnmount(context.registerContent());
const attrs = useAttrs();
const element = useTemplateRef('element');
const isOpen = context.isOpen;
function optionId(option) {
    return timePickerOptionId(context.contentId.value, option);
}
function findOptionElement(surface, option) {
    return option
        ? surface.querySelector(`#${CSS.escape(optionId(option))}`)
        : null;
}
const floating = useFloatingWithMiddleware(() => context.inputElement.value, element, {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
}, fitAvailableHeight({
    property: '--ghost-time-picker-available-height',
    activeItem: (surface) => findOptionElement(surface, context.nearestOption.value),
}));
const isPositioned = computed(() => !context.inputElement.value || floating.isPositioned.value);
function revealNearest(align) {
    const surface = element.value;
    const option = surface && findOptionElement(surface, context.nearestOption.value);
    if (option)
        revealInContainer(option, surface, align);
}
// The list opens at the text's time and then follows typing and the arrow
// keys, because nothing scrolls it for `aria-activedescendant`.
watch(isPositioned, (positioned) => {
    if (positioned)
        revealNearest('center');
}, { immediate: true, flush: 'post' });
watch(() => context.nearestOption.value?.text, () => {
    if (isPositioned.value)
        revealNearest('nearest');
}, { flush: 'post' });
useDismissableLayer(element, {
    ignore: () => [context.inputElement.value, context.triggerElement.value],
    onDismiss: context.close,
});
watch(element, (surface) => {
    context.contentElement.value = surface;
}, { flush: 'post' });
onBeforeUnmount(() => {
    context.contentElement.value = null;
});
const OWN_ATTRS = new Set(['class', 'onMousedown', 'style']);
const portalDirection = usePortalDirection(props);
// Called from the template, because `attrs` is not reactive in a computed.
function hostAttrs() {
    const rest = Object.fromEntries(Object.entries(attrs).filter(([key]) => !OWN_ATTRS.has(key)));
    return {
        ...rest,
        ...portalDirection(),
        'data-part': 'content',
        'data-state': 'open',
        'data-placement': floating.placement.value,
        style: [
            {
                position: floating.strategy.value,
                left: `${String(floating.x.value)}px`,
                top: `${String(floating.y.value)}px`,
                visibility: isPositioned.value ? undefined : 'hidden',
            },
            attrs.style,
        ],
    };
}
function optionState(option) {
    if (option.disabled)
        return 'disabled';
    return option.selected ? 'checked' : undefined;
}
/** Focus stays in the input while the list is pressed or scrolled. */
function handleMousedown(event) {
    invokeAttrHandler(attrs['onMousedown'], event);
    event.preventDefault();
}
async function handleOptionClick(option) {
    if (option.disabled)
        return;
    context.selectOption(option);
    await nextTick();
    context.inputElement.value?.focus({ preventScroll: true });
}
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
// The portal does not pass on the consumer's scope ID. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs();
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
    __VLS_withDotValue(isOpen, {});
    __VLS_withDotValue(attrs, {});
    __VLS_withDotValue(context, {});
    const __VLS_0 = GhostPortal || GhostPortal;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        to: (__VLS_ctx.portalTo), disabled: (!__VLS_ctx.portal || !isOpen.value),
    }));
    const __VLS_2 = __VLS_1({
        to: (__VLS_ctx.portalTo),
        disabled: (!__VLS_ctx.portal || !isOpen.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    if (isOpen.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ onMousedown: (handleMousedown) },
            ref: "element",
            ...({ ...hostAttrs(), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
            ...{ class: (['ghost-time-picker-content', attrs.value['class']]) },
        });
        /** @type {__VLS_StyleScopedClasses['ghost-time-picker-content']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            id: (context.value.contentId.value),
            role: "listbox",
            'aria-label': (context.value.messages.value.list),
            'data-part': "listbox",
        });
        const __VLS_6 = __VLS_tryAsConstant((context.value.options.value));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!(isOpen.value))
                            throw 0;
                        return (handleOptionClick(option));
                        // @ts-ignore
                        [portalTo, portal, isOpen, isOpen, consumerScopeAttrs, attrs, context, context, context,];
                    } },
                id: (optionId(option)),
                key: (optionId(option)),
                role: "option",
                'aria-selected': (option.selected),
                'aria-disabled': (option.disabled || undefined),
                'data-part': "option",
                'data-state': (optionState(option)),
                'data-highlighted': (option === context.value.highlightedOption.value ? '' : undefined),
            });
            const __VLS_8 = __VLS_asFunctionalSlot(__VLS_slots.option);
            __VLS_8({
                ...(option),
            });
            (option.text);
            // @ts-ignore
            [context,];
        }
    }
    // @ts-ignore
    [];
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
