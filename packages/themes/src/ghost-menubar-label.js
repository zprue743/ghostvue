import { defineComponent, h } from 'vue';
import { GhostMenubarLabel as GhostUnstyledMenubarLabel, } from '@ghostvue/vue';
const GhostMenubarLabelComponent = defineComponent({
    name: 'GhostMenubarLabel',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'div',
        },
    },
    setup(props, { attrs, slots }) {
        return () => h(GhostUnstyledMenubarLabel, {
            ...attrs,
            as: props.as,
        }, slots);
    },
});
/** Themed {@link GhostMenubarLabel} wrapper. */
export const GhostMenubarLabel = GhostMenubarLabelComponent;
