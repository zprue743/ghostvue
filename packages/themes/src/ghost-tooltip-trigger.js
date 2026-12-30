import { defineComponent, h, ref } from 'vue';
import { GhostTooltipTrigger as GhostUnstyledTooltipTrigger, } from '@ghostvue/vue';
const GhostTooltipTriggerComponent = defineComponent({
    name: 'GhostTooltipTrigger',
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
        return () => h(GhostUnstyledTooltipTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
            triggerValue: props.triggerValue,
        }, slots);
    },
});
/** Themed {@link GhostTooltipTrigger} wrapper. */
export const GhostTooltipTrigger = GhostTooltipTriggerComponent;
