import { defineComponent, ref } from 'vue';
import { GhostTransfer as GhostUnstyledTransfer, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const propOptions = {
    items: { type: Array, required: true },
    modelValue: null,
    defaultValue: null,
    sourceLabel: { type: String, required: true },
    targetLabel: { type: String, required: true },
    filterable: Boolean,
    filter: Function,
    disabled: Boolean,
    invalid: Boolean,
    name: String,
    form: String,
    messages: Object,
    size: { type: String, default: 'md' },
};
const emits = {
    'update:modelValue': (value) => Array.isArray(value),
};
const Transfer = Object.assign(defineComponent((
// Host attributes are type-only: the runtime props option lists the
// declared props, so these stay fallthrough attributes.
props, { emit, slots, expose }) => {
    const themedScope = useThemedScopeWrapper('contents');
    const inner = ref(null);
    expose({
        get element() {
            return inner.value?.element ?? null;
        },
        focus(options) {
            inner.value?.focus(options);
        },
    });
    return () => {
        const { size, ...transfer } = props;
        return themedScope(GhostUnstyledTransfer, {
            ...transfer,
            ref: inner,
            // CSS treats a missing attribute as the default (md).
            'data-size': size === 'md' ? undefined : size,
            'onUpdate:modelValue': (value) => {
                emit('update:modelValue', value);
            },
        }, slots);
    };
}, { name: 'GhostTransfer', inheritAttrs: false }), { props: propOptions, emits });
/** Themed pair of lists that assigns items by moving them. */
export const GhostTransfer = Transfer;
