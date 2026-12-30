import { computed, inject, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { disabledClickGuard } from './disabled-click-guard';
import { ghostComboboxContextKey, ghostComboboxListboxId, resolveComboboxHtmlElement, } from './ghost-combobox';
import { invokeAttrHandler } from './invoke-attr-handler';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const __VLS_props = defineProps();
    const { as = 'button', disabled = false } = __VLS_props;
    const injected = inject(ghostComboboxContextKey);
    if (!injected) {
        throw new Error('GhostComboboxTrigger must be used inside GhostCombobox');
    }
    const context = injected;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveComboboxHtmlElement(hostRef.value));
    const isNativeButtonTag = computed(() => as === 'button');
    const isEffectivelyDisabled = computed(() => disabled || context.disabled.value);
    // The trigger is part of the widget for focus departure (GHO-166): moving
    // focus between it and the input must not close the list.
    watch(element, (el) => {
        context.setTriggerElement(el);
    }, { immediate: true, flush: 'post' });
    onUnmounted(() => {
        context.setTriggerElement(null);
    });
    const triggerAttrs = computed(() => {
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'type' && key !== 'onClick' && key !== 'onKeydown') {
                rest[key] = value;
            }
        }
        const open = context.isOpen.value;
        return {
            ...rest,
            ...disabledClickGuard(isEffectivelyDisabled.value),
            type: isNativeButtonTag.value ? (attrs['type'] ?? 'button') : attrs['type'],
            'aria-expanded': String(open),
            'aria-controls': ghostComboboxListboxId(context.contentId.value),
            'data-part': 'trigger',
            'data-state': open ? 'open' : 'closed',
            disabled: isNativeButtonTag.value ? isEffectivelyDisabled.value : undefined,
            'aria-disabled': !isNativeButtonTag.value && isEffectivelyDisabled.value
                ? 'true'
                : undefined,
            // eslint-disable-next-line @typescript-eslint/dot-notation -- fallthrough attrs use an index signature
            class: ['ghost-combobox-trigger', attrs['class']],
        };
    });
    function handleClick(event) {
        if (isEffectivelyDisabled.value) {
            event.preventDefault();
            return;
        }
        invokeAttrHandler(attrs['onClick'], event);
        if (event.defaultPrevented) {
            return;
        }
        context.toggleOpen();
        context.inputElement.value?.focus({ preventScroll: true });
    }
    function handleKeydown(event) {
        if (isEffectivelyDisabled.value) {
            return;
        }
        invokeAttrHandler(attrs['onKeydown'], event);
        if (event.defaultPrevented) {
            return;
        }
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            context.toggleOpen();
            context.inputElement.value?.focus({ preventScroll: true });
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
        __VLS_withDotValue(context, {});
        const __VLS_0 = (as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ 'onKeydown': {} }, ...{ 'onFocusout': {} }, ...{ 'onPointerdown': {} }, ref: "host", ...(__VLS_unwrap(triggerAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            ...{ 'onKeydown': {} },
            ...{ 'onFocusout': {} },
            ...{ 'onPointerdown': {} },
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
        const __VLS_8 = {
            /** @type {typeof __VLS_5.focusout} */
            onFocusout: (context.value.notifyFocusOut),
        };
        void __VLS_8;
        const __VLS_9 = {
            /** @type {typeof __VLS_5.pointerdown} */
            onPointerdown: (context.value.notifyPointerDownInside),
        };
        void __VLS_9;
        var __VLS_10;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_13 = {};
        // @ts-ignore
        [triggerAttrs, context, context,];
        var __VLS_11 = __VLS_10, __VLS_14 = __VLS_13;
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
