import { defineComponent, h, ref } from 'vue';
import { GhostTimePickerInput as GhostUnstyledTimePickerInput, } from '@ghostvue/vue';
const GhostTimePickerInputComponent = defineComponent({
    name: 'GhostTimePickerInput',
    inheritAttrs: false,
    props: {
        disabled: { type: Boolean, default: false },
        invalid: { type: Boolean, default: false },
        required: { type: Boolean, default: false },
        size: { type: String, default: 'md' },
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
        return () => h(GhostUnstyledTimePickerInput, {
            ...attrs,
            ref: inner,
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
/** Themed {@link GhostTimePickerInput}: text field recipe via `data-themed`. */
export const GhostTimePickerInput = GhostTimePickerInputComponent;
