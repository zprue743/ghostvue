import { defineComponent, h, ref } from 'vue';
import { GhostNavigationShellTrigger as GhostUnstyledNavigationShellTrigger, } from '@ghostvue/vue';
const GhostNavigationShellTriggerComponent = defineComponent({
    name: 'GhostNavigationShellTrigger',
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
        return () => h(GhostUnstyledNavigationShellTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
        }, slots);
    },
});
/** Themed {@link GhostNavigationShellTrigger} wrapper. */
export const GhostNavigationShellTrigger = GhostNavigationShellTriggerComponent;
