import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue';
import { logGhostCode } from './dev-codes';
import { useNativeFormReset } from './form-reset';
import { useConfigMessages } from './ghost-config-provider';
import { defaultGhostRatingMessages, } from './ghost-rating';
import { useControllableState } from './use-controllable-state';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: null,
    max: 5,
    clearable: false,
    readonly: false,
    disabled: false,
    required: false,
    invalid: false,
    name: undefined,
    form: undefined,
    messages: undefined,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const root = useTemplateRef('root');
const ratingId = useGhostId('ghost-rating');
const groupName = computed(() => props.name ?? `${ratingId.value}-name`);
// Captured once, so a later defaultValue does not move the reset baseline.
const resetValue = props.defaultValue;
const score = useControllableState({
    prop: () => props.modelValue,
    defaultValue: resetValue,
    onChange: (value) => {
        emit('update:modelValue', value);
    },
});
const isValidMax = (max) => Number.isInteger(max) && max >= 1 && max <= 10;
const steps = computed(() => (isValidMax(props.max) ? props.max : 5));
/** The score that is shown. The supplied one is never rewritten. */
const shown = computed(() => {
    const value = score.value;
    if (value === null || !Number.isFinite(value))
        return null;
    if (props.readonly)
        return Math.min(Math.max(value, 0), steps.value);
    // A form submits only whole steps, so nothing else may look like a score.
    return Number.isInteger(value) && value >= 1 && value <= steps.value
        ? value
        : null;
});
const configMessages = useConfigMessages('rating', () => props.messages);
const text = computed(() => ({
    ...defaultGhostRatingMessages,
    ...configMessages.value,
}));
const valueText = computed(() => shown.value === null
    ? text.value.empty
    : text.value.valueLabel(shown.value, steps.value));
const hovered = shallowRef(null);
const preview = computed(() => props.disabled || props.readonly || hovered.value === null
    ? null
    : Math.min(hovered.value, steps.value));
