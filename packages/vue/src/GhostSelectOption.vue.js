import { computed, inject, onBeforeUnmount, onMounted, onUpdated, useAttrs, useTemplateRef, watch, nextTick, } from 'vue';
import { disabledClickGuard } from './disabled-click-guard';
import { ghostSelectContextKey, resolveSelectHtmlElement, } from './ghost-select';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const __VLS_props = defineProps();
    const { value, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
    disabled = false, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- satisfies vue/require-default-prop
    textValue = undefined, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- satisfies vue/require-default-prop
    as = undefined, } = __VLS_props;
    const injected = inject(ghostSelectContextKey);
    if (!injected) {
        throw new Error('GhostSelectOption must be used inside GhostSelect');
    }
    const context = injected;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const optionId = useGhostId('ghost-select-option');
    const element = computed(() => resolveSelectHtmlElement(hostRef.value));
    function resolveOptionTextValue() {
        if (textValue !== undefined) {
            return textValue;
        }
        const el = element.value;
        return el?.textContent.trim() ?? value;
    }
    function getElement() {
        return element.value;
    }
    const registered = { value: false };
    let textObserver;
    function disconnectTextObserver() {
        textObserver?.disconnect();
        textObserver = undefined;
    }
    function connectTextObserver(el) {
        disconnectTextObserver();
        if (!el ||
            textValue !== undefined ||
            typeof MutationObserver !== 'function') {
            return;
        }
        textObserver = new MutationObserver(() => {
            syncRegistration();
        });
        textObserver.observe(el, {
            childList: true,
            characterData: true,
            subtree: true,
        });
    }
    function syncRegistration() {
        const text = resolveOptionTextValue();
        const optionDisabled = disabled;
        if (!registered.value) {
            context.registerOption(value, text, optionDisabled, getElement);
            registered.value = true;
            return;
        }
        context.setOptionTextValue(value, text);
        context.setOptionDisabled(value, optionDisabled);
    }
    /*
     * A `v-for` keyed by index reuses this instance for another option, so `value`
     * can change in place. The old value leaves before the update and the new one
     * registers after it: options that swap values would otherwise remove each
     * other's fresh record.
     */
    watch(() => value, (_value, previous) => {
        context.unregisterOption(previous);
        registered.value = false;
    });
    watch(() => disabled, () => {
        if (registered.value) {
            syncRegistration();
        }
    });
    watch([element, () => textValue, () => value], ([el]) => {
        connectTextObserver(el);
        syncRegistration();
    }, { flush: 'post' });
    // A parent can remove this option before the tick after its mount. Registering
    // then would leave an option that nothing removes and the keyboard can choose.
    let unmounted = false;
    onMounted(() => {
        void nextTick(() => {
            if (!unmounted) {
                connectTextObserver(element.value);
                syncRegistration();
            }
        });
    });
    onUpdated(() => {
        syncRegistration();
    });
    onBeforeUnmount(() => {
        const el = element.value;
        const listbox = context.contentElement.value;
        if (!context.isOpen.value ||
            !el ||
            !listbox ||
            (document.activeElement !== el && !el.contains(document.activeElement))) {
            return;
        }
        // Snapshot sibling positions before Vue removes `el` from the listbox, then
        // move focus after the patch completes so simultaneous unmounts are settled.
        const allOptions = [
            ...listbox.querySelectorAll('[role="option"]'),
        ];
        const index = allOptions.indexOf(el);
        if (index < 0) {
            return;
        }
        const neighbors = [
            ...allOptions.slice(index + 1),
            ...allOptions.slice(0, index).reverse(),
        ];
        const removedValue = value;
        void nextTick(() => {
            if (!context.isOpen.value ||
                !listbox.isConnected ||
                context.contentElement.value !== listbox) {
                return;
            }
            const active = document.activeElement;
            if (listbox.contains(active) || active === context.triggerElement.value) {
                return;
            }
            const enabled = [
                ...listbox.querySelectorAll('[role="option"]:not([aria-disabled="true"])'),
            ];
            const target = 
            // The same option under a new `key` or in another row, as after a
            // refetch: moving on from it would change what Enter selects.
            enabled.find((opt) => opt.dataset['value'] === removedValue) ??
                neighbors.find((opt) => enabled.includes(opt)) ??
                enabled[0] ??
                listbox;
            target.focus({ preventScroll: true });
        });
    });
    // Before the update's registrations, which may hand this value to another option.
    onBeforeUnmount(() => {
        unmounted = true;
        disconnectTextObserver();
        context.unregisterOption(value);
    });
    const optionAttrs = computed(() => {
        const selected = context.isSelected(value);
        const optionDisabled = context.isOptionDisabled(value);
        const rest = { ...attrs };
        return {
            ...rest,
            ...disabledClickGuard(optionDisabled),
            id: optionId.value,
            role: 'option',
            'aria-selected': selected ? 'true' : 'false',
            'data-part': 'option',
            'data-state': selected
                ? 'checked'
                : optionDisabled
                    ? 'disabled'
                    : undefined,
            'data-value': value,
            tabindex: -1,
            'aria-disabled': optionDisabled ? 'true' : undefined,
        };
    });
    function handlePointerDown(event) {
        event.preventDefault();
    }
    function handleClick(event) {
        if (context.isOptionDisabled(value)) {
            event.preventDefault();
            return;
        }
        context.select(value);
        if (context.multiple) {
            element.value?.focus({ preventScroll: true });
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
        const __VLS_0 = (as ?? 'div');
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onPointerdown': {} }, ...{ 'onClick': {} }, ref: "host", ...(__VLS_unwrap(optionAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onPointerdown': {} },
            ...{ 'onClick': {} },
            ref: "host",
            ...(__VLS_unwrap(optionAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.pointerdown} */
            onPointerdown: (handlePointerDown),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (handleClick),
        };
        void __VLS_7;
        var __VLS_8;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_10 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_11 = {};
        // @ts-ignore
        [optionAttrs,];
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
