import { computed, inject, nextTick, onUnmounted, provide, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { ComboboxHeldSlot, comboboxListExitingKey } from './combobox-held-slot';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { usePortalDirection } from './ghost-config-provider';
import GhostPortal from './GhostPortal.vue';
import { ghostComboboxContextKey, ghostComboboxListboxId, resolveComboboxHtmlElement, } from './ghost-combobox';
import { fitAvailableHeight } from './fit-available-height';
import { isFocusable } from './get-tabbable-elements';
import { createRegistrationOwner } from './registration-owner';
import { revealInContainer } from './reveal-in-container';
import { useDismissableLayer } from './use-dismissable-layer';
import { useFloatingWithMiddleware } from './use-floating';
import { useFocusScope } from './use-focus-scope';
import { useMenuPresence } from './use-menu-presence';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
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
const injected = inject(ghostComboboxContextKey);
if (!injected) {
    throw new Error('GhostComboboxContent must be used inside GhostCombobox');
}
const context = injected;
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const listboxRef = useTemplateRef('listbox');
const isOpen = computed(() => context.isOpen.value);
const presence = useMenuPresence({
    open: () => isOpen.value,
    element: () => resolveComboboxHtmlElement(hostRef.value),
    positioned: () => isPositioned.value,
});
const { isPresent, presentElement, openElement: contentElement } = presence;
provide(comboboxListExitingKey, () => isPresent.value && !isOpen.value);
const contentId = computed(() => {
    const custom = attrs['id'];
    return typeof custom === 'string' && custom.length > 0
        ? custom
        : context.defaultContentId.value;
});
const owner = createRegistrationOwner(context);
owner.claim('content');
watch(contentId, (id) => {
    context.setContentId(id === context.defaultContentId.value ? null : id);
}, { immediate: true });
/** The option Enter would pick. DOM focus stays in the input. */
function activeOption(surface) {
    const id = context.activeDescendantId.value;
    return id ? surface.querySelector(`#${CSS.escape(id)}`) : null;
}
// Public hook on the open content, like the available height below (combobox
// spec, "List width"), so an app's own CSS can size the list like the theme
// does.
const inputWidthProperty = '--ghost-combobox-input-width';
const floating = useFloatingWithMiddleware(() => context.inputElement.value, presentElement, {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
}, fitAvailableHeight({
    property: '--ghost-combobox-available-height',
    activeItem: activeOption,
    onFit(surface, _availableHeight, { reference }) {
        surface.style.setProperty(inputWidthProperty, `${String(reference.width)}px`);
    },
    onCleanup(surface) {
        surface.style.removeProperty(inputWidthProperty);
    },
}));
/*
 * Nothing scrolls the list for `aria-activedescendant`, so it follows the
 * input's keys here, after the input has moved the active option. It must not
 * follow the option itself: hovering one that is half clipped activates it,
 * and the list would move under the pointer.
 */
function onInputKeydown(event) {
    const surface = contentElement.value;
    const option = surface && activeOption(surface);
    if (option && event.defaultPrevented) {
        revealInContainer(option, surface, 'nearest');
    }
}
watch(() => context.inputElement.value, (input, _previous, onCleanup) => {
    input?.addEventListener('keydown', onInputKeydown);
    onCleanup(() => {
        input?.removeEventListener('keydown', onInputKeydown);
    });
}, { immediate: true, flush: 'post' });
const shouldRestoreFocus = shallowRef(true);
/** Whether `target`, or an ancestor inside `root`, can take focus. */
function hasFocusableAncestor(target, root = document.body) {
    let current = target instanceof Element
        ? target
        : target instanceof Node
            ? target.parentElement
            : null;
    while (current && current !== document.body && root.contains(current)) {
        if (current instanceof HTMLElement && isFocusable(current)) {
            return true;
        }
        current = current.parentElement;
    }
    return false;
}
/**
 * Pressing a non-focusable part of the open content (padding, a group label,
 * an empty message) would otherwise move focus to `body` or to a focusable
 * page ancestor such as a `tabindex="-1"` landmark. Focus then sits outside
 * the widget, so a later Tab or programmatic focus elsewhere never reaches
 * the widget's `focusout` and the list would stay open (GHO-166). Keeping
 * focus on the input also matches the APG pattern, where the listbox never
 * takes focus. Presses on focusable content descendants (options, consumer
 * buttons) keep their default so pointer selection is unchanged.
 */
function handleContentMouseDown(event) {
    const root = context.contentElement.value;
    if (!root || !hasFocusableAncestor(event.target, root)) {
        event.preventDefault();
    }
}
useDismissableLayer(contentElement, {
    ignore: () => [context.inputElement.value, context.contentElement.value].filter(Boolean),
    onDismiss: (reason, event) => {
        if (!isOpen.value) {
            return;
        }
        const skipRestore = reason === 'outside-pointer' && hasFocusableAncestor(event.target);
        shouldRestoreFocus.value = !skipRestore;
        context.close();
        if (skipRestore) {
            void nextTick(() => {
                if (context.isOpen.value) {
                    shouldRestoreFocus.value = true;
                }
            });
        }
    },
});
const isPositioned = computed(() => !context.inputRegistered.value || floating.isPositioned.value);
const focusTarget = shallowRef(null);
watch([isOpen, contentElement, isPositioned], ([open, el, positioned]) => {
    if (!open || !el) {
        focusTarget.value = null;
        return;
    }
    if (positioned && focusTarget.value !== el) {
        focusTarget.value = el;
        // The key that opened the list may already have moved to an option.
        const option = activeOption(el);
        if (option)
            revealInContainer(option, el, 'center');
    }
}, { immediate: true, flush: 'post' });
useFocusScope(focusTarget, {
    trapped: false,
    autoFocus: false,
    // Focus departure (GHO-166) closes without restoring: focus stays where the
    // user or the page moved it.
    restoreFocus: () => shouldRestoreFocus.value && !context.focusRestoreSuppressed.value,
});
watch([() => resolveComboboxHtmlElement(hostRef.value), listboxRef], ([el, listbox]) => {
    context.setContentElement(el);
    context.setListboxElement(listbox);
}, { flush: 'post' });
onUnmounted(() => {
    // Replacement content may already have registered.
    if (owner.release('content')) {
        context.setContentId(null);
        context.setContentElement(null);
        context.setListboxElement(null);
    }
});
const portalDirection = usePortalDirection(props);
const contentAttrs = computed(() => {
    // Closed content stays mounted, so an exit only delays `hidden`.
    const present = isPresent.value;
    return {
        ...attrs,
        ...portalDirection(),
        id: contentId.value,
        role: attrs['role'] ?? 'presentation',
        // Library class first so consumer class bindings (string, array, object)
        // merge with it instead of being dropped.
        class: ['ghost-combobox-content', attrs.class],
        'data-part': 'content',
        'data-state': presence.dataState.value,
        'data-placement': present ? floating.placement.value : undefined,
        hidden: present ? undefined : true,
        ...presence.exitAttrs.value,
        style: present
            ? [
                {
                    position: floating.strategy.value,
                    left: `${String(floating.x.value)}px`,
                    top: `${String(floating.y.value)}px`,
                    ...(isPositioned.value ? {} : { visibility: 'hidden' }),
                },
                attrs.style,
                presence.exitStyle.value,
            ]
            : attrs.style,
    };
});
/*
 * An open list with nothing to choose from (not loading, no registered
 * options) is not presented as a listbox: a listbox must own options or
 * groups (axe aria-required-children), and the empty slot's message is not
 * an option. The element keeps its id, so `aria-controls` still names the
 * popup, and the root live region announces the empty result. While loading,
 * `aria-busy` lets an empty listbox stand.
 */
const presentsListbox = computed(() => !isOpen.value || context.loading.value || context.optionCount.value > 0);
const listboxAttrs = computed(() => ({
    // The input's and trigger's aria-controls name this element, the
    // role="listbox" popup, rather than the presentational positioning wrapper.
    id: ghostComboboxListboxId(contentId.value),
    role: presentsListbox.value ? 'listbox' : undefined,
    'aria-labelledby': presentsListbox.value ? context.inputId.value : undefined,
    'aria-busy': context.loading.value ? true : undefined,
    'aria-hidden': isOpen.value ? undefined : true,
    inert: isOpen.value ? undefined : true,
    'data-part': 'listbox',
}));
const portalActive = computed(() => props.portal && isPresent.value);
let __VLS_exposed;
defineExpose({
    get element() {
        return resolveComboboxHtmlElement(hostRef.value);
    },
    focus(options) {
        resolveComboboxHtmlElement(hostRef.value)?.focus(options);
    },
    blur() {
        resolveComboboxHtmlElement(hostRef.value)?.blur();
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
    __VLS_withDotValue(portalActive, {});
    __VLS_withDotValue(context, {});
    const __VLS_0 = GhostPortal || GhostPortal;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        to: (__VLS_ctx.portalTo), disabled: (!portalActive.value),
    }));
    const __VLS_2 = __VLS_1({
        to: (__VLS_ctx.portalTo),
        disabled: (!portalActive.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ 'onFocusout': {} }, ...{ 'onPointerdown': {} }, ...{ 'onMousedown': {} }, ref: "host", ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
    }));
    const __VLS_8 = __VLS_7({
        ...{ 'onFocusout': {} },
        ...{ 'onPointerdown': {} },
        ...{ 'onMousedown': {} },
        ref: "host",
        ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    const __VLS_12 = {
        /** @type {typeof __VLS_11.focusout} */
        onFocusout: (context.value.notifyFocusOut),
    };
    void __VLS_12;
    const __VLS_13 = {
        /** @type {typeof __VLS_11.pointerdown} */
        onPointerdown: (context.value.notifyPointerDownInside),
    };
    void __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_11.mousedown} */
        onMousedown: (handleContentMouseDown),
    };
    void __VLS_14;
    var __VLS_15;
    var __VLS_9;
    var __VLS_10;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_9.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "listbox",
        ...(__VLS_unwrap(listboxAttrs, {})),
    });
    let __VLS_18;
    /** @ts-ignore @type { | typeof ComboboxHeldSlot | typeof ComboboxHeldSlot} */
    ComboboxHeldSlot;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    var __VLS_24 = {};
    // @ts-ignore
    [portalTo, portalActive, as, contentAttrs, consumerScopeAttrs, context, context, listboxAttrs,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    var __VLS_16 = __VLS_15, __VLS_25 = __VLS_24;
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
