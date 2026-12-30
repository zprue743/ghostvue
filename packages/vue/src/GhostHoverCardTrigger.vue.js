import { computed, inject, onBeforeUnmount, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostHoverCardContextKey, resolveHoverCardHtmlElement, } from './ghost-hover-card';
import { isNativeLinkHost, isRenderedLink } from './hover-trigger-host';
import { invokeAttrHandler } from './invoke-attr-handler';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { as = 'button', 
    // Vue already casts an absent Boolean prop to `false`; the default keeps it
    // in the manifest and docs API table.
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment
    disabled = false, 
    // Explicit, because `vue/require-default-prop` asks for one.
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment
    triggerValue = undefined, } = __VLS_props;
    const injected = inject(ghostHoverCardContextKey);
    if (!injected) {
        throw new Error('GhostHoverCardTrigger must be used inside GhostHoverCard');
    }
    const context = injected;
    // Read once: a trigger does not change between sharing and being the only one.
    const shared = triggerValue === undefined ? undefined : context.sharedTriggers;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveHoverCardHtmlElement(hostRef.value));
    const isNativeButtonTag = computed(() => as === 'button');
    const isComponentHost = computed(() => typeof as !== 'string');
    const isLinkHost = computed(() => isNativeLinkHost(as, attrs['href']));
    const defaultTriggerId = shared
        ? useGhostId('ghost-hover-card-trigger')
        : context.defaultTriggerId;
    const triggerId = computed(() => {
        const custom = attrs['id'];
        return typeof custom === 'string' && custom.length > 0
            ? custom
            : defaultTriggerId.value;
    });
    const sharedTrigger = {
        id: triggerId,
        element,
        value: () => triggerValue,
    };
    if (shared) {
        shared.register(sharedTrigger);
        watch(() => disabled, (isDisabled) => {
            if (isDisabled)
                shared.release(sharedTrigger);
        });
        // Before the host leaves the document, so the card closes in the same flush.
        onBeforeUnmount(() => {
            shared.unregister(sharedTrigger);
        });
    }
    else {
        context.setTriggerRegistered(true);
        watch(triggerId, (id) => {
            context.setTriggerId(id === context.defaultTriggerId.value ? null : id);
        }, { immediate: true });
        watch(element, (el) => {
            context.setTriggerElement(el);
        }, { immediate: true, flush: 'post' });
        onUnmounted(() => {
            context.setTriggerElement(null);
            // Also forgets the id, unless a replacement trigger has registered.
            context.setTriggerRegistered(false);
        });
    }
    // A computed of its own, so that a move re-renders two triggers and not all.
    const isActive = computed(() => context.isOpen.value &&
        (shared === undefined || shared.activeTrigger.value === sharedTrigger));
    // A disabled root opens nothing, so its triggers announce no popup.
    const hasPopup = computed(() => context.isOpen.value || !context.sharedTriggers?.isDisabled());
    const triggerAttrs = computed(() => {
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'id' &&
                key !== 'type' &&
                key !== 'role' &&
                key !== 'tabindex' &&
                key !== 'onPointerenter' &&
                key !== 'onPointerleave' &&
                key !== 'onFocusin' &&
                key !== 'onFocusout') {
                rest[key] = value;
            }
        }
        const customType = attrs['type'];
        const customRole = attrs['role'];
        const customTabindex = attrs['tabindex'];
        const base = {
            ...rest,
            id: triggerId.value,
            'data-part': 'trigger',
            'data-state': isActive.value ? 'open' : 'closed',
        };
        if (hasPopup.value) {
            base['aria-haspopup'] = 'dialog';
            base['aria-expanded'] = String(isActive.value);
            if (!shared || isActive.value) {
                base['aria-controls'] = context.contentId.value;
            }
        }
        if (isNativeButtonTag.value) {
            base['type'] = customType ?? 'button';
            base['disabled'] = disabled;
            if (customTabindex !== undefined) {
                base['tabindex'] = customTabindex;
            }
        }
        else if (isComponentHost.value) {
            base['disabled'] = disabled;
            if (customType !== undefined) {
                base['type'] = customType;
            }
            if (customTabindex !== undefined) {
                base['tabindex'] = customTabindex;
            }
        }
        else if (isLinkHost.value) {
            // No `aria-disabled` either: a disabled trigger only stops the card,
            // and the link still navigates.
            if (customRole !== undefined) {
                base['role'] = customRole;
            }
            if (customTabindex !== undefined) {
                base['tabindex'] = customTabindex;
            }
        }
        else {
            base['role'] = customRole ?? 'button';
            base['tabindex'] = customTabindex ?? (disabled ? undefined : 0);
            if (disabled) {
                base['aria-disabled'] = 'true';
            }
        }
        return base;
    });
    // Input of the last press on the trigger. Not reactive: only `focusin` reads it.
    let lastPressType = '';
    function handlePointerDown(event) {
        lastPressType = event.pointerType;
    }
    /**
     * Whether a tap put this focus on a link. The tap already followed the link, so
     * a card would open over the view the person has just moved to. Keyboard focus
     * matches `:focus-visible`, however long ago the tap was.
     */
    function isLinkTapFocus() {
        return ((lastPressType === 'touch' || lastPressType === 'pen') &&
            isRenderedLink(element.value) &&
            element.value?.matches(':focus-visible') === false);
    }
    function handlePointerEnter(event) {
        if (disabled) {
            return;
        }
        invokeAttrHandler(attrs['onPointerenter'], event);
        if (event.defaultPrevented) {
            return;
        }
        // A finger on a link is a tap, not hover, even when it outlasts `openDelay`.
        // A pen can hover, so it counts like a mouse.
        if (event.pointerType === 'touch' && isRenderedLink(element.value)) {
            return;
        }
        if (shared) {
            shared.pointerEnter(sharedTrigger);
        }
        else {
            context.notifyTriggerPointerEnter();
        }
    }
    function handlePointerLeave(event) {
        invokeAttrHandler(attrs['onPointerleave'], event);
        if (event.defaultPrevented) {
            return;
        }
        if (shared) {
            shared.pointerLeave(sharedTrigger);
        }
        else {
            context.notifyTriggerPointerLeave();
        }
    }
    function handleFocusIn(event) {
        if (disabled) {
            return;
        }
        invokeAttrHandler(attrs['onFocusin'], event);
        if (event.defaultPrevented) {
            return;
        }
        if (isLinkTapFocus()) {
            // Focus that came out of the card canceled its close, because the trigger
            // normally holds the card. This one does not, so report plain leaving.
            context.notifyContentFocusOut(null);
            return;
        }
        if (shared) {
            shared.focusIn(sharedTrigger, event.relatedTarget);
        }
        else {
            context.notifyTriggerFocusIn();
        }
    }
    function handleFocusOut(event) {
        invokeAttrHandler(attrs['onFocusout'], event);
        if (event.defaultPrevented) {
            return;
        }
        if (event.relatedTarget instanceof Node &&
            element.value?.contains(event.relatedTarget)) {
            return;
        }
        if (shared) {
            shared.focusOut(sharedTrigger, event.relatedTarget);
        }
        else {
            context.notifyTriggerFocusOut(event.relatedTarget);
        }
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
        const __VLS_0 = (as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onPointerenter': {} }, ...{ 'onPointerleave': {} }, ...{ 'onPointerdown': {} }, ...{ 'onFocusin': {} }, ...{ 'onFocusout': {} }, ref: "host", ...(__VLS_unwrap(triggerAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onPointerenter': {} },
            ...{ 'onPointerleave': {} },
            ...{ 'onPointerdown': {} },
            ...{ 'onFocusin': {} },
            ...{ 'onFocusout': {} },
            ref: "host",
            ...(__VLS_unwrap(triggerAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.pointerenter} */
            onPointerenter: (handlePointerEnter),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.pointerleave} */
            onPointerleave: (handlePointerLeave),
        };
        void __VLS_7;
        const __VLS_8 = {
            /** @type {typeof __VLS_5.pointerdown} */
            onPointerdown: (handlePointerDown),
        };
        void __VLS_8;
        const __VLS_9 = {
            /** @type {typeof __VLS_5.focusin} */
            onFocusin: (handleFocusIn),
        };
        void __VLS_9;
        const __VLS_10 = {
            /** @type {typeof __VLS_5.focusout} */
            onFocusout: (handleFocusOut),
        };
        void __VLS_10;
        var __VLS_11;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_14 = {};
        // @ts-ignore
        [triggerAttrs,];
        var __VLS_12 = __VLS_11, __VLS_15 = __VLS_14;
        // @ts-ignore
        [];
        return {
            __VLS_Slots: {},
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
