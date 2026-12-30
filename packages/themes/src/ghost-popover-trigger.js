import { defineComponent, h, ref } from 'vue';
import { GhostPopoverTrigger as GhostUnstyledPopoverTrigger, } from '@ghostvue/vue';
const GhostPopoverTriggerComponent = defineComponent({
    name: 'GhostPopoverTrigger',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'button',
        },
        disabled: {
            type: Boolean,
            default: false,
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
        return () => h(GhostUnstyledPopoverTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
        }, slots);
    },
});
/** Themed {@link GhostPopoverTrigger} wrapper. */
export const GhostPopoverTrigger = GhostPopoverTriggerComponent;
