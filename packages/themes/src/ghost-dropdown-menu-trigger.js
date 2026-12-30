import { defineComponent, h, ref } from 'vue';
import { GhostDropdownMenuTrigger as GhostUnstyledDropdownMenuTrigger, } from '@ghostvue/vue';
const GhostDropdownMenuTriggerComponent = defineComponent({
    name: 'GhostDropdownMenuTrigger',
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
        return () => h(GhostUnstyledDropdownMenuTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
        }, slots);
    },
});
/** Themed {@link GhostDropdownMenuTrigger} wrapper. */
export const GhostDropdownMenuTrigger = GhostDropdownMenuTriggerComponent;
