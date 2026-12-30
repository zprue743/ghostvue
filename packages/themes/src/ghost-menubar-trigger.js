import { defineComponent, h, ref } from 'vue';
import { GhostMenubarTrigger as GhostUnstyledMenubarTrigger, } from '@ghostvue/vue';
const GhostMenubarTriggerComponent = defineComponent({
    name: 'GhostMenubarTrigger',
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
        return () => h(GhostUnstyledMenubarTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
        }, slots);
    },
});
/** Themed {@link GhostMenubarTrigger} wrapper. */
export const GhostMenubarTrigger = GhostMenubarTriggerComponent;
