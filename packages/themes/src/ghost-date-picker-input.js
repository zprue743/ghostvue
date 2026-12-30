import { defineComponent, h, ref } from 'vue';
import { GhostDatePickerInput as GhostUnstyledDatePickerInput, } from '@ghostvue/vue';
const GhostDatePickerInputComponent = defineComponent({
    name: 'GhostDatePickerInput',
    inheritAttrs: false,
    props: {
        part: {
            type: String,
            default: 'single',
        },
        disabled: { type: Boolean, default: false },
        invalid: { type: Boolean, default: false },
        required: { type: Boolean, default: false },
        size: { type: String, default: 'md' },
        /**
         * Take the width that is left in the container, instead of the width of a
         * date.
         */
        block: { type: Boolean, default: false },
    },
    setup(props, { attrs, expose }) {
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
        return () => h(GhostUnstyledDatePickerInput, {
            ...attrs,
            ref: inner,
            part: props.part,
            disabled: props.disabled,
            invalid: props.invalid,
            required: props.required,
            'data-themed': '',
            // CSS treats missing attributes as the defaults (md).
            'data-size': props.size === 'md' ? undefined : props.size,
            'data-block': props.block ? '' : undefined,
        });
    },
});
/** Themed {@link GhostDatePickerInput}: text field recipe via `data-themed`. */
export const GhostDatePickerInput = GhostDatePickerInputComponent;
