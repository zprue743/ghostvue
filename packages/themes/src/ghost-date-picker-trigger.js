import { defineComponent, h, ref } from 'vue';
import { GhostDatePickerTrigger as GhostUnstyledDatePickerTrigger, } from '@ghostvue/vue';
const GhostDatePickerTriggerComponent = defineComponent({
    name: 'GhostDatePickerTrigger',
    inheritAttrs: false,
    props: {
        size: {
            type: String,
            default: 'md',
        },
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
        return () => h(GhostUnstyledDatePickerTrigger, {
            ...attrs,
            ref: inner,
            'data-themed': '',
            // CSS treats a missing attribute as the default (md).
            'data-size': props.size === 'md' ? undefined : props.size,
        }, slots);
    },
});
/** Themed {@link GhostDatePickerTrigger}: icon button recipe via `data-themed`. */
export const GhostDatePickerTrigger = GhostDatePickerTriggerComponent;
