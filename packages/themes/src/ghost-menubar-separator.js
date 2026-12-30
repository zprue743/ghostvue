import { defineComponent, h } from 'vue';
import { GhostMenubarSeparator as GhostUnstyledMenubarSeparator, } from '@ghostvue/vue';
const GhostMenubarSeparatorComponent = defineComponent({
    name: 'GhostMenubarSeparator',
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
        return () => h(GhostUnstyledMenubarSeparator, {
            ...attrs,
            as: props.as,
            decorative: props.decorative,
        });
    },
});
/** Themed {@link GhostMenubarSeparator} wrapper. */
export const GhostMenubarSeparator = GhostMenubarSeparatorComponent;