const marks = computed(() => Array.from({ length: steps.value }, (_, index) => {
    const fill = (preview.value ?? shown.value ?? 0) - index;
    return {
        value: index + 1,
        // Rounded, because 3.7 - 3 is not 0.7 in floating point.
        fill: Math.round(Math.min(Math.max(fill, 0), 1) * 1000) / 1000,
        preview: preview.value !== null,
    };
}));
const radios = () => Array.from(root.value?.querySelectorAll('input[type="radio"]') ?? []);
/** Matches the radios to the score after a refused change, a clear or a reset. */
function syncRadios() {
    for (const radio of radios()) {
        const checked = Number(radio.value) === shown.value;
        if (radio.checked !== checked)
            radio.checked = checked;
    }
}
function setScore(value) {
    score.value = value;
    void nextTick(syncRadios);
}
function clear() {
    // The pointer is still over the mark, and a preview would hide the change.
    hovered.value = null;
    setScore(null);
}
function onChoose(event, value) {
    // Chromium also reports a change when a clear unchecked the clicked radio.
    if (event.target.checked)
        setScore(value);
}
function onRadioClick(value) {
    // The click comes before the change, so the score is still the previous one.
    if (props.clearable && shown.value === value)
        clear();
}
function onPointerEnter(event, value) {
    if (event.pointerType !== 'touch')
        hovered.value = value;
}
// Only Firefox clicks a checked radio on Space, so the key clears by itself.
let isSpaceClearing = false;
function onRadioKeydown(event, value) {
    if (!props.clearable ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey)
        return;
    if (event.key === ' ') {
        if (!event.repeat)
            isSpaceClearing = shown.value === value;
        if (isSpaceClearing)
            event.preventDefault();
    }
    else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        clear();
    }
    else if (steps.value === 1 && event.key.startsWith('Arrow')) {
        // Firefox clicks the only radio again, which would clear it.
        event.preventDefault();
    }
}
function onRadioKeyup(event) {
    if (event.key !== ' ' || !isSpaceClearing)
        return;
    isSpaceClearing = false;
    event.preventDefault();
    clear();
}
watch([shown, steps], syncRadios, { flush: 'post' });
watch(() => props.readonly, (readonly) => {
    // Before the render that removes the radios, one of which can have focus.
    const element = root.value;
    if (readonly && element?.contains(element.ownerDocument.activeElement))
        void nextTick(() => {
            element.focus({ preventScroll: true });
        });
});
useNativeFormReset(() => root.value?.querySelector('input') ?? null, () => {
    setScore(resetValue);
});
if (process.env.NODE_ENV !== 'production') {
    watch(() => props.max, (max) => {
        if (!isValidMax(max))
            logGhostCode('GHOST192', { max: String(max) });
    }, { immediate: true });
    watch([score, steps, () => props.readonly], ([value, max, readonly]) => {
        if (value === null ||
            (readonly ? Number.isFinite(value) : shown.value !== null))
            return;
        logGhostCode('GHOST193', { value: String(value), max: String(max) });
    }, { immediate: true });
}
const state = computed(() => {
    if (props.disabled)
        return 'disabled';
    if (props.readonly)
        return 'readonly';
    return props.invalid ? 'invalid' : undefined;
});
let __VLS_exposed;
defineExpose({
    get element() {
        return root.value;
    },
    focus(options) {
        const inputs = radios();
        (inputs.find((radio) => radio.checked) ?? inputs[0])?.focus(options);
    },
    blur() {
        radios()
            .find((radio) => radio === radio.ownerDocument.activeElement)
            ?.blur();
    },
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: null,
    max: 5,
    clearable: false,
    readonly: false,
    disabled: false,
    required: false,
    invalid: false,
    name: undefined,
    form: undefined,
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
    __VLS_withDotValue(hovered, {});
    __VLS_withDotValue(preview, {});
    __VLS_withDotValue(score, {});
    __VLS_withDotValue(shown, {});
    __VLS_withDotValue(isSpaceClearing, {});
    __VLS_withDotValue(text, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ onPointerleave: (...[$event]) => {
                void $event;
                return (hovered.value = null);
                // @ts-ignore
                [hovered,];
            } },
        ref: "root",
        ...({
            ...__VLS_ctx.$attrs,
            ...(__VLS_ctx.readonly
                ? {
                    role: 'img',
                    tabindex: -1,
                    ...(__VLS_ctx.$attrs['aria-labelledby']
                        ? {
                            'aria-labelledby': `${__VLS_ctx.$attrs['aria-labelledby']} ${__VLS_unwrap(ratingId, {})}-value`,
                        }
                        : {
                            'aria-label': [__VLS_ctx.$attrs['aria-label'], __VLS_unwrap(valueText, {})]
                                .filter(Boolean)
                                .join(', '),
                        }),
                }
                : {
                    role: 'radiogroup',
                    ...(__VLS_ctx.required && { 'aria-required': 'true' }),
                    ...(__VLS_ctx.invalid && { 'aria-invalid': 'true' }),
                    ...(__VLS_ctx.disabled && { 'aria-disabled': 'true' }),
                }),
        }),
        ...{ class: "ghost-rating" },
        'data-part': "root",
        'data-state': (__VLS_unwrap(state, {})),
        'data-preview': (preview.value === null ? undefined : ''),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-rating']} */ ;
    if (__VLS_ctx.readonly) {
        const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(marks, {})));
        for (const [mark] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                key: (mark.value),
                'data-part': "item",
                'aria-hidden': "true",
                ...{ style: ({ '--ghost-rating-fill': mark.fill }) },
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "indicator",
            });
            const __VLS_2 = __VLS_asFunctionalSlot(__VLS_slots.item);
            __VLS_2({
                ...(mark),
            });
            // @ts-ignore
            [$attrs, $attrs, $attrs, $attrs, readonly, readonly, ratingId, valueText, required, invalid, disabled, state, preview, marks,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (`${__VLS_unwrap(ratingId, {})}-value`),
            hidden: true,
        });
        (__VLS_unwrap(valueText, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            type: "hidden",
            name: (__VLS_ctx.name),
            form: (__VLS_ctx.form),
            value: (score.value ?? ''),
            disabled: (__VLS_ctx.disabled || shown.value === null),
        });
    }
    else {
        const __VLS_3 = __VLS_tryAsConstant((__VLS_unwrap(marks, {})));
        for (const [mark] of __VLS_vFor(__VLS_nonNull(__VLS_3))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                ...{ onPointerenter: (...[$event]) => {
                        void $event;
                        if (!!(__VLS_ctx.readonly))
                            throw 0;
                        return (onPointerEnter($event, mark.value));
                        // @ts-ignore
                        [ratingId, valueText, disabled, marks, name, form, score, shown,];
                    } },
                key: (mark.value),
                'data-part': "item",
                ...{ style: ({ '--ghost-rating-fill': mark.fill }) },
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                ...{ onChange: (...[$event]) => {
                        void $event;
                        if (!!(__VLS_ctx.readonly))
                            throw 0;
                        return (onChoose($event, mark.value));
                        // @ts-ignore
                        [];
                    } },
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!!(__VLS_ctx.readonly))
                            throw 0;
                        return (onRadioClick(mark.value));
                        // @ts-ignore
                        [];
                    } },
                ...{ onKeydown: (...[$event]) => {
                        void $event;
                        if (!!(__VLS_ctx.readonly))
                            throw 0;
                        return (onRadioKeydown($event, mark.value));
                        // @ts-ignore
                        [];
                    } },
                ...{ onKeyup: (onRadioKeyup) },
                ...{ onBlur: (...[$event]) => {
                        void $event;
                        __VLS_withDotValue(isSpaceClearing, {});
                        if (!!(__VLS_ctx.readonly))
                            throw 0;
                        return (isSpaceClearing.value = false);
                        // @ts-ignore
                        [isSpaceClearing,];
                    } },
                type: "radio",
                'data-part': "control",
                name: (__VLS_unwrap(groupName, {})),
                form: (__VLS_ctx.form),
                value: (mark.value),
                checked: (mark.value === shown.value),
                disabled: (__VLS_ctx.disabled),
                required: (__VLS_ctx.required),
                'aria-label': (text.value.valueLabel(mark.value, __VLS_unwrap(steps, {}))),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "indicator",
                'aria-hidden': "true",
            });
            const __VLS_5 = __VLS_asFunctionalSlot(__VLS_slots.item);
            __VLS_5({
                ...(mark),
            });
            // @ts-ignore
            [required, disabled, form, shown, groupName, text, steps,];
        }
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
