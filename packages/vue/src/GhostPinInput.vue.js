import { mergeProps, useAttrs, useTemplateRef } from 'vue';
import { useGhostPinInput } from './use-ghost-pin-input';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: '',
    length: 6,
    characters: 'numeric',
    mask: false,
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const element = useTemplateRef('element');
const { rootProps, inputProps, cells, clear } = useGhostPinInput({
    modelValue: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    length: () => props.length,
    characters: () => props.characters,
    mask: () => props.mask,
    disabled: () => props.disabled,
    readonly: () => props.readonly,
    invalid: () => props.invalid,
    required: () => props.required,
    element,
    onChange: (value) => {
        emit('update:modelValue', value);
    },
    onComplete: (value) => {
        emit('complete', value);
    },
});
/**
 * Attributes of the root. The visual one and the consumer's `<style scoped>`
 * id come from the themed wrapper and belong beside `class`.
 */
const ROOT_ATTRIBUTE = /^(?:class|style|data-size|data-v-.+)$/;
/**
 * Owned by the component. `maxlength` would cut `123-456` before its hyphen is
 * removed, and `minlength` is not checked after a script writes the value.
 */
const OWNED_ATTRIBUTE = /^(?:type|pattern|minlength|maxlength)$/i;
/**
 * Cells come after the input and are positioned, so they cover the background
 * that the browser gives a filled input. A press goes through to the input.
 */
const CELL_STYLE = { pointerEvents: 'none', position: 'relative' };
// Called from the template, not computed: a spread of `attrs` tracks no key
// that is still absent.
function pickAttrs(forRoot) {
    return Object.fromEntries(Object.entries(attrs).filter(([key]) => !OWNED_ATTRIBUTE.test(key) && ROOT_ATTRIBUTE.test(key) === forRoot));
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
    clear,
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: '',
    length: 6,
    characters: 'numeric',
    mask: false,
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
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
        ...(__VLS_unwrap(mergeProps, {})({ ...__VLS_unwrap(rootProps, {}) }, pickAttrs(true))),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ref: "element",
        ...(__VLS_unwrap(mergeProps, {})({ ...__VLS_unwrap(inputProps, {}) }, pickAttrs(false))),
    });
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(cells, {})));
    for (const [cell] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (cell.index),
            'data-part': "cell",
            'aria-hidden': "true",
            'data-active': (cell.active ? '' : undefined),
            'data-filled': (cell.filled ? '' : undefined),
            ...{ style: (__VLS_unwrap(CELL_STYLE, {})) },
        });
        const __VLS_2 = __VLS_asFunctionalSlot(__VLS_slots.cell);
        __VLS_2({
            ...(cell),
        });
        (cell.character);
        // @ts-ignore
        [mergeProps, mergeProps, rootProps, inputProps, cells, CELL_STYLE,];
    }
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
