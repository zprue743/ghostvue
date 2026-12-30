import { defineComponent, h } from 'vue';
import { GhostDateTimePicker as GhostUnstyledDateTimePicker, } from '@ghostvue/vue';
const optional = (type) => ({
    type: type,
    default: undefined,
});
const GhostDateTimePickerComponent = defineComponent({
    name: 'GhostDateTimePicker',
    inheritAttrs: false,
    props: {
        timeZone: optional(String),
        // `null` is a controlled empty value; only `undefined` is uncontrolled.
        modelValue: optional(Object),
        defaultValue: optional(Object),
        minValue: optional(Object),
        maxValue: optional(Object),
        isDateDisabled: optional(Function),
        isTimeDisabled: optional(Function),
        step: { type: Number, default: 1 },
        listStep: { type: Number, default: 30 },
        hourCycle: optional(String),
        weekStartsOn: optional(Number),
        today: optional(Object),
        defaultVisibleMonth: optional(Object),
        parseDate: optional(Function),
        formatDate: optional(Function),
        // Unset must reach the headless root, so a config provider can apply.
        locale: optional(String),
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
    },
    setup(props, { attrs, emit, slots }) {
        return () => h('span', { class: 'ghost-themed-scope' }, [
            h(GhostUnstyledDateTimePicker, {
                ...attrs,
                ...props,
                'onUpdate:modelValue': (next) => {
                    emit('update:modelValue', next);
                },
            }, slots),
        ]);
    },
});
/**
 * Themed {@link GhostDateTimePicker} root: a scope that adds no box of its own.
 * `timeZone` types the value, as on the unstyled root.
 */
export const GhostDateTimePicker = GhostDateTimePickerComponent;
