import { defineComponent, h, ref } from 'vue';
import { GhostTreeTrigger as GhostUnstyledTreeTrigger, } from '@ghostvue/vue';
const GhostTreeTriggerComponent = defineComponent({
    name: 'GhostTreeTrigger',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'span',
        },
        action: {
            type: String,
            default: 'both',
        },
        disabled: { type: Boolean, default: false },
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
        return () => h(GhostUnstyledTreeTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            action: props.action,
            disabled: props.disabled,
            'data-themed': '',
        }, slots);
    },
});
/**
 * Themed {@link GhostTreeTrigger} wrapper. Keeps the component name
 * `GhostTreeTrigger` so the item's server-render slot scan recognizes it.
 */
export const GhostTreeTrigger = GhostTreeTriggerComponent;
