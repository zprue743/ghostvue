import { defineComponent, h } from 'vue';
import { GhostMenubarMenu as GhostUnstyledMenubarMenu, } from '@ghostvue/vue';
const GhostMenubarMenuComponent = defineComponent({
    name: 'GhostMenubarMenu',
    inheritAttrs: false,
    props: {
        open: {
            type: Boolean,
            default: undefined,
        },
        defaultOpen: {
            type: Boolean,
            default: false,
        },
    },
    emits: {
        'update:open': (open) => typeof open === 'boolean',
    },
    setup(props, { attrs, emit, slots }) {
        return () => h(GhostUnstyledMenubarMenu, {
            ...attrs,
            open: props.open,
            defaultOpen: props.defaultOpen,
            'onUpdate:open': (next) => {
                emit('update:open', next);
            },
        }, slots);
    },
});
/**
 * Themed {@link GhostMenubarMenu} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostMenubarMenu = GhostMenubarMenuComponent;
