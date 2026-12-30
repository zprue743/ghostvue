import { defineComponent, h, ref } from 'vue';
import { GhostCollapsibleContent as GhostUnstyledCollapsibleContent, } from '@ghostvue/vue';
const GhostCollapsibleContentComponent = defineComponent({
    name: 'GhostCollapsibleContent',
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
        disableAnimation: {
            type: Boolean,
            default: false,
        },
        lazy: {
            type: Boolean,
            default: false,
        },
        variant: {
            type: String,
            default: 'framed',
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
        return () => h(GhostUnstyledCollapsibleContent, {
            ...attrs,
            ref: inner,
            as: props.as,
            disableAnimation: props.disableAnimation,
            lazy: props.lazy,
            'data-variant': props.variant === 'framed' ? undefined : props.variant,
        }, slots);
    },
});
/**
 * Themed {@link GhostCollapsibleContent} wrapper. `variant` is visual only: it
 * renders `data-variant="plain"` (omitted for `framed`) and leaves disclosure
 * state, `hidden` timing, and the height motion to the headless panel.
 */
export const GhostCollapsibleContent = GhostCollapsibleContentComponent;
