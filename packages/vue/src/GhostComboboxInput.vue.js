import { computed, inject, nextTick, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostComboboxContextKey, ghostComboboxFormKey, ghostComboboxListboxId, resolveComboboxHtmlElement, } from './ghost-combobox';
import { invokeAttrHandler } from './invoke-attr-handler';
import { isImeComposing } from './is-ime-composing';
import { trackReactiveReads } from './track-reactive-reads';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const __VLS_props = defineProps();
    const { as = 'input', disabled = false } = __VLS_props;
    const injected = inject(ghostComboboxContextKey);
    if (!injected) {
        throw new Error('GhostComboboxInput must be used inside GhostCombobox');
    }
    const context = injected;
    const ownerForm = inject(ghostComboboxFormKey, undefined);
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveComboboxHtmlElement(hostRef.value));
    const isNativeInput = computed(() => as === 'input' || attrs['type'] === 'text');
    const isComponentHost = computed(() => typeof as !== 'string');
    const isEffectivelyDisabled = computed(() => disabled || context.disabled.value);
    const inputId = computed(() => {
        const custom = attrs['id'];
        return typeof custom === 'string' && custom.length > 0
            ? custom
            : context.defaultInputId.value;
    });
    context.setInputRegistered(true);
    watch(inputId, (id) => {
        context.setInputId(id === context.defaultInputId.value ? null : id);
    }, { immediate: true });
    watch(element, (el) => {
        context.setInputElement(el);
    }, { immediate: true, flush: 'post' });
    onUnmounted(() => {
        context.setInputElement(null);
        context.setInputId(null);
        context.setInputRegistered(false);
    });
    const displayValue = computed(() => {
        trackReactiveReads(context.labelVersion);
        if (!context.multiple.value &&
            typeof context.selectedValue.value === 'string') {
            if (!context.isOpen.value) {
                return (context.getOptionText(context.selectedValue.value) ??
                    context.searchValue.value);
            }
        }
        return context.searchValue.value;
    });
    // Booleans arrive as `true` from GhostFieldControl or as strings from
    // templates (`aria-invalid="true"`); `false` / `"false"` mean unset.
    function isAriaTrue(value) {
        return value === true || value === 'true' || value === '';
    }
    const inputAttrs = computed(() => {
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (
            /*
             * Field state from a GhostFieldControl spread (`invalid`, plus
             * `aria-invalid` / `aria-required` from the field or the template) is
             * combined with the root's own state below instead of being overwritten
             * by it. The raw `invalid` key is not an input attribute. `required`
             * becomes `aria-required` only: this input holds the query, which is
             * empty in multiple mode while values are selected, so native `required`
             * here would block a valid form. The root's mirror owns validation.
             */
            key !== 'invalid' &&
                key !== 'required' &&
                key !== 'aria-invalid' &&
                key !== 'aria-required' &&
                key !== 'id' &&
                key !== 'type' &&
                key !== 'role' &&
                key !== 'value' &&
                key !== 'onInput' &&
                key !== 'onKeydown' &&
                key !== 'onClick') {
                rest[key] = value;
            }
        }
        const open = context.isOpen.value;
        const base = {
            ...rest,
            id: inputId.value,
            role: 'combobox',
            'aria-autocomplete': 'list',
            'aria-haspopup': 'listbox',
            'aria-expanded': String(open),
            'aria-controls': ghostComboboxListboxId(context.contentId.value),
            'aria-activedescendant': open
                ? context.activeDescendantId.value
                : undefined,
            'aria-invalid': context.invalid.value ||
                isAriaTrue(attrs['invalid']) ||
                isAriaTrue(attrs['aria-invalid'])
                ? 'true'
                : undefined,
            'aria-required': context.required.value ||
                isAriaTrue(attrs['required']) ||
                isAriaTrue(attrs['aria-required'])
                ? 'true'
                : undefined,
            'data-part': 'input',
            'data-state': open ? 'open' : 'closed',
            // The root prop wins; otherwise a placeholder set on the input itself
            // falls through instead of being overwritten with `undefined`.
            placeholder: context.placeholder.value ?? attrs['placeholder'],
            autocomplete: attrs['autocomplete'] ?? 'off',
            // Enter submits the form that owns the value, not the one around the input.
            form: attrs['form'] ?? ownerForm?.value,
        };
        // eslint-disable-next-line @typescript-eslint/dot-notation -- fallthrough attrs use an index signature
        const className = ['ghost-combobox-input', attrs['class']];
        if (isNativeInput.value) {
            base['type'] = attrs['type'] ?? 'text';
            base['value'] = displayValue.value;
            base['disabled'] = isEffectivelyDisabled.value;
            base['class'] = className;
        }
        else if (isComponentHost.value) {
            base['value'] = displayValue.value;
            base['disabled'] = isEffectivelyDisabled.value;
            base['class'] = className;
        }
        else {
            base['tabindex'] =
                attrs['tabindex'] ?? (isEffectivelyDisabled.value ? undefined : 0);
            base['aria-disabled'] = isEffectivelyDisabled.value ? 'true' : undefined;
            base['class'] = className;
        }
        return base;
    });
    function handleInput(event) {
        if (isEffectivelyDisabled.value) {
            return;
        }
        invokeAttrHandler(attrs['onInput'], event);
        if (event.defaultPrevented) {
            return;
        }
        const target = event.target;
        const value = target instanceof HTMLInputElement
            ? target.value
            : target instanceof HTMLTextAreaElement
                ? target.value
                : '';
        context.onInputSearch(value);
    }
    function handleClick(event) {
        invokeAttrHandler(attrs['onClick'], event);
        if (event.defaultPrevented || isEffectivelyDisabled.value) {
            return;
        }
        if (!context.isOpen.value) {
            context.open();
        }
    }
    /** Opens the list when needed, then moves the highlight if it is open. */
    function openAndMoveActive(direction) {
        if (context.isOpen.value) {
            context.moveActive(direction);
            return;
        }
        context.open();
        // After the next update. A list that reopens while it fades out still holds its
        // old options until then, and a parent that controls `open` answers in it. If
        // the parent refuses, the closed list must not keep a highlight.
        void nextTick(() => {
            if (context.isOpen.value) {
                context.moveActive(direction);
            }
        });
    }
    function handleKeydown(event) {
        if (isEffectivelyDisabled.value) {
            return;
        }
        invokeAttrHandler(attrs['onKeydown'], event);
        // While an IME is composing, ArrowUp/ArrowDown move through its candidate
        // list, Enter confirms the candidate, and Escape cancels the composition.
        // Consumer handlers above still observe the event, but the combobox must not
        // open, move the active option, select, or close. Escape is left
        // un-prevented and the dismissable layer applies the same guard, so the
        // popup stays open. See `isImeComposing` for the keyCode 229 fallback.
        if (event.defaultPrevented || isImeComposing(event)) {
            return;
        }
        if (event.key === 'Escape') {
            if (context.isOpen.value) {
                event.preventDefault();
                context.close();
                context.setActiveOptionByValue(undefined);
            }
            return;
        }
        // Control and Command combinations edit text or belong to the browser, and
        // Shift+Home / Shift+End select text.
        // Alt stays with the arrows: Alt+ArrowDown is the usual key to open a list.
        const isShortcut = event.ctrlKey || event.metaKey;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            if (!isShortcut) {
                event.preventDefault();
                openAndMoveActive(event.key === 'ArrowDown' ? 1 : -1);
            }
            return;
        }
        if (event.key === 'Home' || event.key === 'End') {
            if (!isShortcut &&
                !event.altKey &&
                !event.shiftKey &&
                context.isOpen.value) {
                event.preventDefault();
                if (event.key === 'Home') {
                    context.moveActiveFirst();
                }
                else {
                    context.moveActiveLast();
                }
            }
            return;
        }
        if (event.key === 'Enter' && context.isOpen.value) {
            const active = context.activeOptionValue.value;
            if (active) {
                event.preventDefault();
                context.select(active);
                if (!context.multiple.value) {
                    element.value?.focus({ preventScroll: true });
                }
            }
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
            ...{ 'onInput': {} }, ...{ 'onClick': {} }, ...{ 'onKeydown': {} }, ...{ 'onFocusout': {} }, ...{ 'onPointerdown': {} }, ref: "host", ...(__VLS_unwrap(inputAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onInput': {} },
            ...{ 'onClick': {} },
            ...{ 'onKeydown': {} },
            ...{ 'onFocusout': {} },
            ...{ 'onPointerdown': {} },
            ref: "host",
            ...(__VLS_unwrap(inputAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.input} */
            onInput: (handleInput),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (handleClick),
        };
        void __VLS_7;
        const __VLS_8 = {
            /** @type {typeof __VLS_5.keydown} */
            onKeydown: (handleKeydown),
        };
        void __VLS_8;
        const __VLS_9 = {
            /** @type {typeof __VLS_5.focusout} */
            onFocusout: (context.value.notifyFocusOut),
        };
        void __VLS_9;
        const __VLS_10 = {
            /** @type {typeof __VLS_5.pointerdown} */
            onPointerdown: (context.value.notifyPointerDownInside),
        };
        void __VLS_10;
        var __VLS_11;
        var __VLS_3;
        var __VLS_4;
        var __VLS_12 = __VLS_11;
        // @ts-ignore
        [inputAttrs, context, context,];
        return {
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
