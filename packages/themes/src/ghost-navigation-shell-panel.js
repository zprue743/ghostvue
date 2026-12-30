import { defineComponent, h, ref } from 'vue';
import { GhostNavigationShellPanel as GhostUnstyledNavigationShellPanel, } from '@ghostvue/vue';
const GhostNavigationShellPanelComponent = defineComponent({
    name: 'GhostNavigationShellPanel',
    inheritAttrs: false,
    props: {
        // Unset must reach the headless part, so the shell's `messages` can apply.
        label: {
            type: String,
            default: undefined,
        },
        closeLabel: {
            type: String,
            default: undefined,
        },
        closeAs: {
            type: [String, Object, Function],
            default: undefined,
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
        return () => h(GhostUnstyledNavigationShellPanel, {
            ...attrs,
            ref: inner,
            label: props.label,
            closeLabel: props.closeLabel,
            portalTo: props.portalTo,
            // The headless default is `'button'`, which unset must keep.
            ...(props.closeAs === undefined ? {} : { closeAs: props.closeAs }),
            'data-themed': '',
        }, slots);
    },
});
/**
 * Themed {@link GhostNavigationShellPanel} wrapper. Sets `data-themed` so the
 * portaled drawer keeps the themed surface outside the shell's own scope.
 */
export const GhostNavigationShellPanel = GhostNavigationShellPanelComponent;
