import { defineComponent, h, ref, } from 'vue';
import { GhostTree as GhostUnstyledTree, } from '@ghostvue/vue';
const propOptions = {
    as: {
        type: [String, Object, Function],
        default: 'ul',
    },
    selectionMode: {
        type: String,
        default: 'single',
    },
    modelValue: {
        type: [String, Array],
        default: undefined,
    },
    defaultValue: {
        type: [String, Array],
        default: undefined,
    },
    expanded: {
        type: Array,
        default: undefined,
    },
    defaultExpanded: {
        type: Array,
        default: () => [],
    },
    allowDeselect: { type: Boolean, default: false },
    checkable: { type: Boolean, default: false },
    expandOnClick: { type: Boolean, default: true },
    loop: { type: Boolean, default: false },
    dir: {
        type: String,
        default: undefined,
    },
    disabled: { type: Boolean, default: false },
};
const emits = {
    'update:modelValue': (value) => value === undefined || typeof value === 'string' || Array.isArray(value),
    'update:expanded': (expanded) => Array.isArray(expanded),
    select: (payload) => typeof payload === 'object',
    toggle: (payload) => typeof payload === 'object',
};
// A generic setup signature, as on the themed GhostSlider, so the
// `update:modelValue` payload follows `selectionMode` and `allowDeselect`.
const Tree = Object.assign(defineComponent((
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
    // `select` / `toggle` share names with native DOM events. Keeping their
    // forwarders out of the literal props object stops TypeScript from
    // resolving `h()` to the intrinsic-element overload.
    const semanticEventForwarders = {
        onSelect: (payload) => {
            emit('select', payload);
        },
        onToggle: (payload) => {
            emit('toggle', payload);
        },
    };
    return () => h(GhostUnstyledTree, {
        ...attrs,
        ...props,
        ref: inner,
        'data-themed': '',
        'onUpdate:modelValue': (next) => {
            emit('update:modelValue', next);
        },
        'onUpdate:expanded': (next) => {
            emit('update:expanded', next);
        },
        ...semanticEventForwarders,
    }, slots);
}, { name: 'GhostTree', inheritAttrs: false }), { props: propOptions, emits });
/**
 * Themed {@link GhostTree} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 * The generic construct signature lets the template checker infer the model type.
 */
export const GhostTree = Tree;
