import { defineComponent, ref } from 'vue';
import { GhostInput as GhostUnstyledInput, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostInputComponent = defineComponent({
    name: 'GhostInput',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: String,
            default: undefined,
        },
        defaultValue: { type: String, default: '' },
        type: { type: String, default: 'text' },
        disabled: { type: Boolean, default: false },
        readonly: { type: Boolean, default: false },
        invalid: { type: Boolean, default: false },
        required: { type: Boolean, default: false },
        size: { type: String, default: 'md' },
        block: { type: Boolean, default: false },
    },
    emits: {
        'update:modelValue': (value) => typeof value === 'string',
    },
    setup(props, { emit, expose }) {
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
        return () => themedScope(GhostUnstyledInput, {
            ref: inner,
            // Omit modelValue when unset so uncontrolled mode stays intact.
            ...(props.modelValue !== undefined
                ? { modelValue: props.modelValue }
                : {}),
            defaultValue: props.defaultValue,
            type: props.type,
            disabled: props.disabled,
            readonly: props.readonly,
            invalid: props.invalid,
            required: props.required,
            'onUpdate:modelValue': (value) => {
                emit('update:modelValue', value);
            },
            // CSS treats missing attributes as the defaults (md).
            'data-size': props.size === 'md' ? undefined : props.size,
            'data-block': props.block ? '' : undefined,
        });
    },
});
/**
 * Themed wrapper: visual props as `data-*`, instance-scoped CSS. Behavior stays
 * on the unstyled primitive; native attrs fall through.
 */
export const GhostInput = GhostInputComponent;
