import { defineComponent, h } from 'vue';
import { GhostContextMenuLabel as GhostUnstyledContextMenuLabel, } from '@ghostvue/vue';
const GhostContextMenuLabelComponent = defineComponent({
    name: 'GhostContextMenuLabel',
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
    },
    setup(props, { attrs, slots }) {
        return () => h(GhostUnstyledContextMenuLabel, {
            ...attrs,
            as: props.as,
        }, slots);
    },
});
/** Themed {@link GhostContextMenuLabel} wrapper. */
export const GhostContextMenuLabel = GhostContextMenuLabelComponent;
