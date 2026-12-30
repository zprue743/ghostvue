import { defineComponent, h, ref } from 'vue';
import { GhostCommandPaletteContent as GhostUnstyledCommandPaletteContent, } from '@ghostvue/vue';
const GhostCommandPaletteContentComponent = defineComponent({
    name: 'GhostCommandPaletteContent',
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
        closeOnEscape: {
            type: Boolean,
            default: undefined,
        },
        closeOnOutsideClick: { type: Boolean, default: true },
        portal: { type: Boolean, default: true },
        portalTo: {
            // Unset must reach the headless part, so a config provider can apply.
            type: [String, Object, null],
            default: undefined,
        },
        focusReady: { type: Boolean, default: true },
        initialFocus: {
            type: Function,
            default: undefined,
        },
        returnFocus: {
            type: Function,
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
        return () => h(GhostUnstyledCommandPaletteContent, { ...attrs, ...props, ref: inner, 'data-themed': '' }, slots);
    },
});
/**
 * Themed {@link GhostCommandPaletteContent} wrapper. Sets `data-themed` so the
 * portaled surface and its input, list, groups, and items pick up the
 * elevation-4 dialog and combobox list tokens outside any `.ghost-theme` host.
 */
export const GhostCommandPaletteContent = GhostCommandPaletteContentComponent;
