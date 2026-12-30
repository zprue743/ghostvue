import { defineComponent, ref } from 'vue';
import { GhostRadioGroup as GhostUnstyledRadioGroup, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostRadioGroupComponent = defineComponent({
    name: 'GhostRadioGroup',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: String,
            default: undefined,
        },
        defaultValue: {
            type: String,
            default: undefined,
        },
        name: { type: String, default: undefined },
        disabled: { type: Boolean, default: false },
        required: { type: Boolean, default: false },
        invalid: { type: Boolean, default: false },
        orientation: {
            type: String,
            default: 'vertical',
        },
        size: { type: String, default: 'md' },
    },
    emits: {
        'update:modelValue': (value) => typeof value === 'string',
    },
    setup(props, { slots, emit, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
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
        return () => themedScope(GhostUnstyledRadioGroup, {
            ref: inner,
            ...(props.modelValue !== undefined
                ? { modelValue: props.modelValue }
                : {}),
            defaultValue: props.defaultValue,
            name: props.name,
            disabled: props.disabled,
            required: props.required,
            invalid: props.invalid,
            orientation: props.orientation,
            'data-size': props.size === 'md' ? undefined : props.size,
            'onUpdate:modelValue': (value) => {
                emit('update:modelValue', value);
            },
        }, slots);
    },
});
/**
 * Themed radio group: layout tokens only. Behavior stays on unstyled parts.
 */
export const GhostRadioGroup = GhostRadioGroupComponent;
export { GhostRadioCard } from './ghost-radio-card';
export { GhostRadioGroupItem, } from './ghost-radio-group-item';
