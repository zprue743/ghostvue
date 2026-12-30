import { defineComponent, h } from 'vue';
import { GhostHoverCard as GhostUnstyledHoverCard, } from '@ghostvue/vue';
const GhostHoverCardComponent = defineComponent({
    name: 'GhostHoverCard',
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
        openDelay: {
            type: Number,
            default: 700,
        },
        closeDelay: {
            type: Number,
            default: 300,
        },
        closeOnEscape: {
            type: Boolean,
            default: true,
        },
        disabled: {
            type: Boolean,
            default: false,
        },
    },
    emits: {
        'update:open': (open) => typeof open === 'boolean',
    },
    // Mirrors the headless slot so themed templates infer the same slot props.
    slots: Object,
    setup(props, { attrs, emit, slots }) {
        return () => h(GhostUnstyledHoverCard, {
            ...attrs,
            open: props.open,
            defaultOpen: props.defaultOpen,
            openDelay: props.openDelay,
            closeDelay: props.closeDelay,
            closeOnEscape: props.closeOnEscape,
            disabled: props.disabled,
            'onUpdate:open': (next) => {
                emit('update:open', next);
            },
        }, slots);
    },
});
/**
 * Themed {@link GhostHoverCard} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostHoverCard = GhostHoverCardComponent;
