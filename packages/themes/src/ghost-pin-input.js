import { defineComponent, ref } from 'vue';
import { GhostPinInput as GhostUnstyledPinInput, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostPinInputComponent = defineComponent({
    name: 'GhostPinInput',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: String,
            default: undefined,
        },
        defaultValue: { type: String, default: '' },
        length: { type: Number, default: 6 },
        characters: {
            type: String,
            default: 'numeric',
        },
        mask: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
        readonly: { type: Boolean, default: false },
        invalid: { type: Boolean, default: false },
        required: { type: Boolean, default: false },
        size: { type: String, default: 'md' },
    },
    emits: {
        'update:modelValue': (value) => typeof value === 'string',
        complete: (value) => typeof value === 'string',
    },
    slots: Object,
    setup(props, { emit, expose, slots }) {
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
            clear() {
                inner.value?.clear();
            },
        });
        return () => themedScope(GhostUnstyledPinInput, {
            ref: inner,
            // Omit the model when unset so uncontrolled mode stays intact.
            ...(props.modelValue !== undefined
                ? { modelValue: props.modelValue }
                : {}),
            defaultValue: props.defaultValue,
            length: props.length,
            characters: props.characters,
            mask: props.mask,
            disabled: props.disabled,
            readonly: props.readonly,
            invalid: props.invalid,
            required: props.required,
            'onUpdate:modelValue': (value) => {
                emit('update:modelValue', value);
            },
            onComplete: (value) => {
                emit('complete', value);
            },
            // CSS treats a missing attribute as the default (md).
            'data-size': props.size === 'md' ? undefined : props.size,
        }, slots.cell ? { cell: slots.cell } : {});
    },
});
/** Themed wrapper: one box for each character of the code. */
export const GhostPinInput = GhostPinInputComponent;
