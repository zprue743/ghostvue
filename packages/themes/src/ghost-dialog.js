import { defineComponent, h } from 'vue';
import { GhostDialog as GhostUnstyledDialog, } from '@ghostvue/vue';
const GhostDialogComponent = defineComponent({
    name: 'GhostDialog',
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
    },
    emits: {
        'update:open': (open) => typeof open === 'boolean',
    },
    setup(props, { attrs, emit, slots }) {
        return () => h(GhostUnstyledDialog, {
            ...attrs,
            open: props.open,
            defaultOpen: props.defaultOpen,
            modal: props.modal,
            'onUpdate:open': (next) => {
                emit('update:open', next);
            },
        }, slots);
    },
});
/**
 * Themed {@link GhostDialog} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostDialog = GhostDialogComponent;
