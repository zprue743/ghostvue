import { defineComponent, h, ref } from 'vue';
import { GhostComboboxTrigger as GhostUnstyledComboboxTrigger, } from '@ghostvue/vue';
const GhostComboboxTriggerComponent = defineComponent({
    name: 'GhostComboboxTrigger',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'button',
        },
        disabled: { type: Boolean, default: false },
        /**
         * Consumed by the wrapper and rendered as `data-size`. It is not forwarded
         * to a component `as` host, even one that declares its own `size` prop.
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
        return () => h(GhostUnstyledComboboxTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
            class: ['ghost-combobox-trigger', attrs.class],
            'data-themed': '',
            'data-size': props.size === 'md' ? undefined : props.size,
        }, slots);
    },
});
/** Themed {@link GhostComboboxTrigger} wrapper. */
export const GhostComboboxTrigger = GhostComboboxTriggerComponent;
