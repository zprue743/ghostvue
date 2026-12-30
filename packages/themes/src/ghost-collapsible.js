import { defineComponent, h } from 'vue';
import { GhostCollapsible as GhostUnstyledCollapsible, } from '@ghostvue/vue';
const GhostCollapsibleComponent = defineComponent({
    name: 'GhostCollapsible',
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
        disabled: {
            type: Boolean,
            default: false,
        },
    },
    emits: {
        'update:open': (open) => typeof open === 'boolean',
    },
    setup(props, { attrs, emit, slots }) {
        return () => h(GhostUnstyledCollapsible, {
            ...attrs,
            open: props.open,
            defaultOpen: props.defaultOpen,
            disabled: props.disabled,
            'onUpdate:open': (next) => {
                emit('update:open', next);
            },
        }, slots);
    },
});
/**
 * Themed {@link GhostCollapsible} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostCollapsible = GhostCollapsibleComponent;
