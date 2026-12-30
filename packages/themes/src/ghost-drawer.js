import { defineComponent, h } from 'vue';
import { GhostDrawer as GhostUnstyledDrawer, } from '@ghostvue/vue';
const GhostDrawerComponent = defineComponent({
    name: 'GhostDrawer',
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
        modal: {
            type: Boolean,
            default: true,
        },
        side: {
            type: String,
            default: 'end',
        },
        dir: {
            type: String,
            default: undefined,
        },
    },
    emits: {
        'update:open': (open) => typeof open === 'boolean',
    },
    setup(props, { attrs, emit, slots }) {
        return () => h(GhostUnstyledDrawer, {
            ...attrs,
            open: props.open,
            defaultOpen: props.defaultOpen,
            modal: props.modal,
            side: props.side,
            dir: props.dir,
            'onUpdate:open': (next) => {
                emit('update:open', next);
            },
        }, slots);
    },
});
/**
 * Themed {@link GhostDrawer} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostDrawer = GhostDrawerComponent;
