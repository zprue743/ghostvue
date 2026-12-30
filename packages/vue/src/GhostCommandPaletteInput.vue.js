import { computed, onUnmounted, useAttrs, useTemplateRef, watch } from 'vue';
import { injectCommandPaletteContext } from './command-palette-context';
import { resolveDialogHtmlElement } from './dialog-shared';
import { invokeAttrHandler } from './invoke-attr-handler';
import { isImeComposing } from './is-ime-composing';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const __VLS_props = defineProps();
    const { as = 'input', disabled = false } = __VLS_props;
    const context = injectCommandPaletteContext('GhostCommandPaletteInput');
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveDialogHtmlElement(hostRef.value));
    const isNativeInput = computed(() => as === 'input' || attrs['type'] === 'text');
    const isComponentHost = computed(() => typeof as !== 'string');
    const isEffectivelyDisabled = computed(() => disabled || context.disabled.value);
    const inputId = computed(() => {
        const custom = attrs['id'];
        return typeof custom === 'string' && custom.length > 0
            ? custom
            : context.inputId.value;
    });
    watch(() => attrs['id'], (id) => {
        context.setInputId(typeof id === 'string' && id.length > 0 ? id : null);
    }, { immediate: true });
    watch(element, (el) => {
        context.setInputElement(el);
    }, { immediate: true, flush: 'post' });
    onUnmounted(() => {
        context.setInputElement(null);
        context.setInputId(null);
    });
    function hasName() {
        return (attrs['aria-label'] !== undefined || attrs['aria-labelledby'] !== undefined);
    }
    const inputAttrs = computed(() => {
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'id' &&
                key !== 'type' &&
                key !== 'role' &&
                key !== 'value' &&
                key !== 'class' &&
                key !== 'onInput' &&
                key !== 'onKeydown') {
                rest[key] = value;
            }
        }
        const dialog = context.dialog;
        const base = {
            ...rest,
            id: inputId.value,
            role: 'combobox',
            'aria-autocomplete': 'list',
            'aria-haspopup': 'listbox',
            // The listbox is held open for as long as the palette (and therefore
            // this input) is mounted.
            'aria-expanded': String(context.isOpen.value),
            'aria-controls': context.listId.value,
            'aria-activedescendant': context.activeDescendantId.value,
            // Without its own name the input reuses the palette title, so the
            // combobox and the listbox labelled by it are never anonymous.
            'aria-labelledby': !hasName() && dialog.titleRegistered.value
                ? dialog.titleId.value
                : attrs['aria-labelledby'],
            'data-part': 'input',
            'data-state': context.isOpen.value ? 'open' : 'closed',
            autocomplete: attrs['autocomplete'] ?? 'off',
            class: ['ghost-command-palette-input', attrs.class],
        };
        if (isNativeInput.value || isComponentHost.value) {
            if (isNativeInput.value) {
                base['type'] = attrs['type'] ?? 'text';
            }
            base['value'] = context.searchValue.value;
            base['disabled'] = isEffectivelyDisabled.value;
        }
        else {
            base['tabindex'] =
                attrs['tabindex'] ?? (isEffectivelyDisabled.value ? undefined : 0);
            base['aria-disabled'] = isEffectivelyDisabled.value ? 'true' : undefined;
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
        const value = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
            ? target.value
            : '';
        context.setSearchFromInput(value);
    }
    /*
     * Copied from GhostComboboxInput's `handleKeydown` (spec: Keyboard
     * interaction) rather than importing that part, so the palette mounts no
     * combobox chrome. Differences are deliberate:
     *
     * - The list is always open while the input exists, so arrows never open it.
     * - Enter activates the highlighted command through `activateCommand`, never
     *   the combobox `select()`, so the query and selection stay untouched.
     * - Escape only clears the highlight and leaves the event un-prevented, so
     *   the content's dismissable layer closes the palette (or the topmost nested
     *   layer) according to `closeOnEscape`.
     *
     * The IME guard matches the combobox: while composing, arrows, Home/End,
     * Enter, and Escape belong to the input method.
     *
     * Arrows, Home and End with Alt, Control or Command edit text or belong to the
     * browser, and Shift+Home / Shift+End select text. The combobox keeps
     * Alt+Arrow because it opens a closed list.
     */
    function handleKeydown(event) {
        if (isEffectivelyDisabled.value) {
            return;
        }
        invokeAttrHandler(attrs['onKeydown'], event);
        if (event.defaultPrevented || isImeComposing(event)) {
            return;
        }
        if ((event.altKey || event.ctrlKey || event.metaKey) &&
            event.key !== 'Enter' &&
            event.key !== 'Escape') {
            return;
        }
        if (event.shiftKey && (event.key === 'Home' || event.key === 'End')) {
            return;
        }
        switch (event.key) {
            case 'Escape':
                context.setActiveItem(undefined);
                return;
            case 'ArrowDown':
                event.preventDefault();
                context.moveActive(1);
                return;
            case 'ArrowUp':
                event.preventDefault();
                context.moveActive(-1);
                return;
            case 'Home':
                event.preventDefault();
                context.moveActiveFirst();
                return;
            case 'End':
                event.preventDefault();
                context.moveActiveLast();
                return;
            case 'Enter': {
                const active = context.activeItemId.value;
                if (active) {
                    event.preventDefault();
                    context.activateCommand(active);
                }
                return;
            }
            default:
                return;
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
            ...{ 'onInput': {} }, ...{ 'onKeydown': {} }, ref: "host", ...(__VLS_unwrap(inputAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onInput': {} },
            ...{ 'onKeydown': {} },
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
            /** @type {typeof __VLS_5.keydown} */
            onKeydown: (handleKeydown),
        };
        void __VLS_7;
        var __VLS_8;
        var __VLS_3;
        var __VLS_4;
        var __VLS_9 = __VLS_8;
        // @ts-ignore
        [inputAttrs,];
        return {
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
