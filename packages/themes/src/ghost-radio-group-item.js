import { defineComponent, h, ref } from 'vue';
import { GhostRadioGroupItem as GhostUnstyledRadioGroupItem, } from '@ghostvue/vue';
const GhostRadioGroupItemComponent = defineComponent({
    name: 'GhostRadioGroupItem',
    inheritAttrs: false,
    props: {
        value: { type: String, required: true },
        disabled: { type: Boolean, default: false },
        size: { type: String, default: 'md' },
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
        return () => h(GhostUnstyledRadioGroupItem, {
            ...attrs,
            ref: inner,
            value: props.value,
            disabled: props.disabled,
            'data-size': props.size === 'md' ? undefined : props.size,
        }, slots);
    },
});
/** Themed {@link GhostRadioGroupItem} wrapper. */
export const GhostRadioGroupItem = GhostRadioGroupItemComponent;
