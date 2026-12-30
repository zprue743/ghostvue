import { defineComponent, h, ref } from 'vue';
import { GhostTreeSelectTrigger as GhostUnstyledTreeSelectTrigger, } from '@ghostvue/vue';
const GhostTreeSelectTriggerComponent = defineComponent({
    name: 'GhostTreeSelectTrigger',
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
        disabled: { type: Boolean, default: false },
        /** Fills the container's inline size. */
        block: { type: Boolean, default: false },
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
        });
        return () => h(GhostUnstyledTreeSelectTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
            // The recipe of GhostSelectTrigger, with its default open mark.
            class: ['ghost-select-trigger', attrs.class],
            'data-themed': '',
            'data-block': props.block ? '' : undefined,
            // CSS treats a missing attribute as the default (md).
            'data-size': props.size === 'md' ? undefined : props.size,
        }, slots);
    },
});
/** Themed closed field of GhostTreeSelect. It looks like GhostSelectTrigger. */
export const GhostTreeSelectTrigger = GhostTreeSelectTriggerComponent;
