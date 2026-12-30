import { defineComponent, h, useTemplateRef, } from 'vue';
import { GhostTagsInput as GhostUnstyledTagsInput, } from '@ghostvue/vue';
const GhostTagsInputComponent = defineComponent({
    name: 'GhostTagsInput',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: Array,
            default: undefined,
        },
        defaultValue: {
            type: Array,
            default: () => [],
        },
        delimiters: {
            type: Array,
            default: () => [],
        },
        name: { type: String, default: undefined },
        disabled: Boolean,
        readonly: Boolean,
        required: Boolean,
        invalid: Boolean,
        messages: {
            type: Object,
            default: undefined,
        },
        size: { type: String, default: 'md' },
    },
    emits: {
        'update:modelValue': (value) => Array.isArray(value),
    },
    slots: Object,
    setup(props, { attrs, emit, expose, slots }) {
        const inner = useTemplateRef('inner');
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus() {
                inner.value?.focus();
            },
            blur() {
                inner.value?.blur();
            },
        });
        return () => {
            const { size, ...forwarded } = props;
            return h(GhostUnstyledTagsInput, {
                ...attrs,
                ...forwarded,
                ref: 'inner',
                'data-themed': '',
                // CSS treats a missing attribute as the default (md).
                'data-size': size === 'md' ? undefined : size,
                'onUpdate:modelValue': (value) => {
                    emit('update:modelValue', value);
                },
            }, slots);
        };
    },
});
/** The themed free-form tag editor, backed by the headless form control. */
export const GhostTagsInput = GhostTagsInputComponent;
