import { defineComponent, h } from 'vue';
import { GhostContextMenuGroup as GhostUnstyledContextMenuGroup, } from '@ghostvue/vue';
const GhostContextMenuGroupComponent = defineComponent({
    name: 'GhostContextMenuGroup',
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
        return () => h(GhostUnstyledContextMenuGroup, {
            ...attrs,
            as: props.as,
        }, slots);
    },
});
/** Themed {@link GhostContextMenuGroup} wrapper. */
export const GhostContextMenuGroup = GhostContextMenuGroupComponent;
