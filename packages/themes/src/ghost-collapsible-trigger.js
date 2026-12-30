import { defineComponent, h, ref } from 'vue';
import { GhostCollapsibleTrigger as GhostUnstyledCollapsibleTrigger, } from '@ghostvue/vue';
const GhostCollapsibleTriggerComponent = defineComponent({
    name: 'GhostCollapsibleTrigger',
    inheritAttrs: false,
    props: {
        as: {
            type: [
                String,
                Object,
                Function,
            ],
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
        return () => h(GhostUnstyledCollapsibleTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
        }, slots);
    },
});
/** Themed {@link GhostCollapsibleTrigger} wrapper. */
export const GhostCollapsibleTrigger = GhostCollapsibleTriggerComponent;
