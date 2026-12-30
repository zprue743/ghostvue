import { defineComponent, h, ref } from 'vue';
import { GhostDrawerContent as GhostUnstyledDrawerContent, } from '@ghostvue/vue';
const GhostDrawerContentComponent = defineComponent({
    name: 'GhostDrawerContent',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'div',
        },
        side: {
            type: String,
            default: undefined,
        },
        dir: {
            type: String,
            default: undefined,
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
        return () => h(GhostUnstyledDrawerContent, {
            ...attrs,
            ref: inner,
            as: props.as,
            side: props.side,
            dir: props.dir,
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
 * Themed {@link GhostDrawerContent} wrapper.
 * Sets `data-themed` so portaled drawers pick up elevation-4, radius, border,
 * surface tokens, edge placement, and the reduced-motion-aware slide entry
 * inside any `.ghost-theme` / `[data-ghost-theme]` host.
 */
export const GhostDrawerContent = GhostDrawerContentComponent;
