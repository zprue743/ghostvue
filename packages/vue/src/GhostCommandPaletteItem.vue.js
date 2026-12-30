import { computed, nextTick, onMounted, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { disabledClickGuard } from './disabled-click-guard';
import { injectCommandPaletteContext } from './command-palette-context';
import { logGhostCode } from './dev-codes';
import { createDialogPartExposed, resolveDialogHtmlElement, } from './dialog-shared';
import { createRegistrationOwner } from './registration-owner';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const __VLS_props = defineProps();
    const { id, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
    disabled = false, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- satisfies vue/require-default-prop
    textValue = undefined, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- satisfies vue/require-default-prop
    as = undefined, } = __VLS_props;
    const context = injectCommandPaletteContext('GhostCommandPaletteItem');
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    // The `id` prop is the command identity, not the DOM id: the element gets a
    // generated id so `aria-activedescendant` stays valid for any command string.
    const optionId = useGhostId('ghost-command-palette-item');
    const element = computed(() => resolveDialogHtmlElement(hostRef.value));
    const resolvedTextValue = computed(() => {
        if (textValue) {
            return textValue;
        }
        return element.value?.textContent.trim() ?? id;
    });
    function getElement() {
        return element.value;
    }
    const owner = createRegistrationOwner(context.registerItem);
    let registeredId = null;
    let mounted = false;
    // A parent can remove this item before the tick after its mount. Registering then
    // would leave an item that nothing removes and the keyboard can run.
    let unmounted = false;
    function register(id) {
        if (process.env.NODE_ENV !== 'production' && context.isItemRegistered(id)) {
            logGhostCode('GHOST012', { id });
        }
        context.registerItem(id, resolvedTextValue.value, disabled, optionId.value, getElement);
        owner.claim(id);
        registeredId = id;
    }
    function unregister() {
        if (registeredId !== null && owner.release(registeredId)) {
            context.unregisterItem(registeredId);
        }
        registeredId = null;
    }
    function syncRegistration() {
        if (!mounted) {
            return;
        }
        if (registeredId !== id) {
            unregister();
            register(id);
            return;
        }
        context.setItemTextValue(id, resolvedTextValue.value);
        context.setItemDisabled(id, disabled);
    }
    watch(() => [id, disabled], () => {
        syncRegistration();
    });
    watch(resolvedTextValue, () => {
        syncRegistration();
    }, { flush: 'post' });
    // Registration waits a tick after mount, like GhostComboboxOption, so slot
    // text is rendered before the fallback text value is read.
    onMounted(() => {
        void nextTick(() => {
            if (!unmounted) {
                mounted = true;
                syncRegistration();
            }
        });
    });
    onUnmounted(() => {
        mounted = false;
        unmounted = true;
        unregister();
    });
    const isHighlighted = computed(() => context.activeItemId.value === id);
    const itemAttrs = computed(() => {
        const itemDisabled = context.isItemDisabled(id);
        return {
            ...attrs,
            ...disabledClickGuard(itemDisabled),
            id: optionId.value,
            role: 'option',
            // There is no committed selection (no `modelValue`). Following the APG
            // list-autocomplete example, only the highlighted option reports
            // `aria-selected="true"`; it never persists across highlight changes.
            'aria-selected': isHighlighted.value ? 'true' : 'false',
            'aria-disabled': itemDisabled ? 'true' : undefined,
            'data-part': 'item',
            'data-state': itemDisabled
                ? 'disabled'
                : isHighlighted.value
                    ? 'active'
                    : undefined,
            'data-highlighted': isHighlighted.value ? '' : undefined,
            'data-value': id,
            class: ['ghost-command-palette-item', attrs.class],
        };
    });
    // Prevents the press from moving focus off the input (APG combobox).
    function handleMouseDown(event) {
        event.preventDefault();
    }
    function handleClick(event) {
        if (event.button !== 0 || context.isItemDisabled(id)) {
            return;
        }
        context.activateCommand(id);
    }
    function handlePointerMove() {
        if (context.isItemDisabled(id)) {
            return;
        }
        context.setActiveItem(id);
    }
    let __VLS_exposed;
    defineExpose(createDialogPartExposed(() => element.value));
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
            ...{ 'onMousedown': {} }, ...{ 'onClick': {} }, ...{ 'onPointermove': {} }, ref: "host", ...(__VLS_unwrap(itemAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onMousedown': {} },
            ...{ 'onClick': {} },
            ...{ 'onPointermove': {} },
            ref: "host",
            ...(__VLS_unwrap(itemAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.mousedown} */
            onMousedown: (handleMouseDown),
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
        [itemAttrs,];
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
