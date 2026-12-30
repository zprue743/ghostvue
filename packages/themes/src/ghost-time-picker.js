import { defineComponent, h } from 'vue';
import { GhostTimePicker as GhostUnstyledTimePicker, } from '@ghostvue/vue';
const optional = (type) => ({
    type: type,
    default: undefined,
});
const GhostTimePickerComponent = defineComponent({
    name: 'GhostTimePicker',
    inheritAttrs: false,
    props: {
        // `null` is a controlled empty value; only `undefined` is uncontrolled.
        modelValue: optional(Object),
        defaultValue: {
            type: Object,
            default: null,
        },
        open: optional(Boolean),
        defaultOpen: { type: Boolean, default: false },
        minValue: optional(Object),
        maxValue: optional(Object),
        step: { type: Number, default: 1 },
        listStep: { type: Number, default: 30 },
        isTimeDisabled: optional(Function),
        // Unset must reach the headless root, so a config provider can apply.
        locale: optional(String),
        hourCycle: optional(String),
        disabled: { type: Boolean, default: false },
        readonly: { type: Boolean, default: false },
        required: { type: Boolean, default: false },
        invalid: { type: Boolean, default: false },
        name: optional(String),
        form: optional(String),
        messages: optional(Object),
    },
    emits: {
        'update:modelValue': (value) => value === null || typeof value === 'object',
        'update:open': (open) => typeof open === 'boolean',
    },
    slots: Object,
    setup(props, { attrs, emit, slots }) {
        return () => h('span', { class: 'ghost-themed-scope' }, [
            h(GhostUnstyledTimePicker, {
                ...attrs,
                ...props,
                'onUpdate:modelValue': (next) => {
                    emit('update:modelValue', next);
                },
                'onUpdate:open': (next) => {
                    emit('update:open', next);
                },
            }, slots),
        ]);
    },
});
/** Themed {@link GhostTimePicker} root: a scope that adds no box of its own. */
export const GhostTimePicker = GhostTimePickerComponent;
