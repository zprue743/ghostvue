import { useTemplateRef } from 'vue';
import { useNativeFormReset } from './form-reset';
import { useGhostInput } from './use-ghost-input';
const { defineProps, defineEmits, defineExpose, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: '',
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
    type: 'text',
});
const emit = defineEmits();
const element = useTemplateRef('element');
const { rootProps, applyFormReset } = useGhostInput({
    modelValue: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    disabled: () => props.disabled,
    readonly: () => props.readonly,
    invalid: () => props.invalid,
    required: () => props.required,
    type: () => props.type,
    element,
    onChange: (value) => {
        emit('update:modelValue', value);
    },
});
useNativeFormReset(() => element.value, applyFormReset);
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
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: '',
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
    type: 'text',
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ref: "element",
        ...(__VLS_unwrap(rootProps, {})),
    });
    // @ts-ignore
    [rootProps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
export default {};
