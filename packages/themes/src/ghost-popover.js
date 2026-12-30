import { defineComponent, h } from 'vue';
import { GhostPopover as GhostUnstyledPopover, } from '@ghostvue/vue';
const GhostPopoverComponent = defineComponent({
    name: 'GhostPopover',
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
        return () => h(GhostUnstyledPopover, {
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
 * Themed {@link GhostPopover} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostPopover = GhostPopoverComponent;
