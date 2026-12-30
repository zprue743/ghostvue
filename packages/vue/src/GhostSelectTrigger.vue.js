import { computed, inject, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { disabledClickGuard } from './disabled-click-guard';
import { ghostSelectContextKey, ghostSelectListboxId, resolveSelectHtmlElement, } from './ghost-select';
import { invokeAttrHandler } from './invoke-attr-handler';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const __VLS_props = defineProps();
    const { as = 'button', disabled = false } = __VLS_props;
    const injected = inject(ghostSelectContextKey);
    if (!injected) {
        throw new Error('GhostSelectTrigger must be used inside GhostSelect');
    }
    const context = injected;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveSelectHtmlElement(hostRef.value));
    const isNativeButtonTag = computed(() => as === 'button');
    const isComponentHost = computed(() => typeof as !== 'string');
    const isEffectivelyDisabled = computed(() => disabled || context.disabled.value);
    const triggerId = computed(() => {
        const custom = attrs['id'];
        return typeof custom === 'string' && custom.length > 0
            ? custom
            : context.defaultTriggerId.value;
    });
    context.setTriggerRegistered(true);
    watch(triggerId, (id) => {
        context.setTriggerId(id === context.defaultTriggerId.value ? null : id);
    }, { immediate: true });
    watch(element, (el) => {
        context.setTriggerElement(el);
    }, { immediate: true, flush: 'post' });
    onUnmounted(() => {
        context.setTriggerElement(null);
        context.setTriggerId(null);
        context.setTriggerRegistered(false);
    });
    function openWithFocus(preferEnd = false) {
        if (isEffectivelyDisabled.value || context.isOpen.value) {
            return;
        }
        context.openFocusFromEnd.value = preferEnd;
        context.open();
        // Focuses at once where the list is already laid out; in a browser the
        // content is still unpositioned (visibility: hidden) here, so it takes
        // initial focus from the same rule when its focus scope activates.
        void Promise.resolve().then(() => {
            if (context.multiple) {
                const firstSelected = context.contentElement.value?.querySelector('[role="option"][aria-selected="true"]:not([aria-disabled="true"])');
                if (firstSelected) {
                    firstSelected.focus({ preventScroll: true });
                    return;
                }
            }
            else {
                const selected = context.selectedValue.value;
                if (selected && !context.isOptionDisabled(selected)) {
                    context.focusOptionByValue(selected);
                    return;
                }
            }
            context.focusFirstEnabledOption(preferEnd);
        });
    }
    // Booleans arrive as `true` from GhostFieldControl or as strings from
    // templates (`aria-invalid="true"`); `false`/`"false"` mean unset.
    function isAriaTrue(value) {
        return value === true || value === 'true' || value === '';
    }
    const triggerAttrs = computed(() => {
        // `tabindex` stays in `rest`, so every host keeps a given one.
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'id' &&
                key !== 'type' &&
                key !== 'role' &&
                key !== 'onClick' &&
                key !== 'onKeydown' &&
                key !== 'invalid' &&
                key !== 'required' &&
                key !== 'aria-invalid' &&
                key !== 'aria-required') {
                rest[key] = value;
            }
        }
        /*
         * GhostFieldControl slot props spread onto the trigger carry field state as
         * `invalid`, `required`, and `aria-invalid`. The root's own flags and the
         * field's are combined so neither side can clear the other; the raw
         * `invalid`/`required` keys are consumed here because neither is a valid
         * attribute on the combobox host (native submit validation lives on the
         * root's hidden input).
         */
        const invalid = context.invalid.value ||
            isAriaTrue(attrs['invalid']) ||
            isAriaTrue(attrs['aria-invalid']);
        const required = context.required.value ||
            isAriaTrue(attrs['required']) ||
            isAriaTrue(attrs['aria-required']);
        const base = {
            ...rest,
            ...disabledClickGuard(isEffectivelyDisabled.value),
            id: triggerId.value,
            role: 'combobox',
            'aria-haspopup': 'listbox',
            'aria-expanded': String(context.isOpen.value),
            'aria-controls': ghostSelectListboxId(context.contentId.value),
            'aria-invalid': invalid ? 'true' : undefined,
            'aria-required': required ? 'true' : undefined,
            'data-part': 'trigger',
            'data-state': context.isOpen.value ? 'open' : 'closed',
        };
        if (isNativeButtonTag.value) {
            base['type'] = attrs['type'] ?? 'button';
            base['disabled'] = isEffectivelyDisabled.value;
        }
        else if (isComponentHost.value) {
            base['disabled'] = isEffectivelyDisabled.value;
            if (attrs['type'] !== undefined) {
                base['type'] = attrs['type'];
            }
        }
        else {
            base['role'] = attrs['role'] ?? 'combobox';
            base['tabindex'] =
                attrs['tabindex'] ?? (isEffectivelyDisabled.value ? undefined : 0);
            if (isEffectivelyDisabled.value) {
                base['aria-disabled'] = 'true';
            }
        }
        return base;
    });
    function handleClick(event) {
        if (isEffectivelyDisabled.value) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }
        invokeAttrHandler(attrs['onClick'], event);
        if (event.defaultPrevented) {
            return;
        }
        if (context.isOpen.value) {
            context.close();
            return;
        }
        if (element.value && document.activeElement !== element.value) {
            element.value.focus({ preventScroll: true });
        }
        openWithFocus();
    }
    function handleKeydown(event) {
        if (!isEffectivelyDisabled.value) {
            invokeAttrHandler(attrs['onKeydown'], event);
        }
        if (event.defaultPrevented || isEffectivelyDisabled.value) {
            return;
        }
        if (context.isOpen.value) {
            return;
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            openWithFocus(event.key === 'ArrowUp');
            return;
        }
        if (event.key === 'Enter' || event.key === ' ') {
            /*
             * Cancel the key's default for every host. On a native button, Enter
             * synthesizes a click right after keydown (Space does so on keyup); that
             * click reached handleClick while the list was already open and closed it
             * again, so Enter never opened a button trigger.
             */
            event.preventDefault();
            openWithFocus();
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
