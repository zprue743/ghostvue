import { createVNode, defineComponent, ref, resolveDynamicComponent, } from 'vue';
import { GhostCombobox as GhostUnstyledCombobox, } from '@ghostvue/vue';
const propOptions = {
    modelValue: {
        type: [String, Array],
        default: undefined,
    },
    defaultValue: {
        type: [String, Array],
        default: undefined,
    },
    multiple: { type: Boolean, default: false },
    virtualized: { type: Boolean, default: false },
    search: { type: String, default: undefined },
    defaultSearch: { type: String, default: '' },
    name: { type: String, default: undefined },
    form: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    allowDeselect: { type: Boolean, default: false },
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    placeholder: { type: String, default: undefined },
    messages: {
        type: Object,
        default: undefined,
    },
};
const emits = {
    'update:modelValue': (value) => value === undefined || typeof value === 'string' || Array.isArray(value),
    'update:search': (query) => typeof query === 'string',
    'update:open': (open) => typeof open === 'boolean',
    search: (payload) => typeof payload.query === 'string' && typeof payload.requestId === 'number',
};
// A generic setup signature, as on the themed GhostSelect, so the
// `update:modelValue` payload follows `multiple`.
const Combobox = Object.assign(defineComponent((props, { attrs, emit, slots, expose }) => {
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
    return () => createVNode(resolveDynamicComponent(GhostUnstyledCombobox), {
        ...attrs,
        ...props,
        ref: inner,
        'onUpdate:modelValue': (next) => {
            emit('update:modelValue', next);
        },
        'onUpdate:search': (next) => {
            emit('update:search', next);
        },
        'onUpdate:open': (next) => {
            emit('update:open', next);
        },
        onSearch: (payload) => {
            emit('search', payload);
        },
    }, slots);
}, { name: 'GhostCombobox', inheritAttrs: false }), { props: propOptions, emits });
/**
 * Themed {@link GhostCombobox} root wrapper. The generic construct signature
 * lets the template checker infer `Multiple` from `multiple`, as on the themed
 * GhostSelect.
 */
export const GhostCombobox = Combobox;
