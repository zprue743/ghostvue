import { defineComponent, h, } from 'vue';
import { GhostDatePicker as GhostUnstyledDatePicker, } from '@ghostvue/vue';
const optional = (type) => ({
    type: type,
    default: undefined,
});
const propOptions = {
    selectionMode: {
        type: String,
        default: 'single',
    },
    // `null` is forwarded as a controlled empty value; only `undefined`
    // leaves the headless root uncontrolled.
    modelValue: optional(Object),
    defaultValue: {
        type: Object,
        default: null,
    },
    open: optional(Boolean),
    defaultOpen: { type: Boolean, default: false },
    minValue: optional(Object),
    maxValue: optional(Object),
    isDateDisabled: optional(Function),
    validateRange: optional(Function),
    // Unset must reach the headless root, so a config provider can apply.
    locale: {
        type: String,
        default: undefined,
    },
    weekStartsOn: optional(Number),
    today: optional(Object),
    defaultVisibleMonth: optional(Object),
    parse: optional(Function),
    format: optional(Function),
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    name: optional(String),
    startName: optional(String),
    endName: optional(String),
    form: optional(String),
    messages: optional(Object),
    formatHint: optional(String),
    validationMessage: optional(Function),
};
const emits = {
    'update:modelValue': (value) => value === null || typeof value === 'object',
    'update:open': (open) => typeof open === 'boolean',
};
// A generic setup signature, as on the themed GhostSlider, so the
// `update:modelValue` payload follows `selectionMode`.
const DatePicker = Object.assign(defineComponent((props, { attrs, emit, slots }) => () => h('span', { class: 'ghost-themed-scope' }, [
    h(GhostUnstyledDatePicker, {
        ...attrs,
        ...props,
        'onUpdate:modelValue': (next) => {
            emit('update:modelValue', next);
        },
        'onUpdate:open': (next) => {
            emit('update:open', next);
        },
    }, slots),
]), { name: 'GhostDatePicker', inheritAttrs: false }), { props: propOptions, emits });
/**
 * Themed {@link GhostDatePicker} root. Wraps the renderless headless root in a
 * `display: contents` `.ghost-themed-scope` so inputs and the trigger pick up
 * the recipe; behavior and form ownership stay on the unstyled primitive.
 */
export const GhostDatePicker = DatePicker;
