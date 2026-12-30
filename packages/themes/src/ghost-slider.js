import { defineComponent, normalizeStyle, ref, } from 'vue';
import { GhostSlider as GhostUnstyledSlider, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
/*
 * The headless root carries no inline display or size, so a flex column such
 * as GhostField stretches a horizontal slider and an `inline-size` from a
 * consumer class applies. The wrapper hands the headless default length to the
 * recipe as a content width (see ghost-slider.css), so other containers keep
 * 12rem. Keep the length in sync with GhostSlider.vue in @ghostvue/vue.
 * Vertical sliders keep the headless size.
 */
const HORIZONTAL_CONTENT_SIZE = {
    '--_ghost-slider-content-inline-size': '12rem',
};
const propOptions = {
    modelValue: {
        type: [Number, Array],
        default: undefined,
    },
    defaultValue: {
        type: [Number, Array],
        default: undefined,
    },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    step: { type: Number, default: 1 },
    range: { type: Boolean, default: false },
    orientation: {
        type: String,
        default: 'horizontal',
    },
    disabled: { type: Boolean, default: false },
    name: { type: String, default: undefined },
    nameMax: { type: String, default: undefined },
    form: { type: String, default: undefined },
    valueText: { type: String, default: undefined },
    formatValue: {
        type: Function,
        default: undefined,
    },
    messages: {
        type: Object,
        default: undefined,
    },
    size: { type: String, default: 'md' },
    tone: { type: String, default: 'accent' },
};
const emits = {
    'update:modelValue': (value) => typeof value === 'number' || Array.isArray(value),
    commit: (value) => typeof value === 'number' || Array.isArray(value),
};
// A generic setup signature, as on the themed GhostSelect, so the
// `update:modelValue` payload follows `range`. Typing only the exported
// construct signature is not enough: the template checker would still read
// the payload from a non-generic `emits` option.
const Slider = Object.assign(defineComponent((
// Host attributes are type-only: the runtime props option lists the
// declared props, so these stay fallthrough attributes on the headless
// root.
props, { attrs, emit, slots, expose }) => {
    const themedScope = useThemedScopeWrapper('contents');
    const inner = ref(null);
    expose({
        get element() {
            return inner.value?.element ?? null;
        },
        get value() {
            return inner.value?.value ?? props.min ?? 0;
        },
        focus(options) {
            inner.value?.focus(options);
        },
        blur() {
            inner.value?.blur();
        },
    });
    return () => themedScope(GhostUnstyledSlider, {
        ref: inner,
        ...(props.modelValue === undefined
            ? {}
            : { modelValue: props.modelValue }),
        ...(props.defaultValue === undefined
            ? {}
            : { defaultValue: props.defaultValue }),
        min: props.min,
        max: props.max,
        step: props.step,
        range: props.range,
        orientation: props.orientation,
        disabled: props.disabled,
        ...(props.name ? { name: props.name } : {}),
        ...(props.nameMax ? { nameMax: props.nameMax } : {}),
        ...(props.form ? { form: props.form } : {}),
        ...(props.valueText ? { valueText: props.valueText } : {}),
        ...(props.formatValue ? { formatValue: props.formatValue } : {}),
        ...(props.messages ? { messages: props.messages } : {}),
        'data-size': props.size === 'md' ? undefined : props.size,
        'data-tone': props.tone === 'accent' ? undefined : props.tone,
        // The array form puts the consumer style, string or object, after
        // the recipe length so it wins.
        ...(props.orientation === 'horizontal'
            ? {
                style: normalizeStyle([HORIZONTAL_CONTENT_SIZE, attrs.style]),
            }
            : {}),
        'onUpdate:modelValue': (next) => {
            emit('update:modelValue', next);
        },
        onCommit: (next) => {
            emit('commit', next);
        },
    }, slots);
}, { name: 'GhostSlider', inheritAttrs: false }), { props: propOptions, emits });
/**
 * Themed {@link GhostSlider}. The generic construct signature lets the
 * template checker infer `Range` from `range`, as on the themed GhostSelect.
 */
export const GhostSlider = Slider;
