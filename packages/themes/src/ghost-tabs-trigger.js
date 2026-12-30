import { defineComponent, h, ref } from 'vue';
import { GhostTabsTrigger as GhostUnstyledTabsTrigger, } from '@ghostvue/vue';
const GhostTabsTriggerComponent = defineComponent({
    name: 'GhostTabsTrigger',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'button',
        },
        value: {
            type: String,
            required: true,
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
        return () => h(GhostUnstyledTabsTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            value: props.value,
            disabled: props.disabled,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostTabsTrigger} wrapper. */
export const GhostTabsTrigger = GhostTabsTriggerComponent;
