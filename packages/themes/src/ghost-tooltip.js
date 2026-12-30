import { defineComponent, h } from 'vue';
import { GhostTooltip as GhostUnstyledTooltip, } from '@ghostvue/vue';
const GhostTooltipComponent = defineComponent({
    name: 'GhostTooltip',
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
        delayDuration: {
            type: Number,
            default: undefined,
        },
        closeDelay: {
            type: Number,
            default: 300,
        },
        disableHoverableContent: {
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
    // Mirrors the headless slot so themed templates infer the same slot props.
    slots: Object,
    setup(props, { attrs, emit, slots }) {
        return () => h(GhostUnstyledTooltip, {
            ...attrs,
            open: props.open,
            defaultOpen: props.defaultOpen,
            ...(props.delayDuration !== undefined
                ? { delayDuration: props.delayDuration }
                : {}),
            closeDelay: props.closeDelay,
            disableHoverableContent: props.disableHoverableContent,
            disabled: props.disabled,
            'onUpdate:open': (next) => {
                emit('update:open', next);
            },
        }, slots);
    },
});
/**
 * Themed {@link GhostTooltip} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostTooltip = GhostTooltipComponent;
