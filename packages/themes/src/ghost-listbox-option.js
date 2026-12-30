import { defineComponent, h, ref } from 'vue';
import { GhostListboxOption as GhostUnstyledListboxOption, } from '@ghostvue/vue';
const GhostListboxOptionComponent = defineComponent({
    name: 'GhostListboxOption',
    inheritAttrs: false,
    props: {
        as: {
            type: String,
            default: 'div',
        },
        value: { type: String, required: true },
        textValue: {
            type: String,
            default: undefined,
        },
        disabled: { type: Boolean, default: false },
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
        return () => h(GhostUnstyledListboxOption, {
            ...attrs,
            ref: inner,
            as: props.as,
            value: props.value,
            textValue: props.textValue,
            disabled: props.disabled,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostListboxOption} wrapper. */
export const GhostListboxOption = GhostListboxOptionComponent;
