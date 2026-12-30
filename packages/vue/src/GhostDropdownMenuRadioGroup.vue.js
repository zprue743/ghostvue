import { computed, provide, useAttrs } from 'vue';
import { ghostDropdownMenuRadioGroupContextKey, } from './ghost-dropdown-menu';
import { useControllableState } from './use-controllable-state';
const { defineProps, defineEmits, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'div',
    modelValue: undefined,
    defaultValue: undefined,
    disabled: false,
});
const emit = defineEmits();
const selectedValue = useControllableState({
    prop: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    onChange: (next) => {
        if (next !== undefined) {
            emit('update:modelValue', next);
        }
    },
    allowControlledUndefined: true,
});
const groupDisabled = computed(() => props.disabled);
function select(value) {
    if (groupDisabled.value) {
        return;
    }
    selectedValue.value = value;
}
function isSelected(value) {
    return selectedValue.value === value;
}
// Disablement is group-wide, so the context's item `value` argument is unused.
function isItemDisabled() {
    return groupDisabled.value;
}
provide(ghostDropdownMenuRadioGroupContextKey, {
    selectedValue,
    disabled: groupDisabled,
    select,
    isSelected,
    isItemDisabled,
});
const attrs = useAttrs();
const groupAttrs = computed(() => {
    const rest = { ...attrs };
    return {
        ...rest,
        role: 'group',
        'data-part': 'radio-group',
        'aria-disabled': props.disabled ? 'true' : undefined,
    };
});
const __VLS_defaults = {
    as: 'div',
    modelValue: undefined,
    defaultValue: undefined,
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
    const __VLS_0 = (props.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...(__VLS_unwrap(groupAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...(__VLS_unwrap(groupAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_6 = {};
    // @ts-ignore
    [groupAttrs,];
    var __VLS_7 = __VLS_6;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
