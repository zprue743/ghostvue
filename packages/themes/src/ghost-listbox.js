import { createVNode, defineComponent, ref, resolveDynamicComponent, } from 'vue';
import { GhostListbox as GhostUnstyledListbox, } from '@ghostvue/vue';
const propOptions = {
    as: { type: String, default: 'div' },
    multiple: Boolean,
    modelValue: null,
    defaultValue: null,
    selectionFollowsFocus: Boolean,
    selectionBehavior: { type: String, default: 'toggle' },
    orientation: { type: String, default: 'vertical' },
    loop: Boolean,
    disabled: Boolean,
};
const emits = {
    'update:modelValue': (value) => value === undefined ||
        typeof value === 'string' ||
        (Array.isArray(value) && value.every((item) => typeof item === 'string')),
};
// Generic setup overload mirrors the themed GhostSelect so `multiple` infers
// scalar vs string[] v-model payloads on the themed wrapper.
const Listbox = Object.assign(defineComponent((
// Host attributes are type-only: the runtime props option lists the
// declared props, so these stay fallthrough attributes.
props, { attrs, emit, slots, expose }) => {
    const inner = ref(null);
    expose({
        get element() {
            return inner.value?.element ?? null;
        },
        focus(options) {
            inner.value?.focus(options);
        },
        focusOption(value, options) {
            return inner.value?.focusOption(value, options) ?? false;
        },
        blur() {
            inner.value?.blur();
        },
    });
    return () => createVNode(resolveDynamicComponent(GhostUnstyledListbox), {
        ...attrs,
        ...props,
        ref: inner,
        'data-themed': '',
        'onUpdate:modelValue': (next) => {
            emit('update:modelValue', next);
        },
    }, slots);
}, { name: 'GhostListbox', inheritAttrs: false }), { props: propOptions, emits });
/**
 * Themed {@link GhostListbox} root wrapper. Importing it loads the default
 * stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostListbox = Listbox;
