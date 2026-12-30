import { defineComponent, h } from 'vue';
import { GhostDropdownMenu as GhostUnstyledDropdownMenu, } from '@ghostvue/vue';
const GhostDropdownMenuComponent = defineComponent({
    name: 'GhostDropdownMenu',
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
        return () => h(GhostUnstyledDropdownMenu, {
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
 * Themed {@link GhostDropdownMenu} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostDropdownMenu = GhostDropdownMenuComponent;
