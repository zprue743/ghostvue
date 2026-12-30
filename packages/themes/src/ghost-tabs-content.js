import { defineComponent, h, ref } from 'vue';
import { GhostTabsContent as GhostUnstyledTabsContent, } from '@ghostvue/vue';
const GhostTabsContentComponent = defineComponent({
    name: 'GhostTabsContent',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'div',
        },
        value: {
            type: String,
            required: true,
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
        return () => h(GhostUnstyledTabsContent, {
            ...attrs,
            ref: inner,
            as: props.as,
            value: props.value,
            lazy: props.lazy,
            'data-themed': '',
            'data-variant': props.variant === 'framed' ? undefined : props.variant,
        }, slots);
    },
});
/**
 * Themed {@link GhostTabsContent} wrapper. `variant` is visual only: it
 * renders `data-variant="plain"` (omitted for `framed`) and leaves the
 * tabpanel role, tab stop, and focus ring to the headless panel and theme.
 */
export const GhostTabsContent = GhostTabsContentComponent;
