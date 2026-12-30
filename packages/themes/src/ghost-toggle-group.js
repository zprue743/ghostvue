import { defineComponent, h, ref, } from 'vue';
import { GhostToggleGroup as GhostUnstyledToggleGroup, } from '@ghostvue/vue';
const propOptions = {
    type: { type: String, default: 'single' },
    modelValue: {
        type: [String, Array],
        default: undefined,
    },
    defaultValue: {
        type: [String, Array],
        default: undefined,
    },
    orientation: {
        type: String,
        default: 'horizontal',
    },
    dir: {
        type: String,
        default: undefined,
    },
    as: {
        type: [String, Object, Function],
        default: 'div',
    },
    disabled: { type: Boolean, default: false },
    size: { type: String, default: 'md' },
};
const emits = {
    'update:modelValue': (value) => value === undefined || typeof value === 'string' || Array.isArray(value),
};
// A generic setup signature, as on the themed GhostTree, so the
// `update:modelValue` payload follows `type` and the bound model.
const ToggleGroup = Object.assign(defineComponent((
// Host attributes are type-only, so they stay fallthrough attributes.
props, { attrs, emit, slots, expose }) => {
    const inner = ref(null);
    expose({
        get element() {
            return inner.value?.element ?? null;
        },
        focus(options) {
            inner.value?.focus(options);
        },
        blur() {
            inner.value?.blur();
        },
    });
    return () => h(GhostUnstyledToggleGroup, {
        ...attrs,
        ref: inner,
        type: props.type,
        modelValue: props.modelValue,
        defaultValue: props.defaultValue,
        orientation: props.orientation,
        dir: props.dir,
        as: props.as,
        disabled: props.disabled,
        'data-themed': '',
        // CSS treats a missing attribute as `md`, as GhostButton does.
        'data-size': props.size === 'md' ? undefined : props.size,
        'onUpdate:modelValue': (value) => {
            emit('update:modelValue', value);
        },
    }, slots);
}, { name: 'GhostToggleGroup', inheritAttrs: false }), { props: propOptions, emits });
/**
 * Themed {@link GhostToggleGroup} wrapper. The generic construct signature lets
 * the template checker infer the model type.
 */
export const GhostToggleGroup = ToggleGroup;
