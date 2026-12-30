import { computed, inject, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { disabledClickGuard } from './disabled-click-guard';
import { ghostPopoverContextKey, resolvePopoverHtmlElement, } from './ghost-popover';
import { invokeAttrHandler } from './invoke-attr-handler';
import { createRegistrationOwner } from './registration-owner';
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
    disabled = false, } = __VLS_props;
    const injected = inject(ghostPopoverContextKey);
    if (!injected) {
        throw new Error('GhostPopoverTrigger must be used inside GhostPopover');
    }
    const context = injected;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolvePopoverHtmlElement(hostRef.value));
    const isNativeButtonTag = computed(() => as === 'button');
    const isComponentHost = computed(() => typeof as !== 'string');
    const triggerId = computed(() => {
        const custom = attrs['id'];
        return typeof custom === 'string' && custom.length > 0
            ? custom
            : context.defaultTriggerId.value;
    });
    const owner = createRegistrationOwner(context);
    owner.claim('trigger');
    context.setTriggerRegistered(true);
    watch(triggerId, (id) => {
        context.setTriggerId(id === context.defaultTriggerId.value ? null : id);
    }, { immediate: true });
    watch(element, (el) => {
        context.setTriggerElement(el);
    }, { immediate: true, flush: 'post' });
    onUnmounted(() => {
        // A replacement trigger may already have registered.
        if (owner.release('trigger')) {
            context.setTriggerElement(null);
            context.setTriggerId(null);
            context.setTriggerRegistered(false);
        }
    });
    const triggerAttrs = computed(() => {
        // `tabindex` stays in `rest`, so every host keeps a given one.
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'id' &&
                key !== 'type' &&
                key !== 'role' &&
                key !== 'onClick' &&
                key !== 'onKeydown') {
                rest[key] = value;
            }
        }
        const customType = attrs['type'];
        const customRole = attrs['role'];
        const customTabindex = attrs['tabindex'];
        const base = {
            ...rest,
            ...disabledClickGuard(disabled),
            id: triggerId.value,
            'aria-haspopup': 'dialog',
            'aria-expanded': String(context.isOpen.value),
            'aria-controls': context.contentId.value,
            'data-part': 'trigger',
            'data-state': context.isOpen.value ? 'open' : 'closed',
        };
        if (isNativeButtonTag.value) {
            base['type'] = customType ?? 'button';
            base['disabled'] = disabled;
        }
        else if (isComponentHost.value) {
            base['disabled'] = disabled;
            if (customType !== undefined) {
                base['type'] = customType;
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
    function handleClick(event) {
        if (disabled) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }
        invokeAttrHandler(attrs['onClick'], event);
        if (event.defaultPrevented) {
            return;
        }
        // Ensure the trigger owns focus right before opening so useFocusScope
        // always captures the trigger as previouslyFocused (even on WebKit or
        // synthetic clicks that do not focus buttons automatically).
        if (!context.isOpen.value &&
            element.value &&
            document.activeElement !== element.value) {
            element.value.focus({ preventScroll: true });
        }
        context.toggle();
    }
    function handleKeydown(event) {
        if (!disabled) {
            invokeAttrHandler(attrs['onKeydown'], event);
        }
        if (event.key !== 'Enter' && event.key !== ' ') {
            return;
        }
        if (disabled) {
            event.preventDefault();
            return;
        }
        if (event.defaultPrevented) {
            return;
        }
        const el = element.value;
        if (el instanceof HTMLButtonElement) {
            return;
        }
        if (event.key === 'Enter' &&
            el instanceof HTMLAnchorElement &&
            el.hasAttribute('href')) {
            return;
        }
        event.preventDefault();
        context.toggle();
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
            ...{ 'onClick': {} }, ...{ 'onKeydown': {} }, ref: "host", ...(__VLS_unwrap(triggerAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            ...{ 'onKeydown': {} },
            ref: "host",
            ...(__VLS_unwrap(triggerAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (handleClick),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.keydown} */
            onKeydown: (handleKeydown),
        };
        void __VLS_7;
        var __VLS_8;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_10 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_11 = {};
        // @ts-ignore
        [triggerAttrs,];
        var __VLS_9 = __VLS_8, __VLS_12 = __VLS_11;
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
