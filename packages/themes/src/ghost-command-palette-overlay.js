import { defineComponent, h, ref } from 'vue';
import { GhostCommandPaletteOverlay as GhostUnstyledCommandPaletteOverlay, } from '@ghostvue/vue';
const GhostCommandPaletteOverlayComponent = defineComponent({
    name: 'GhostCommandPaletteOverlay',
    inheritAttrs: false,
    props: {
        as: {
            type: [
                String,
                Object,
                Function,
            ],
            default: 'div',
        },
        portal: { type: Boolean, default: true },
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
        return () => h(GhostUnstyledCommandPaletteOverlay, { ...attrs, ...props, ref: inner, 'data-themed': '' }, slots);
    },
});
/**
 * Themed {@link GhostCommandPaletteOverlay} wrapper. Sets `data-themed` so the
 * portaled backdrop picks up `--ghost-scrim` outside any `.ghost-theme` host.
 */
export const GhostCommandPaletteOverlay = GhostCommandPaletteOverlayComponent;
