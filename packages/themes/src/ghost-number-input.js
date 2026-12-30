import { defineComponent, h, ref } from 'vue';
import { GhostNumberInput as GhostUnstyledNumberInput, } from '@ghostvue/vue';
const GhostNumberInputComponent = defineComponent({
    name: 'GhostNumberInput',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: Number,
            default: undefined,
        },
        defaultValue: {
            type: Number,
            default: null,
        },
        min: { type: Number, default: undefined },
        max: { type: Number, default: undefined },
        step: { type: Number, default: 1 },
        outOfRange: {
            type: String,
            default: 'clamp',
        },
        locale: {
            type: String,
            default: undefined,
        },
        formatOptions: {
            type: Object,
            default: undefined,
        },
        disabled: { type: Boolean, default: false },
        readonly: { type: Boolean, default: false },
        invalid: { type: Boolean, default: false },
        required: { type: Boolean, default: false },
        // Unset must reach the headless root, so a config provider can apply.
        messages: {
            type: Object,
            default: undefined,
        },
        decrementLabel: {
            type: String,
            default: undefined,
        },
        incrementLabel: {
            type: String,
            default: undefined,
        },
        size: { type: String, default: 'md' },
        block: { type: Boolean, default: false },
    },
    emits: {
        'update:modelValue': (value) => value === null || typeof value === 'number',
    },
    slots: Object,
    setup(props, { attrs, emit, expose, slots }) {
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
            increment() {
                inner.value?.increment();
            },
            decrement() {
                inner.value?.decrement();
            },
        });
        return () => {
            /*
             * The headless component sends `class` and `style` to its text input,
             * so the scope span takes them instead and becomes the layout box (see
             * `.ghost-number-input-frame`). A consumer width then sizes the whole
             * control, buttons included. Every other attribute still reaches the
             * text input.
             */
            const { class: frameClass, style: frameStyle, ...inputAttrs } = attrs;
            return h('span', {
                class: ['ghost-themed-scope', 'ghost-number-input-frame', frameClass],
                style: frameStyle,
                'data-block': props.block ? '' : undefined,
            }, [
                h(GhostUnstyledNumberInput, {
                    ...inputAttrs,
                    ref: inner,
                    ...(props.modelValue !== undefined
                        ? { modelValue: props.modelValue }
                        : {}),
                    defaultValue: props.defaultValue,
                    ...(props.min === undefined ? {} : { min: props.min }),
                    ...(props.max === undefined ? {} : { max: props.max }),
                    step: props.step,
                    outOfRange: props.outOfRange,
                    ...(props.locale === undefined ? {} : { locale: props.locale }),
                    ...(props.formatOptions === undefined
                        ? {}
                        : { formatOptions: props.formatOptions }),
                    disabled: props.disabled,
                    readonly: props.readonly,
                    invalid: props.invalid,
                    required: props.required,
                    messages: props.messages,
                    decrementLabel: props.decrementLabel,
                    incrementLabel: props.incrementLabel,
                    'onUpdate:modelValue': (value) => {
                        emit('update:modelValue', value);
                    },
                    'data-size': props.size === 'md' ? undefined : props.size,
                    'data-block': props.block ? '' : undefined,
                }, slots),
            ]);
        };
    },
});
/**
 * Themed numeric spinbutton: visual `data-*` on the root, behavior on the
 * unstyled primitive.
 */
export const GhostNumberInput = GhostNumberInputComponent;
