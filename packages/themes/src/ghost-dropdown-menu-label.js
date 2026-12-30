import { defineComponent, h } from 'vue';
import { GhostDropdownMenuLabel as GhostUnstyledDropdownMenuLabel, } from '@ghostvue/vue';
const GhostDropdownMenuLabelComponent = defineComponent({
    name: 'GhostDropdownMenuLabel',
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
        return () => h(GhostUnstyledDropdownMenuLabel, {
            ...attrs,
            as: props.as,
        }, slots);
    },
});
/** Themed {@link GhostDropdownMenuLabel} wrapper. */
export const GhostDropdownMenuLabel = GhostDropdownMenuLabelComponent;
