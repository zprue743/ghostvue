import { defineComponent, h, ref } from 'vue';
import { GhostHoverCardTrigger as GhostUnstyledHoverCardTrigger, } from '@ghostvue/vue';
const GhostHoverCardTriggerComponent = defineComponent({
    name: 'GhostHoverCardTrigger',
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
        triggerValue: {
            type: String,
            default: undefined,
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
        return () => h(GhostUnstyledHoverCardTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
            triggerValue: props.triggerValue,
        }, slots);
    },
});
/** Themed {@link GhostHoverCardTrigger} wrapper. */
export const GhostHoverCardTrigger = GhostHoverCardTriggerComponent;
