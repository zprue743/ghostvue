import { defineComponent, h, ref } from 'vue';
import { GhostDropdownMenuContent as GhostUnstyledDropdownMenuContent, } from '@ghostvue/vue';
const GhostDropdownMenuContentComponent = defineComponent({
    name: 'GhostDropdownMenuContent',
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
        return () => h(GhostUnstyledDropdownMenuContent, {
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
 * Themed {@link GhostDropdownMenuContent} wrapper.
 * Sets `data-themed` so portaled menus pick up elevation and item tokens.
 */
export const GhostDropdownMenuContent = GhostDropdownMenuContentComponent;
