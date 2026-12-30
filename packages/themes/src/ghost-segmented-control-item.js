import { defineComponent, h, ref } from 'vue';
import { GhostSegmentedControlItem as GhostUnstyledSegmentedControlItem, } from '@ghostvue/vue';
const GhostSegmentedControlItemComponent = defineComponent({
    name: 'GhostSegmentedControlItem',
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
        return () => h(GhostUnstyledSegmentedControlItem, {
            ...attrs,
            ref: inner,
            as: props.as,
            value: props.value,
            disabled: props.disabled,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostSegmentedControlItem} wrapper. */
export const GhostSegmentedControlItem = GhostSegmentedControlItemComponent;
