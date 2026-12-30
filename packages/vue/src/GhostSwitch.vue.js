import { computed, useAttrs, useTemplateRef } from 'vue';
import { useNativeFormReset } from './form-reset';
import { useGhostSwitch } from './use-ghost-switch';
const { defineProps, defineEmits, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: false,
    disabled: false,
    readonly: false,
    value: 'on',
    name: undefined,
    form: undefined,
});
const emit = defineEmits();
const element = useTemplateRef('element');
const formInput = useTemplateRef('formInput');
const attrs = useAttrs();
function isMouseHandler(value) {
    return typeof value === 'function';
}
function invokeMouseHandler(handler, event) {
    if (isMouseHandler(handler)) {
        handler(event);
        return;
    }
    if (Array.isArray(handler)) {
        for (const entry of handler) {
            invokeMouseHandler(entry, event);
        }
    }
}
const { checked, rootProps, inputProps, toggle, applyFormReset } = useGhostSwitch({
    modelValue: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    disabled: () => props.disabled,
    readonly: () => props.readonly,
    name: () => props.name,
    value: () => props.value,
    form: () => props.form,
    onChange: (next) => {
        emit('update:modelValue', next);
    },
    element,
});
useNativeFormReset(() => formInput.value ?? element.value, applyFormReset);
// Fragment root (button + hidden input) cannot use automatic fallthrough.
// Consumer onClick runs first so preventDefault can cancel the toggle.
const buttonBindings = computed(() => {
    const root = rootProps.value;
    const extraClass = attrs.class;
    // GhostFieldControl spreads `invalid` and `required`, which mean nothing on a
    // button. Its `aria-invalid` already carries the first; the second becomes
    // `aria-required`, which the switch role supports.
    const passthrough = { ...attrs };
    const required = passthrough['required'];
    delete passthrough['invalid'];
    delete passthrough['required'];
    if (required === true || required === '' || required === 'true') {
        passthrough['aria-required'] = 'true';
    }
    return {
        ...passthrough,
        ...root,
        class: extraClass ? [root.class, extraClass] : root.class,
        onClick: (event) => {
            invokeMouseHandler(attrs['onClick'], event);
            root.onClick(event);
        },
    };
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    get checked() {
        return checked.value;
    },
    toggle,
    focus(options) {
        element.value?.focus(options);
    },
    blur() {
        element.value?.blur();
    },
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: false,
    disabled: false,
    readonly: false,
    value: 'on',
    name: undefined,
    form: undefined,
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ref: "element",
        ...(__VLS_unwrap(buttonBindings, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        'data-part': "track",
        'aria-hidden': "true",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
        'data-part': "thumb",
    });
    var __VLS_0 = {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ref: "formInput",
        ...(__VLS_unwrap(inputProps, {})),
    });
    var __VLS_1 = __VLS_0;
    // @ts-ignore
    [buttonBindings, inputProps,];
    return {
        __VLS_Slots: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
