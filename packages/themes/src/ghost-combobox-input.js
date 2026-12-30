import { defineComponent, h, ref } from 'vue';
import { GhostComboboxInput as GhostUnstyledComboboxInput, } from '@ghostvue/vue';
const GhostComboboxInputComponent = defineComponent({
    name: 'GhostComboboxInput',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'input',
        },
        disabled: { type: Boolean, default: false },
        /**
         * Consumed by the wrapper and rendered as `data-size`. It is not forwarded
         * to the host, where a native input would read it as a width in characters.
         */
        size: { type: String, default: 'md' },
    },
    setup(props, { attrs, slots, expose }) {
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
        return () => h(GhostUnstyledComboboxInput, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
            class: ['ghost-combobox-input', attrs.class],
            'data-themed': '',
            'data-size': props.size === 'md' ? undefined : props.size,
        }, slots);
    },
});
/** Themed {@link GhostComboboxInput} wrapper. */
export const GhostComboboxInput = GhostComboboxInputComponent;
