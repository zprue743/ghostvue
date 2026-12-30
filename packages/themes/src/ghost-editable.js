import { defineComponent, h, useTemplateRef } from 'vue';
import { GhostEditable as GhostUnstyledEditable, } from '@ghostvue/vue';
const optionalString = {
    type: String,
    default: undefined,
};
const GhostEditableComponent = defineComponent({
    name: 'GhostEditable',
    inheritAttrs: false,
    props: {
        label: { type: String, required: true },
        modelValue: optionalString,
        defaultValue: optionalString,
        editing: {
            type: Boolean,
            default: undefined,
        },
        defaultEditing: Boolean,
        commitOn: {
            type: String,
            default: 'blur',
        },
        placeholder: optionalString,
        validate: {
            type: Function,
            default: undefined,
        },
        invalid: Boolean,
        disabled: Boolean,
        readonly: Boolean,
        name: optionalString,
        form: optionalString,
        messages: {
            type: Object,
            default: undefined,
        },
        size: { type: String, default: 'md' },
        block: Boolean,
    },
    emits: {
        'update:modelValue': (value) => typeof value === 'string',
        'update:editing': (editing) => typeof editing === 'boolean',
        cancel: (detail) => typeof detail.draft === 'string',
    },
    setup(props, { attrs, emit, expose, slots }) {
        const inner = useTemplateRef('inner');
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus(options) {
                inner.value?.focus(options);
            },
            edit() {
                inner.value?.edit();
            },
            commit: () => inner.value?.commit() ?? true,
            cancel() {
                inner.value?.cancel();
            },
        });
        return () => {
            const { label, size, block, ...editable } = props;
            // `cancel` shares its name with a native DOM event. A record keeps `h()`
            // from resolving to the native-element overload.
            const forwarded = {
                ...attrs,
                ...editable,
                ref: 'inner',
                'data-themed': '',
                // CSS treats a missing attribute as the default (md).
                'data-size': size === 'md' ? undefined : size,
                'data-block': block ? '' : undefined,
                'onUpdate:modelValue': (value) => {
                    emit('update:modelValue', value);
                },
                'onUpdate:editing': (editing) => {
                    emit('update:editing', editing);
                },
                onCancel: (detail) => {
                    emit('cancel', detail);
                },
            };
            return h(GhostUnstyledEditable, { ...forwarded, label }, slots);
        };
    },
});
/** Themed text that turns into a text field in place. */
export const GhostEditable = GhostEditableComponent;
