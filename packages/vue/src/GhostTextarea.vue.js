import { computed, mergeProps, useAttrs, useTemplateRef } from 'vue';
import { useNativeFormReset } from './form-reset';
import { invokeAttrHandler } from './invoke-attr-handler';
import { useGhostTextarea } from './use-ghost-textarea';
const { defineProps, defineEmits, defineExpose, withDefaults, defineOptions, } = {};
// Attributes are bound by hand so a consumer `@keydown` runs before the
// submitOnEnter handler (SE5). Vue's own fallthrough would call it after.
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: '',
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
    rows: 2,
    maxRows: undefined,
    autoResize: false,
    submitOnEnter: false,
});
const emit = defineEmits();
const element = useTemplateRef('element');
const { rootProps, applyFormReset } = useGhostTextarea({
    modelValue: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    disabled: () => props.disabled,
    readonly: () => props.readonly,
    invalid: () => props.invalid,
    required: () => props.required,
    rows: () => props.rows,
    maxRows: () => props.maxRows,
    autoResize: () => props.autoResize,
    submitOnEnter: () => props.submitOnEnter,
    element,
    onValueChange: (value) => {
        emit('update:modelValue', value);
    },
});
const attrs = useAttrs();
const hostAttrs = computed(() => {
    const { onKeydown: submitKeydown, ...ownProps } = rootProps.value;
    if (!submitKeydown) {
        // Same merge order Vue's fallthrough used: component listeners first.
        return mergeProps(ownProps, attrs);
    }
    const { onKeydown: consumerKeydown, ...rest } = attrs;
    return {
        ...mergeProps(ownProps, rest),
        onKeydown: (event) => {
            invokeAttrHandler(consumerKeydown, event);
            submitKeydown(event);
        },
    };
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
    rows: 2,
    maxRows: undefined,
    autoResize: false,
    submitOnEnter: false,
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.textarea)({
        ref: "element",
        ...(__VLS_unwrap(hostAttrs, {})),
    });
    // @ts-ignore
    [hostAttrs,];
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
