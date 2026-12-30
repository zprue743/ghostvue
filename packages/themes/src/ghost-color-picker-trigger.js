import { defineComponent, h, ref } from 'vue';
import { GhostColorPickerTrigger as GhostUnstyledColorPickerTrigger, } from '@ghostvue/vue';
const GhostColorPickerTriggerComponent = defineComponent({
    name: 'GhostColorPickerTrigger',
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
        return () => h(GhostUnstyledColorPickerTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
            // The recipe of GhostSelectTrigger, with its default open mark. The
            // scope class turns on that of the swatch inside.
            class: ['ghost-themed-scope', 'ghost-select-trigger', attrs.class],
            'data-themed': '',
            'data-block': props.block ? '' : undefined,
            // CSS treats a missing attribute as the default (md).
            'data-size': props.size === 'md' ? undefined : props.size,
        }, slots);
    },
});
/** Themed closed field of GhostColorPicker. It looks like GhostSelectTrigger. */
export const GhostColorPickerTrigger = GhostColorPickerTriggerComponent;
