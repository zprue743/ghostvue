import { defineComponent, h, ref } from 'vue';
import { GhostMenubarRadioItem as GhostUnstyledMenubarRadioItem, } from '@ghostvue/vue';
const GhostMenubarRadioItemComponent = defineComponent({
    name: 'GhostMenubarRadioItem',
    inheritAttrs: false,
    props: {
        as: {
            type: [
                String,
                Object,
                Function,
            ],
            default: 'div',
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
    emits: {
        select: (value, event) => typeof value === 'string' && event instanceof Event,
    },
    setup(props, { attrs, slots, emit, expose }) {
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
        const UnstyledRadioItem = GhostUnstyledMenubarRadioItem;
        return () => h(UnstyledRadioItem, {
            ...attrs,
            ref: inner,
            as: props.as,
            value: props.value,
            disabled: props.disabled,
            onSelect: (value, event) => {
                emit('select', value, event);
            },
        }, slots);
    },
});
/** Themed {@link GhostMenubarRadioItem} wrapper. */
export const GhostMenubarRadioItem = GhostMenubarRadioItemComponent;
