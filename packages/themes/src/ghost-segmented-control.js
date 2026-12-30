import { defineComponent, h, ref, } from 'vue';
import { GhostSegmentedControl as GhostUnstyledSegmentedControl, } from '@ghostvue/vue';
const propOptions = {
    modelValue: {
        type: String,
        default: undefined,
    },
    defaultValue: {
        type: String,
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
    deselectable: { type: Boolean, default: false },
    size: { type: String, default: 'md' },
};
const emits = {
    'update:modelValue': (value) => value === undefined || typeof value === 'string',
};
// A generic setup signature, as on the themed GhostTree, so the
// `update:modelValue` payload follows the bound model and `deselectable`.
const SegmentedControl = Object.assign(defineComponent((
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
    return () => h(GhostUnstyledSegmentedControl, {
        ...attrs,
        ref: inner,
        modelValue: props.modelValue,
        defaultValue: props.defaultValue,
        orientation: props.orientation,
        dir: props.dir,
        as: props.as,
        disabled: props.disabled,
        deselectable: props.deselectable,
        'data-themed': '',
        // CSS treats a missing attribute as `md`, as GhostButton does.
        'data-size': props.size === 'md' ? undefined : props.size,
        'onUpdate:modelValue': (value) => {
            emit('update:modelValue', value);
        },
    }, slots);
}, { name: 'GhostSegmentedControl', inheritAttrs: false }), { props: propOptions, emits });
/**
 * Themed {@link GhostSegmentedControl} wrapper. The generic construct signature
 * lets the template checker infer the model type.
 */
export const GhostSegmentedControl = SegmentedControl;
