import { computed, onMounted, onUnmounted, provide, useAttrs, useTemplateRef, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { ghostListboxContextKey, resolveListboxHtmlElement, } from './ghost-listbox';
import { useListboxRoot } from './use-listbox-root';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    // Fallthrough attrs bind before the owned attributes in the template so the
    // roving `tabindex` and ARIA state win; class, style, and listeners merge.
    defineOptions({ inheritAttrs: false });
    const props = withDefaults(defineProps(), {
        as: 'div',
        modelValue: undefined,
        defaultValue: undefined,
        selectionFollowsFocus: false,
        selectionBehavior: 'toggle',
        orientation: 'vertical',
        loop: false,
        disabled: false,
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const attrs = useAttrs();
    const hostRef = useTemplateRef('host');
    const element = computed(() => resolveListboxHtmlElement(hostRef.value));
    // The selection shape is fixed at setup, as in GhostSelect: a later change
    // logs GHOST034 and is ignored.
    // Vue casts a present Boolean attribute before setup; only omission is unset.
    function isMultiple(flag) {
        return flag === true;
    }
    const initialMultiple = isMultiple(props.multiple);
    if (process.env.NODE_ENV !== 'production') {
        watch(() => isMultiple(props.multiple), (next) => {
            if (next !== initialMultiple) {
                logGhostCode('GHOST034', {
                    initial: String(initialMultiple),
                    next: String(next),
                });
            }
        });
    }
    const listbox = useListboxRoot({
        multiple: initialMultiple,
        modelValue: () => props.modelValue,
        defaultValue: () => props.defaultValue,
        selectionFollowsFocus: () => props.selectionFollowsFocus,
        selectionBehavior: () => props.selectionBehavior,
        orientation: () => props.orientation,
        loop: () => props.loop,
        disabled: () => props.disabled,
        hostTag: () => props.as,
        rootElement: element,
        onValueChange: (value) => {
            emit('update:modelValue', value);
        },
    });
    provide(ghostListboxContextKey, listbox.context);
    // Listeners attach after mount (SSR-safe) and after Vue's own invokers, so
    // consumer `onKeydown` / `onClick` / `onMousedown` on the root or an option
    // run first and `preventDefault()` opts out of listbox handling.
    let stopListenerWatch;
    onMounted(() => {
        if (process.env.NODE_ENV !== 'production' &&
            attrs['aria-label'] === undefined &&
            attrs['aria-labelledby'] === undefined) {
            logGhostCode('GHOST030');
        }
        stopListenerWatch = watch(element, (host, _previous, onCleanup) => {
            if (!host) {
                return;
            }
            host.addEventListener('keydown', listbox.handleKeydown);
            host.addEventListener('pointerdown', listbox.handlePointerdown);
            host.addEventListener('mousedown', listbox.handleMousedown);
            host.addEventListener('click', listbox.handleClick);
            host.addEventListener('focusin', listbox.handleFocusIn);
            host.addEventListener('focusout', listbox.handleFocusOut);
            onCleanup(() => {
                host.removeEventListener('keydown', listbox.handleKeydown);
                host.removeEventListener('pointerdown', listbox.handlePointerdown);
                host.removeEventListener('mousedown', listbox.handleMousedown);
                host.removeEventListener('click', listbox.handleClick);
                host.removeEventListener('focusin', listbox.handleFocusIn);
                host.removeEventListener('focusout', listbox.handleFocusOut);
            });
        }, { immediate: true });
    });
    onUnmounted(() => {
        stopListenerWatch?.();
    });
    const slotProps = computed(() => ({
        selectedValues: listbox.selectedValues.value,
        activeValue: listbox.activeValue.value,
    }));
    let __VLS_exposed;
    defineExpose({
        get element() {
            return element.value;
        },
        focus(options) {
            listbox.focusTabStop(options);
        },
        focusOption(value, options) {
            return listbox.focusOption(value, options);
        },
        blur() {
            // DOM focus usually rests on the active option, not the root.
            const root = element.value;
            const active = root?.ownerDocument.activeElement;
            if (root && active instanceof HTMLElement && root.contains(active)) {
                active.blur();
            }
        },
    });
    const __VLS_defaults = {
        as: 'div',
        modelValue: undefined,
        defaultValue: undefined,
        selectionFollowsFocus: false,
        selectionBehavior: 'toggle',
        orientation: 'vertical',
        loop: false,
        disabled: false,
    };
    void __VLS_defaults;
    const __VLS_ctx = {
        ...{},
        ...{},
        ...{},
        ...{},
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        __VLS_withDotValue(initialMultiple, {});
        __VLS_withDotValue(listbox, {});
        const __VLS_0 = (__VLS_ctx.as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ref: "host", ...{ class: "ghost-listbox" }, ...(__VLS_unwrap(attrs, {})), role: "listbox", 'aria-orientation': (__VLS_ctx.orientation), 'aria-multiselectable': (initialMultiple.value ? 'true' : undefined), 'aria-disabled': (__VLS_ctx.disabled ? 'true' : undefined), tabindex: (listbox.value.rootTabbable.value ? 0 : undefined), dataPart: "listbox", dataOrientation: (__VLS_ctx.orientation), dataMultiple: (initialMultiple.value ? '' : undefined), dataDisabled: (__VLS_ctx.disabled ? '' : undefined),
        }));
        const __VLS_2 = __VLS_1({
            ref: "host",
            ...{ class: "ghost-listbox" },
            ...(__VLS_unwrap(attrs, {})),
            role: "listbox",
            'aria-orientation': (__VLS_ctx.orientation),
            'aria-multiselectable': (initialMultiple.value ? 'true' : undefined),
            'aria-disabled': (__VLS_ctx.disabled ? 'true' : undefined),
            tabindex: (listbox.value.rootTabbable.value ? 0 : undefined),
            dataPart: "listbox",
            dataOrientation: (__VLS_ctx.orientation),
            dataMultiple: (initialMultiple.value ? '' : undefined),
            dataDisabled: (__VLS_ctx.disabled ? '' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        /** @type {__VLS_StyleScopedClasses['ghost-listbox']} */ ;
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_7({
            ...(__VLS_unwrap(slotProps, {})),
        });
        // @ts-ignore
        [as, attrs, orientation, orientation, initialMultiple, initialMultiple, disabled, disabled, listbox, slotProps,];
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
