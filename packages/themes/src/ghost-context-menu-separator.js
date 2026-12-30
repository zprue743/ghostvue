import { defineComponent, h } from 'vue';
import { GhostContextMenuSeparator as GhostUnstyledContextMenuSeparator, } from '@ghostvue/vue';
const GhostContextMenuSeparatorComponent = defineComponent({
    name: 'GhostContextMenuSeparator',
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
        return () => h(GhostUnstyledContextMenuSeparator, {
            ...attrs,
            as: props.as,
            decorative: props.decorative,
        });
    },
});
/** Themed {@link GhostContextMenuSeparator} wrapper. */
export const GhostContextMenuSeparator = GhostContextMenuSeparatorComponent;
