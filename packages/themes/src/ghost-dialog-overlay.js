import { defineComponent, h, ref } from 'vue';
import { GhostDialogOverlay as GhostUnstyledDialogOverlay, } from '@ghostvue/vue';
const GhostDialogOverlayComponent = defineComponent({
    name: 'GhostDialogOverlay',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'div',
        },
        portal: {
            type: Boolean,
            default: true,
        },
        portalTo: {
            // Unset must reach the headless part, so a config provider can apply.
            type: [String, Object, null],
            default: undefined,
        },
    },
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus(options) {
                inner.value?.focus(options);
            },
            blur() {
                inner.value?.blur();
            },
        });
        return () => h(GhostUnstyledDialogOverlay, {
            ...attrs,
            ref: inner,
            as: props.as,
            portal: props.portal,
            portalTo: props.portalTo,
            'data-themed': '',
        }, slots);
    },
});
/**
 * Themed {@link GhostDialogOverlay} wrapper.
 * Sets `data-themed` so portaled backdrops pick up `--ghost-scrim` tokens.
 */
export const GhostDialogOverlay = GhostDialogOverlayComponent;
