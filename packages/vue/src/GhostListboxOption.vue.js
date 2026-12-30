import { computed, inject, mergeProps, onBeforeUnmount, onMounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostListboxContextKey, resolveListboxHtmlElement, } from './ghost-listbox';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { as = 'div', value, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- satisfies vue/require-default-prop
    textValue = undefined, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
    disabled = false, } = __VLS_props;
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const injected = inject(ghostListboxContextKey);
    if (!injected) {
        throw new Error('GhostListboxOption must be used inside GhostListbox');
    }
    const listbox = injected;
    const attrs = useAttrs();
    const hostRef = useTemplateRef('host');
    const element = computed(() => resolveListboxHtmlElement(hostRef.value));
    const defaultId = useGhostId('ghost-listbox-option');
    function createRecord() {
        return {
            value,
            getElement: () => element.value,
            isDisabled: () => disabled,
            // Read lazily at typeahead time, so content updates are always current.
            getTextValue: () => textValue ?? element.value?.textContent.trim() ?? '',
        };
    }
    // Registration runs in setup (not onMounted) so the server render and the
    // hydration render see the same registry when choosing the tab stop.
    let record = createRecord();
    let unregister = listbox.registerOption(record);
    watch(() => value, () => {
        unregister();
        record = createRecord();
        unregister = listbox.registerOption(record);
    });
    onMounted(() => {
        // The element now has a document position for rendered-order rules.
        listbox.notifyOptionMounted();
    });
    onBeforeUnmount(() => {
        unregister();
    });
    const selected = computed(() => listbox.isSelected(value));
    const isDisabled = computed(() => listbox.isOptionDisabled(value, record));
    const active = computed(() => !isDisabled.value && listbox.activeValue.value === value);
    // focusedValue is only a string, so a later duplicate (disabled, never the
    // owner) must not read it as its own focus.
    const focused = computed(() => !isDisabled.value && listbox.focusedValue.value === value);
    const slotProps = computed(() => ({
        selected: selected.value,
        disabled: isDisabled.value,
        active: active.value,
        focused: focused.value,
    }));
    const optionAttrs = computed(() => {
        const custom = attrs['id'];
        const own = {
            id: typeof custom === 'string' && custom.length > 0
                ? custom
                : defaultId.value,
            class: 'ghost-listbox-option',
            role: 'option',
            // The listbox renders the roving tab stop itself (no aria-activedescendant).
            tabindex: active.value ? 0 : -1,
            'aria-selected': selected.value ? 'true' : 'false',
            'aria-disabled': isDisabled.value ? 'true' : undefined,
            'data-part': 'option',
            'data-state': selected.value ? 'checked' : undefined,
            'data-disabled': isDisabled.value ? '' : undefined,
            'data-value': value,
        };
        // Consumer class/style merge; consumer listeners stay on the element and
        // run before the listbox's delegated handlers on the root.
        return mergeProps(attrs, own);
    });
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
            ref: "host", ...(__VLS_unwrap(optionAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ref: "host",
            ...(__VLS_unwrap(optionAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_7({
            ...(__VLS_unwrap(slotProps, {})),
        });
        // @ts-ignore
        [optionAttrs, slotProps,];
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
