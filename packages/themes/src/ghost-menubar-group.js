import { defineComponent, h } from 'vue';
import { GhostMenubarGroup as GhostUnstyledMenubarGroup, } from '@ghostvue/vue';
const GhostMenubarGroupComponent = defineComponent({
    name: 'GhostMenubarGroup',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'div',
        },
    },
    setup(props, { attrs, slots }) {
        return () => h(GhostUnstyledMenubarGroup, {
            ...attrs,
            as: props.as,
        }, slots);
    },
});
/** Themed {@link GhostMenubarGroup} wrapper. */
export const GhostMenubarGroup = GhostMenubarGroupComponent;
