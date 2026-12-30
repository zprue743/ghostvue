import { defineComponent, h, ref } from 'vue';
import { GhostDialogTrigger as GhostUnstyledDialogTrigger, } from '@ghostvue/vue';
const GhostDialogTriggerComponent = defineComponent({
    name: 'GhostDialogTrigger',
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
        return () => h(GhostUnstyledDialogTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
        }, slots);
    },
});
/** Themed {@link GhostDialogTrigger} wrapper. */
export const GhostDialogTrigger = GhostDialogTriggerComponent;
