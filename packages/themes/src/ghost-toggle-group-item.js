import { defineComponent, h, ref } from 'vue';
import { GhostToggleGroupItem as GhostUnstyledToggleGroupItem, } from '@ghostvue/vue';
const GhostToggleGroupItemComponent = defineComponent({
    name: 'GhostToggleGroupItem',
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
        return () => h(GhostUnstyledToggleGroupItem, {
            ...attrs,
            ref: inner,
            as: props.as,
            value: props.value,
            disabled: props.disabled,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostToggleGroupItem} wrapper. */
export const GhostToggleGroupItem = GhostToggleGroupItemComponent;
