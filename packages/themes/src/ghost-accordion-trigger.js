import { defineComponent, h, ref } from 'vue';
import { GhostAccordionTrigger as GhostUnstyledAccordionTrigger, } from '@ghostvue/vue';
const GhostAccordionTriggerComponent = defineComponent({
    name: 'GhostAccordionTrigger',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'button',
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
        return () => h(GhostUnstyledAccordionTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostAccordionTrigger} wrapper. */
export const GhostAccordionTrigger = GhostAccordionTriggerComponent;
