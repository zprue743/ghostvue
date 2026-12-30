import { defineComponent, ref } from 'vue';
import { GhostTextarea as GhostUnstyledTextarea, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostTextareaComponent = defineComponent({
    name: 'GhostTextarea',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: String,
            default: undefined,
        },
        defaultValue: { type: String, default: '' },
        disabled: { type: Boolean, default: false },
        readonly: { type: Boolean, default: false },
        invalid: { type: Boolean, default: false },
        required: { type: Boolean, default: false },
        rows: { type: Number, default: 2 },
        maxRows: {
            type: Number,
            default: undefined,
        },
        autoResize: { type: Boolean, default: false },
        submitOnEnter: { type: Boolean, default: false },
        size: { type: String, default: 'md' },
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
        return () => themedScope(GhostUnstyledTextarea, {
            ref: inner,
            // Omit unset optionals so exactOptionalPropertyTypes stays satisfied
            // and uncontrolled v-model still applies.
            ...(props.modelValue === undefined
                ? {}
                : { modelValue: props.modelValue }),
            defaultValue: props.defaultValue,
            disabled: props.disabled,
            readonly: props.readonly,
            invalid: props.invalid,
            required: props.required,
            rows: props.rows,
            ...(props.maxRows === undefined ? {} : { maxRows: props.maxRows }),
            autoResize: props.autoResize,
            // Consumer `onKeydown` stays in attrs, so the unstyled textarea
            // still runs it before its submitOnEnter handler (SE5).
            submitOnEnter: props.submitOnEnter,
            // CSS treats a missing hook as md.
            'data-size': props.size === 'md' ? undefined : props.size,
            'onUpdate:modelValue': (value) => {
                emit('update:modelValue', value);
            },
        });
    },
});
/**
 * Themed wrapper: visual size as `data-size`, instance-scoped CSS. Behavior
 * stays on the unstyled primitive; native attrs fall through.
 */
export const GhostTextarea = GhostTextareaComponent;
