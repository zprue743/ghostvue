import { createVNode, defineComponent, ref, resolveDynamicComponent, } from 'vue';
import { GhostSelect as GhostUnstyledSelect, } from '@ghostvue/vue';
const propOptions = {
    multiple: Boolean,
    modelValue: null,
    defaultValue: null,
    name: String,
    form: String,
    disabled: Boolean,
    required: Boolean,
    invalid: Boolean,
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    placeholder: String,
    messages: Object,
};
const emits = {
    'update:modelValue': (value) => value === undefined ||
        typeof value === 'string' ||
        (Array.isArray(value) && value.every((item) => typeof item === 'string')),
    'update:open': (open) => typeof open === 'boolean',
};
// Generic setup overload mirrors GhostDataTable so `multiple` infers scalar vs
// string[] v-model payloads on the themed wrapper, and a string `defaultValue`
// (`Seed`) narrows the scalar payload as it does on the headless root.
const Select = Object.assign(defineComponent((props, { attrs, emit, slots, expose }) => {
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
    return () => createVNode(resolveDynamicComponent(GhostUnstyledSelect), {
        ...attrs,
        ...props,
        ref: inner,
        'onUpdate:modelValue': (next) => {
            emit('update:modelValue', next);
        },
        'onUpdate:open': (next) => {
            emit('update:open', next);
        },
    }, slots);
}, { name: 'GhostSelect', inheritAttrs: false }), { props: propOptions, emits });
/** Themed {@link GhostSelect} root wrapper. */
export const GhostSelect = Select;
