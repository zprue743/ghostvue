import { computed, inject, nextTick, onUnmounted, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { usePortalDirection } from './ghost-config-provider';
import GhostPortal from './GhostPortal.vue';
import { ghostSelectContextKey, ghostSelectListboxId, resolveSelectHtmlElement, } from './ghost-select';
import { fitAvailableHeight } from './fit-available-height';
import { getTriggerTabNeighbor } from './get-trigger-tab-neighbor';
import { isImeComposing } from './is-ime-composing';
import { hasFocusableAncestor, keepFocusAfterPress, } from './outside-press-focus';
import { createRegistrationOwner } from './registration-owner';
import { revealInContainer } from './reveal-in-container';
import { useDismissableLayer } from './use-dismissable-layer';
import { useFloatingWithMiddleware } from './use-floating';
import { useFocusScope } from './use-focus-scope';
import { useMenuPresence } from './use-menu-presence';
import { useRovingFocus } from './use-roving-focus';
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
const injected = inject(ghostSelectContextKey);
if (!injected) {
    throw new Error('GhostSelectContent must be used inside GhostSelect');
}
const context = injected;
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const listboxRef = useTemplateRef('listbox');
const isOpen = computed(() => context.isOpen.value);
const presence = useMenuPresence({
    open: () => isOpen.value,
    element: () => resolveSelectHtmlElement(hostRef.value),
    positioned: () => isPositioned.value,
});
const { isPresent, presentElement, openElement: contentElement } = presence;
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
function focusedOption() {
    const active = document.activeElement;
    const listbox = listboxRef.value;
    return active instanceof HTMLElement &&
        active !== listbox &&
        listbox?.contains(active)
        ? active
        : null;
}
// Public hook on the open content, like the available height below (select
// spec, "List size and position amendment"), so an app's own CSS can size the
// list like the theme does.
const triggerWidthProperty = '--ghost-select-trigger-width';
const floating = useFloatingWithMiddleware(() => context.triggerElement.value, presentElement, {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
}, fitAvailableHeight({
    property: '--ghost-select-available-height',
    activeItem: focusedOption,
    onFit(surface, _availableHeight, { reference }) {
        surface.style.setProperty(triggerWidthProperty, `${String(reference.width)}px`);
    },
    onCleanup(surface) {
        surface.style.removeProperty(triggerWidthProperty);
    },
}));
const shouldRestoreFocus = shallowRef(true);
watch(isOpen, (open) => {
    if (open) {
        shouldRestoreFocus.value = true;
    }
});
useDismissableLayer(contentElement, {
    ignore: () => context.triggerElement.value,
    onDismiss: (reason, event) => {
        if (!isOpen.value) {
            return;
        }
        const skipRestore = reason === 'outside-pointer' && hasFocusableAncestor(event.target);
        shouldRestoreFocus.value = !skipRestore;
        context.close();
        if (reason === 'outside-pointer' && !skipRestore) {
            keepFocusAfterPress(() => context.isOpen.value);
        }
        if (skipRestore) {
            void nextTick(() => {
                if (context.isOpen.value) {
                    shouldRestoreFocus.value = true;
                }
            });
        }
    },
});
const isPositioned = computed(() => !context.triggerRegistered.value || floating.isPositioned.value);
const focusTarget = shallowRef(null);
watch([isOpen, contentElement, isPositioned], ([open, el, positioned]) => {
    if (!open || !el) {
        focusTarget.value = null;
        return;
    }
    if (positioned && focusTarget.value !== el) {
        focusTarget.value = el;
        // Focus moves with `preventScroll` to keep the page still, and a list
        // open at mount takes no focus, so bring the option into view here.
        const option = resolveInitialOption();
        if (option) {
            revealInContainer(option, el, 'center');
        }
    }
}, { immediate: true, flush: 'post' });
/*
 * Initial focus when the scope activates, which waits until the content is
 * positioned and visible. The trigger's own deferred focus runs earlier,
 * while the content is still `visibility: hidden`, so a browser ignores it
 * and focus stayed on the trigger, leaving the open list unreachable from
 * the keyboard. Same rule as the trigger: the selected enabled option, else
 * the first (or, after ArrowUp, the last) enabled option in rendered order.
 */
function resolveInitialOption() {
    const listbox = listboxRef.value;
    if (!listbox) {
        return null;
    }
    const focused = focusedOption();
    if (focused) {
        return focused;
    }
    const enabled = [
        ...listbox.querySelectorAll('[role="option"]:not([aria-disabled="true"])'),
    ];
    const selected = enabled.find((option) => option.getAttribute('aria-selected') === 'true');
    return (selected ??
        (context.openFocusFromEnd.value ? enabled.at(-1) : enabled[0]) ??
        null);
}
useFocusScope(focusTarget, {
    trapped: false,
    autoFocus: () => !context.openedAtMount.value,
    restoreFocus: shouldRestoreFocus,
    initialFocus: resolveInitialOption,
});
watch(listboxRef, (el) => {
    context.setContentElement(el);
}, { flush: 'post' });
onUnmounted(() => {
    // Replacement content may already have registered.
    if (owner.release('content')) {
        context.setContentId(null);
        context.setContentElement(null);
    }
});
useRovingFocus(listboxRef, { orientation: 'vertical', loop: true });
/*
 * Arrow keys, Home, End and typeahead also focus with `preventScroll`, so the
 * list follows them here. This listens on the surface, after the listbox's
 * own handlers have moved focus, and not to `focusin`: `End` on the last
 * option moves no focus but must still show it, and a pointer press moves
 * focus but must not move the list, or the release would miss the option.
 */
function onSurfaceKeydown(event) {
    const option = focusedOption();
    const surface = contentElement.value;
    if (option && surface && event.defaultPrevented) {
        revealInContainer(option, surface, 'nearest');
    }
}
/*
 * Tab and Shift+Tab leave the open list for the stop after or before the
 * trigger, as if the list were not there. A portaled list is the last node
 * in the document, so the browser's own Tab from an option left the page and
 * dropped focus on `<body>`. Same rule as the menus' Tab handling.
 */
function closeOnTab(event) {
    shouldRestoreFocus.value = false;
    const trigger = context.triggerElement.value;
    const surface = contentElement.value;
    if (trigger) {
        const next = getTriggerTabNeighbor(trigger, event.shiftKey, surface ? [surface] : [], true);
        event.preventDefault();
        const target = next ?? trigger;
        // No `preventScroll`: the browser's own Tab reveals the stop it moves to,
        // and preventing the event cancels that, so focusing must scroll instead.
        target.focus();
    }
    context.close();
}
function onListboxKeydown(event) {
    // IME-owned keys (see `isImeComposing`) must not close, select, or run
    // typeahead; the input method consumes them.
    if (!isOpen.value || event.defaultPrevented || isImeComposing(event)) {
        return;
    }
    if (event.key === 'Escape') {
        event.preventDefault();
        shouldRestoreFocus.value = false;
        context.close();
        context.triggerElement.value?.focus({ preventScroll: true });
        return;
    }
    if (event.key === 'Tab') {
        closeOnTab(event);
        return;
    }
    // `Space` goes to a typeahead query it can continue, and selects otherwise.
    if (event.key !== 'Enter' && context.handleTypeahead(event)) {
        return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
        const active = document.activeElement;
        if (active instanceof HTMLElement && listboxRef.value?.contains(active)) {
            const value = active.getAttribute('data-value');
            if (value) {
                event.preventDefault();
                const wasEnabled = !context.isOptionDisabled(value);
                context.select(value);
                if (!context.multiple && wasEnabled) {
                    void nextTick(() => {
                        context.triggerElement.value?.focus({ preventScroll: true });
                    });
                }
            }
        }
    }
}
const portalDirection = usePortalDirection(props);
const contentAttrs = computed(() => {
    // Closed content stays mounted, so an exit only delays `hidden`.
    const present = isPresent.value;
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'id' &&
            key !== 'class' &&
            key !== 'style' &&
            key !== 'role' &&
            key !== 'tabindex' &&
            key !== 'hidden') {
            rest[key] = value;
        }
    }
    return {
        ...rest,
        ...portalDirection(),
        id: contentId.value,
        role: attrs['role'] ?? 'presentation',
        // Library class first so consumer class bindings (string, array, object)
        // merge with it instead of being dropped.
        class: ['ghost-select-content', attrs.class],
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
const listboxAttrs = computed(() => ({
    // The trigger's aria-controls names this element, the role="listbox"
    // popup, rather than the presentational positioning wrapper.
    id: ghostSelectListboxId(contentId.value),
    role: 'listbox',
    'aria-multiselectable': context.multiple ? 'true' : undefined,
    tabindex: isOpen.value ? -1 : undefined,
    'aria-hidden': isOpen.value ? undefined : true,
    inert: isOpen.value ? undefined : true,
    'aria-labelledby': context.triggerId.value,
    'data-part': 'listbox',
}));
const portalActive = computed(() => props.portal && isPresent.value);
let __VLS_exposed;
defineExpose({
    get element() {
        return resolveSelectHtmlElement(hostRef.value);
    },
    focus(options) {
        resolveSelectHtmlElement(hostRef.value)?.focus(options);
    },
    blur() {
        resolveSelectHtmlElement(hostRef.value)?.blur();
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
        ...{ 'onKeydown': {} }, ref: "host", ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
    }));
    const __VLS_8 = __VLS_7({
        ...{ 'onKeydown': {} },
        ref: "host",
        ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    const __VLS_12 = {
        /** @type {typeof __VLS_11.keydown} */
        onKeydown: (onSurfaceKeydown),
    };
    void __VLS_12;
    var __VLS_13;
    var __VLS_9;
    var __VLS_10;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_9.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ onKeydown: (onListboxKeydown) },
        ref: "listbox",
        ...(__VLS_unwrap(listboxAttrs, {})),
    });
    var __VLS_16 = {};
    // @ts-ignore
    [portalTo, portalActive, as, contentAttrs, consumerScopeAttrs, listboxAttrs,];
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
