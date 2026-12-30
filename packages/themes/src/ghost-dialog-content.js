import { defineComponent, h, ref } from 'vue';
import { GhostDialogContent as GhostUnstyledDialogContent, } from '@ghostvue/vue';
const GhostDialogContentComponent = defineComponent({
    name: 'GhostDialogContent',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'div',
        },
        role: {
            type: String,
            default: 'dialog',
        },
        closeOnEscape: {
            type: Boolean,
            default: true,
        },
        closeOnOutsideClick: {
            type: Boolean,
            default: undefined,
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
        // Focus-entry hooks forwarded unchanged to the headless content (GHO-209).
        focusReady: {
            type: Boolean,
            default: true,
        },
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
        return () => h(GhostUnstyledDialogContent, {
            ...attrs,
            ref: inner,
            as: props.as,
            role: props.role,
            closeOnEscape: props.closeOnEscape,
            closeOnOutsideClick: props.closeOnOutsideClick,
            portal: props.portal,
            portalTo: props.portalTo,
            focusReady: props.focusReady,
            initialFocus: props.initialFocus,
            returnFocus: props.returnFocus,
            'data-themed': '',
        }, slots);
    },
});
/**
 * Themed {@link GhostDialogContent} wrapper.
 * Sets `data-themed` so portaled dialogs pick up elevation-4, radius, border,
 * and surface tokens inside any `.ghost-theme` / `[data-ghost-theme]` host.
 */
export const GhostDialogContent = GhostDialogContentComponent;
