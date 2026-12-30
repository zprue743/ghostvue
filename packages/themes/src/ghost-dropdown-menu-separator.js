import { defineComponent, h } from 'vue';
import { GhostDropdownMenuSeparator as GhostUnstyledDropdownMenuSeparator, } from '@ghostvue/vue';
const GhostDropdownMenuSeparatorComponent = defineComponent({
    name: 'GhostDropdownMenuSeparator',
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
        decorative: {
            type: Boolean,
            default: false,
        },
    },
    setup(props, { attrs }) {
        return () => h(GhostUnstyledDropdownMenuSeparator, {
            ...attrs,
            as: props.as,
            decorative: props.decorative,
        });
    },
});
/** Themed {@link GhostDropdownMenuSeparator} wrapper. */
export const GhostDropdownMenuSeparator = GhostDropdownMenuSeparatorComponent;
