import { defineComponent, h, ref } from 'vue';
import { GhostAccordionContent as GhostUnstyledAccordionContent, } from '@ghostvue/vue';
const GhostAccordionContentComponent = defineComponent({
    name: 'GhostAccordionContent',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object],
            default: 'div',
        },
        disableAnimation: { type: Boolean, default: false },
        lazy: { type: Boolean, default: false },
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
        return () => h(GhostUnstyledAccordionContent, {
            ...attrs,
            ref: inner,
            as: props.as,
            disableAnimation: props.disableAnimation,
            lazy: props.lazy,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostAccordionContent} wrapper. */
export const GhostAccordionContent = GhostAccordionContentComponent;
