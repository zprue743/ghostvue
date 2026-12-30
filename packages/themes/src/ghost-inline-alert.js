import { defineComponent, h, ref } from 'vue';
import { GhostInlineAlert as GhostUnstyledInlineAlert, } from '@ghostvue/vue';
const GhostInlineAlertComponent = defineComponent({
    name: 'GhostInlineAlert',
    inheritAttrs: false,
    props: {
        as: {
            type: String,
            default: 'div',
        },
        headingLevel: {
            type: Number,
            default: 3,
        },
        announce: {
            type: String,
            default: 'off',
        },
        variant: {
            type: String,
            default: 'soft',
        },
        tone: {
            type: String,
            default: 'neutral',
        },
    },
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledInlineAlert, {
            ...attrs,
            as: props.as,
            headingLevel: props.headingLevel,
            announce: props.announce,
            ref: inner,
            'data-themed': '',
            'data-variant': props.variant === 'soft' ? undefined : props.variant,
            'data-tone': props.tone === 'neutral' ? undefined : props.tone,
        }, slots);
    },
});
/**
 * Themed wrapper: visual props as `data-*`, `data-themed` on the inner root.
 * Behavior and live-region semantics stay on the unstyled primitive.
 */
export const GhostInlineAlert = GhostInlineAlertComponent;
