import { defineComponent, h, ref } from 'vue';
import { GhostPopoverContent as GhostUnstyledPopoverContent, } from '@ghostvue/vue';
const GhostPopoverContentComponent = defineComponent({
    name: 'GhostPopoverContent',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'div',
        },
        placement: {
            type: String,
            default: 'bottom',
        },
        offset: {
            type: [Number, Object, Boolean],
            default: undefined,
        },
        flip: {
            type: [Boolean, Object],
            default: true,
        },
        shift: {
            type: [Boolean, Object],
            default: true,
        },
        strategy: {
            type: String,
            default: 'absolute',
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
        return () => h(GhostUnstyledPopoverContent, {
            ...attrs,
            ref: inner,
            as: props.as,
            placement: props.placement,
            offset: props.offset,
            flip: props.flip,
            shift: props.shift,
            strategy: props.strategy,
            portal: props.portal,
            portalTo: props.portalTo,
            'data-themed': '',
        }, slots);
    },
});
/**
 * Themed {@link GhostPopoverContent} wrapper.
 * Sets `data-themed` so portaled popovers pick up elevation, radius, border,
 * and surface tokens inside any `.ghost-theme` / `[data-ghost-theme]` host.
 */
export const GhostPopoverContent = GhostPopoverContentComponent;
