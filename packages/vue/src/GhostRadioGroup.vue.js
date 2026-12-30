import { computed, provide, useAttrs, useTemplateRef } from 'vue';
import { useNativeFormReset } from './form-reset';
import { ghostRadioGroupContextKey, } from './ghost-radio-group';
import { trackReactiveReads } from './track-reactive-reads';
import { useGhostId } from './use-ghost-id';
import { useGhostRadioGroup } from './use-ghost-radio-group';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: undefined,
    name: undefined,
    disabled: false,
    required: false,
    invalid: false,
    orientation: 'vertical',
    as: 'fieldset',
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const rootRef = useTemplateRef('root');
const generatedName = useGhostId('ghost-radio-group-name');
const resolvedName = computed(() => props.name ?? generatedName.value);
const group = useGhostRadioGroup({
    modelValue: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    name: () => resolvedName.value,
    disabled: () => props.disabled,
    required: () => props.required,
    invalid: () => props.invalid,
    orientation: () => props.orientation,
    onValueChange: (value) => {
        emit('update:modelValue', value);
    },
});
useNativeFormReset(() => {
    const root = rootRef.value;
    if (!root) {
        return null;
    }
    if ('form' in root) {
        return root;
    }
    return (root.querySelector('input.ghost-radio-group-item[type="radio"]') ?? root);
}, group.applyFormReset);
provide(ghostRadioGroupContextKey, {
    selectedValue: group.selectedValue,
    name: group.name,
    disabled: group.disabled,
    required: group.required,
    select: group.select,
    isSelected: group.isSelected,
    isItemDisabled: group.isItemDisabled,
    registerItem: group.registerItem,
    setItemDisabled: group.setItemDisabled,
    unregisterItem: group.unregisterItem,
    restoreItemDom: group.restoreItemDom,
    registryVersion: group.registryVersion,
});
const isFieldset = computed(() => props.as === 'fieldset');
const rootBindings = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'class') {
            rest[key] = value;
        }
    }
    const dataState = props.invalid
        ? 'invalid'
        : props.disabled
            ? 'disabled'
            : undefined;
    const base = {
        ...rest,
        class: ['ghost-radio-group', attrs.class].filter(Boolean),
        'data-part': 'root',
        'data-ghost-radio-group': '',
        'data-orientation': props.orientation,
        'aria-invalid': props.invalid ? true : undefined,
    };
    if (dataState) {
        base['data-state'] = dataState;
    }
    if (isFieldset.value) {
        base['disabled'] = props.disabled || undefined;
    }
    else {
        base['role'] = 'radiogroup';
        if (props.disabled) {
            base['aria-disabled'] = 'true';
        }
    }
    return base;
});
function focusedItemInput() {
    trackReactiveReads(group.registryVersion);
    const selected = group.selectedValue.value;
    const root = rootRef.value;
    if (!root) {
        return null;
    }
    const inputs = root.querySelectorAll('input.ghost-radio-group-item[type="radio"]:not([disabled])');
    if (selected) {
        for (const input of inputs) {
            if (input.value === selected) {
                return input;
            }
        }
    }
    return inputs[0] ?? null;
}
let __VLS_exposed;
defineExpose({
    get element() {
        return rootRef.value;
    },
    focus(options) {
        focusedItemInput()?.focus(options);
    },
    blur() {
        focusedItemInput()?.blur();
    },
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: undefined,
    name: undefined,
    disabled: false,
    required: false,
    invalid: false,
    orientation: 'vertical',
    as: 'fieldset',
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
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "root", ...(__VLS_unwrap(rootBindings, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "root",
        ...(__VLS_unwrap(rootBindings, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_7({});
    // @ts-ignore
    [as, rootBindings,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
