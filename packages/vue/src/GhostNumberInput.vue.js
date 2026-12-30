import { computed, useAttrs, useTemplateRef } from 'vue';
import { useConfigField, useConfigMessages } from './ghost-config-provider';
import { useNativeFormReset } from './form-reset';
import { useGhostNumberInput } from './use-ghost-number-input';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: null,
    min: undefined,
    max: undefined,
    step: 1,
    outOfRange: 'clamp',
    locale: undefined,
    formatOptions: undefined,
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
    messages: undefined,
    decrementLabel: undefined,
    incrementLabel: undefined,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const element = useTemplateRef('element');
const formInput = useTemplateRef('formInput');
const attrs = useAttrs();
const resolvedName = computed(() => {
    const name = attrs['name'];
    return typeof name === 'string' ? name : undefined;
});
const resolvedForm = computed(() => {
    const form = attrs['form'];
    return typeof form === 'string' ? form : undefined;
});
const messages = useConfigMessages('numberInput', () => props.messages);
const { rootProps, inputProps, hiddenInputProps, decrementProps, incrementProps, increment, decrement, applyFormReset, } = useGhostNumberInput({
    modelValue: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    min: () => props.min,
    max: () => props.max,
    step: () => props.step,
    outOfRange: () => props.outOfRange,
    locale: useConfigField('locale', () => props.locale),
    formatOptions: () => props.formatOptions,
    disabled: () => props.disabled,
    readonly: () => props.readonly,
    invalid: () => props.invalid,
    required: () => props.required,
    decrementLabel: () => props.decrementLabel ?? messages.value?.decrement,
    incrementLabel: () => props.incrementLabel ?? messages.value?.increment,
    name: () => resolvedName.value,
    form: () => resolvedForm.value,
    element,
    formInput,
    onChange: (value) => {
        emit('update:modelValue', value);
    },
});
useNativeFormReset(() => formInput.value ?? element.value, applyFormReset);
const rootBindings = computed(() => ({
    ...rootProps.value,
    'data-size': attrs['data-size'],
    'data-block': attrs['data-block'],
}));
const inputBindings = computed(() => {
    const base = inputProps.value;
    const inputAttrs = { ...attrs };
    delete inputAttrs['data-size'];
    delete inputAttrs['data-block'];
    delete inputAttrs['name'];
    delete inputAttrs['form'];
    const extraClass = inputAttrs.class;
    delete inputAttrs.class;
    // `decimal` is only a default: some platforms' decimal keypad has no minus
    // key. Templates pass `inputmode` and render functions may pass `inputMode`.
    const inputMode = inputAttrs['inputmode'] ?? inputAttrs['inputMode'] ?? base.inputMode;
    delete inputAttrs['inputmode'];
    delete inputAttrs['inputMode'];
    return {
        ...inputAttrs,
        ...base,
        inputMode,
        class: extraClass ? [base.class, extraClass] : base.class,
        onBlur: (event) => {
            invokeFocusHandler(attrs['onBlur'], event);
            base.onBlur(event);
        },
        onFocus: (event) => {
            invokeFocusHandler(attrs['onFocus'], event);
            base.onFocus(event);
        },
        onInput: (event) => {
            invokeInputHandler(attrs['onInput'], event);
            base.onInput(event);
        },
        onKeydown: (event) => {
            invokeKeydownHandler(attrs['onKeydown'], event);
            base.onKeydown(event);
        },
    };
});
function invokeFocusHandler(handler, event) {
    invokeEventHandler(handler, event);
}
function invokeInputHandler(handler, event) {
    invokeEventHandler(handler, event);
}
function invokeKeydownHandler(handler, event) {
    invokeEventHandler(handler, event);
}
function isEventHandler(value) {
    return typeof value === 'function';
}
function invokeEventHandler(handler, event) {
    if (isEventHandler(handler)) {
        handler(event);
        return;
    }
    if (Array.isArray(handler)) {
        for (const entry of handler) {
            invokeEventHandler(entry, event);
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
    increment,
    decrement,
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: null,
    min: undefined,
    max: undefined,
    step: 1,
    outOfRange: 'clamp',
    locale: undefined,
    formatOptions: undefined,
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
    messages: undefined,
    decrementLabel: undefined,
    incrementLabel: undefined,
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...(__VLS_unwrap(rootBindings, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...(__VLS_unwrap(decrementProps, {})),
    });
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots.decrement);
    __VLS_1({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ref: "element",
        ...(__VLS_unwrap(inputBindings, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...(__VLS_unwrap(incrementProps, {})),
    });
    const __VLS_3 = __VLS_asFunctionalSlot(__VLS_slots.increment);
    __VLS_3({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ref: "formInput",
        ...(__VLS_unwrap(hiddenInputProps, {})),
    });
    // @ts-ignore
    [rootBindings, decrementProps, inputBindings, incrementProps, hiddenInputProps,];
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
