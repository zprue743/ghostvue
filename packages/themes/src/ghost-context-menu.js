import { defineComponent, h } from 'vue';
import { GhostContextMenu as GhostUnstyledContextMenu, } from '@ghostvue/vue';
const GhostContextMenuComponent = defineComponent({
    name: 'GhostContextMenu',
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
        return () => h(GhostUnstyledContextMenu, {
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
 * Themed {@link GhostContextMenu} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostContextMenu = GhostContextMenuComponent;
