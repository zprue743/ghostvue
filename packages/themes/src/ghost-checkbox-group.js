import { defineComponent, shallowRef, } from 'vue';
import { GhostCheckboxGroup as GhostUnstyledCheckboxGroup, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const propOptions = {
    modelValue: null,
    defaultValue: null,
    name: String,
    disabled: Boolean,
    invalid: Boolean,
    as: {
        type: [String, Object, Function],
        default: 'fieldset',
    },
};
const emits = {
    'update:modelValue': (value) => Array.isArray(value),
};
// Vue infers the generic value union from setup. Attach runtime prop/emit
// options separately so constructors do not collapse TValue to string.
const CheckboxGroup = Object.assign(defineComponent((
// Host attributes are type-only: `propOptions` below is the runtime
// prop list, so they stay fallthrough attributes on the fieldset.
props, { emit, expose, slots }) => {
    const themedScope = useThemedScopeWrapper('contents');
    const inner = shallowRef(null);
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
    return () => themedScope(GhostUnstyledCheckboxGroup, {
        ref: inner,
        ...(props.modelValue !== undefined
            ? { modelValue: props.modelValue }
            : {}),
        ...(props.defaultValue !== undefined
            ? { defaultValue: props.defaultValue }
            : {}),
        name: props.name,
        disabled: props.disabled,
        invalid: props.invalid,
        as: props.as,
        'onUpdate:modelValue': (value) => {
            emit('update:modelValue', value);
        },
    }, slots);
}, { name: 'GhostCheckboxGroup', inheritAttrs: false }), { props: propOptions, emits });
/**
 * Themed checkbox group: `.ghost-themed-scope` plus fieldset reset and vertical
 * stack gap. Adds no visual props or per-component tokens.
 */
export const GhostCheckboxGroup = CheckboxGroup;
export { GhostCheckboxCard, } from './ghost-checkbox-card';
