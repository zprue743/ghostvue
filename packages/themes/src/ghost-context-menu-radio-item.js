import { defineComponent, h, ref } from 'vue';
import { GhostContextMenuRadioItem as GhostUnstyledContextMenuRadioItem, } from '@ghostvue/vue';
const GhostContextMenuRadioItemComponent = defineComponent({
    name: 'GhostContextMenuRadioItem',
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
        const UnstyledRadioItem = GhostUnstyledContextMenuRadioItem;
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
/** Themed {@link GhostContextMenuRadioItem} wrapper. */
export const GhostContextMenuRadioItem = GhostContextMenuRadioItemComponent;
