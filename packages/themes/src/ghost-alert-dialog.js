import { defineComponent, h, useAttrs, } from 'vue';
import { GhostAlertDialog as GhostUnstyledAlertDialog, } from '@ghostvue/vue';
const GhostAlertDialogComponent = defineComponent({
    name: 'GhostAlertDialog',
    inheritAttrs: false,
    props: {
        open: {
            type: Boolean,
            default: undefined,
        },
        defaultOpen: { type: Boolean, default: false },
        title: { type: String, required: true },
        description: { type: String, required: true },
        confirmLabel: { type: String, required: true },
        action: { type: Function, required: true },
        confirmDisabled: { type: Boolean, default: false },
        returnFocus: {
            type: Function,
            default: undefined,
        },
        portalTo: {
            // Unset must reach the headless part, so a config provider can apply.
            type: [String, Object, null],
            default: undefined,
        },
        messages: {
            type: Object,
            default: () => ({}),
        },
        tone: { type: String, default: 'danger' },
    },
    emits: {
        'update:open': (open) => typeof open === 'boolean',
        cancel: () => true,
    },
    slots: Object,
    setup(props, { emit, slots }) {
        const attrs = useAttrs();
        return () => {
            const { tone, ...dialogProps } = props;
            return h(GhostUnstyledAlertDialog, {
                ...attrs,
                ...dialogProps,
                // The surface is its own recipe scope, so the buttons in it are
                // themed wherever the portal places them.
                class: ['ghost-themed-scope', attrs.class],
                'data-themed': '',
                'data-tone': tone === 'danger' ? undefined : tone,
                'onUpdate:open': (open) => {
                    emit('update:open', open);
                },
                onCancel: () => {
                    emit('cancel');
                },
            }, slots);
        };
    },
});
/**
 * Themed alert dialog: the headless `GhostAlertDialog` on the dialog's surface,
 * with the look of the themed `GhostButton` on both buttons.
 */
export const GhostAlertDialog = GhostAlertDialogComponent;
