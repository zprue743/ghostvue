import { defineComponent, h, ref } from 'vue';
import { GhostHoverCardContent as GhostUnstyledHoverCardContent, } from '@ghostvue/vue';
const GhostHoverCardContentComponent = defineComponent({
    name: 'GhostHoverCardContent',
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
    // Mirrors the headless slot so themed templates infer the same slot props.
    slots: Object,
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
        return () => h(GhostUnstyledHoverCardContent, {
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
 * Themed {@link GhostHoverCardContent} wrapper.
 * Sets `data-themed` so portaled cards pick up elevation and surface tokens.
 */
export const GhostHoverCardContent = GhostHoverCardContentComponent;
