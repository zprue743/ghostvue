import { computed, inject, onBeforeUnmount, onMounted, useAttrs, useTemplateRef, watch, nextTick, } from 'vue';
import { disabledClickGuard } from './disabled-click-guard';
import { ghostComboboxContextKey, resolveComboboxHtmlElement, } from './ghost-combobox';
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
    const injected = inject(ghostComboboxContextKey);
    if (!injected) {
        throw new Error('GhostComboboxOption must be used inside GhostCombobox');
    }
    const context = injected;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const optionId = useGhostId('ghost-combobox-option');
    const element = computed(() => resolveComboboxHtmlElement(hostRef.value));
    function resolveTextValue() {
        return textValue ?? element.value?.textContent.trim() ?? value;
    }
    function getElement() {
        return element.value;
    }
    const registered = { value: false };
    function syncRegistration() {
        const text = resolveTextValue();
        const optionDisabled = disabled;
        if (!registered.value) {
            context.registerOption(value, text, optionDisabled, optionId.value, getElement);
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
    /*
     * DOM text is not reactive, so without `textValue` the registered label has to
     * be re-read when the rendered text changes in place (a locale switch, or text
     * resolved by a component inside the slot, which never updates this one).
     */
    watch([element, () => textValue, () => value], ([el, textValue], _previous, onCleanup) => {
        syncRegistration();
        if (!el ||
            textValue !== undefined ||
            typeof MutationObserver !== 'function') {
            return;
        }
        const observer = new MutationObserver(syncRegistration);
        observer.observe(el, {
            childList: true,
            characterData: true,
            subtree: true,
        });
        onCleanup(() => {
            observer.disconnect();
        });
    }, { flush: 'post' });
    // A parent can remove this option before the tick after its mount. Registering
    // then would leave an option that nothing removes and the keyboard can choose.
    let unmounted = false;
    onMounted(() => {
        void nextTick(() => {
            if (!unmounted) {
                syncRegistration();
            }
        });
    });
    // Before the update's registrations, which may hand this value to another option.
    onBeforeUnmount(() => {
        unmounted = true;
        context.unregisterOption(value);
    });
    const isHighlighted = computed(() => context.activeOptionValue.value === value);
    const optionAttrs = computed(() => {
        const selected = context.isSelected(value);
        const optionDisabled = context.isOptionDisabled(value);
        const rest = { ...attrs };
        return {
            ...rest,
            ...disabledClickGuard(optionDisabled),
            ...context.getOptionPosition(value),
            id: optionId.value,
            role: 'option',
            'aria-selected': selected ? 'true' : 'false',
            'data-part': 'option',
            'data-state': selected
                ? 'checked'
                : isHighlighted.value
                    ? 'active'
                    : optionDisabled
                        ? 'disabled'
                        : undefined,
            'data-value': value,
            'data-highlighted': isHighlighted.value ? '' : undefined,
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
        context.inputElement.value?.focus({ preventScroll: true });
    }
    function handlePointerMove() {
        if (context.isOptionDisabled(value)) {
            return;
        }
        context.setActiveOptionByValue(value);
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
            ...{ 'onPointerdown': {} }, ...{ 'onClick': {} }, ...{ 'onPointermove': {} }, ref: "host", ...(__VLS_unwrap(optionAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onPointerdown': {} },
            ...{ 'onClick': {} },
            ...{ 'onPointermove': {} },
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
        const __VLS_8 = {
            /** @type {typeof __VLS_5.pointermove} */
            onPointermove: (handlePointerMove),
        };
        void __VLS_8;
        var __VLS_9;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_12 = {};
        // @ts-ignore
        [optionAttrs,];
        var __VLS_10 = __VLS_9, __VLS_13 = __VLS_12;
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
