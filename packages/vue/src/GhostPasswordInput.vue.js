import { mergeProps, useAttrs, useTemplateRef } from 'vue';
import { useConfigMessages } from './ghost-config-provider';
import { defaultPasswordInputMessages, } from './ghost-password-input';
import { useGhostPasswordInput } from './use-ghost-password-input';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: '',
    revealed: undefined,
    defaultRevealed: false,
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
    messages: undefined,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const element = useTemplateRef('element');
const configMessages = useConfigMessages('passwordInput', () => props.messages);
const { inputProps, toggleProps, revealed } = useGhostPasswordInput({
    id: () => {
        const id = attrs['id'];
        return typeof id === 'string' ? id : undefined;
    },
    modelValue: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    revealed: () => props.revealed,
    defaultRevealed: () => props.defaultRevealed,
    disabled: () => props.disabled,
    readonly: () => props.readonly,
    invalid: () => props.invalid,
    required: () => props.required,
    messages: configMessages,
    element,
    onChange: (value) => {
        emit('update:modelValue', value);
    },
    onRevealedChange: (next) => {
        emit('update:revealed', next);
    },
});
/**
 * Attributes of the root. The visual ones and the consumer's `<style scoped>`
 * id come from the themed wrapper and belong beside `class`.
 */
const ROOT_ATTRIBUTE = /^(?:class|style|data-size|data-block|data-v-.+)$/;
// Called from the template, not computed: a spread of `attrs` tracks no key
// that is still absent.
function pickAttrs(forRoot) {
    return Object.fromEntries(Object.entries(attrs).filter(([key]) => key !== 'type' && ROOT_ATTRIBUTE.test(key) === forRoot));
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
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: '',
    revealed: undefined,
    defaultRevealed: false,
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
    messages: undefined,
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
    __VLS_withDotValue(revealed, {});
    __VLS_withDotValue(configMessages, {});
    __VLS_withDotValue(defaultPasswordInputMessages, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "ghost-password-input" },
        'data-part': "root",
        'data-state': (__VLS_ctx.invalid
            ? 'invalid'
            : __VLS_ctx.disabled
                ? 'disabled'
                : __VLS_ctx.readonly
                    ? 'readonly'
                    : undefined),
        'data-revealed': (revealed.value ? '' : undefined),
        ...(pickAttrs(true)),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-password-input']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ref: "element",
        ...(__VLS_unwrap(mergeProps, {})({ ...__VLS_unwrap(inputProps, {}) }, pickAttrs(false))),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...(__VLS_unwrap(toggleProps, {})),
    });
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots.toggle);
    __VLS_1({
        revealed: (revealed.value),
    });
    (configMessages.value?.toggleText ?? defaultPasswordInputMessages.value.toggleText);
    // @ts-ignore
    [invalid, disabled, readonly, revealed, revealed, mergeProps, inputProps, toggleProps, configMessages, defaultPasswordInputMessages,];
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
