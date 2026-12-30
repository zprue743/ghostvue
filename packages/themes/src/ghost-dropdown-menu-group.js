import { defineComponent, h } from 'vue';
import { GhostDropdownMenuGroup as GhostUnstyledDropdownMenuGroup, } from '@ghostvue/vue';
const GhostDropdownMenuGroupComponent = defineComponent({
    name: 'GhostDropdownMenuGroup',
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
        return () => h(GhostUnstyledDropdownMenuGroup, {
            ...attrs,
            as: props.as,
        }, slots);
    },
});
/** Themed {@link GhostDropdownMenuGroup} wrapper. */
export const GhostDropdownMenuGroup = GhostDropdownMenuGroupComponent;
