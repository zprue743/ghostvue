import { defineComponent, h, shallowRef, } from 'vue';
import { GhostReasoning as GhostUnstyledReasoning, } from '@ghostvue/vue';
const GhostReasoningComponent = defineComponent({
    name: 'GhostReasoning',
    inheritAttrs: false,
    props: {
        status: {
            type: String,
            default: 'complete',
        },
        open: {
            type: Boolean,
            default: undefined,
        },
        defaultOpen: {
            type: Boolean,
            default: undefined,
        },
        collapseOnComplete: { type: Boolean, default: true },
        messages: {
            type: Object,
            default: () => ({}),
        },
    },
    emits: {
        'update:open': (open) => typeof open === 'boolean',
    },
    slots: Object,
    setup(props, { attrs, emit, expose, slots }) {
        const inner = shallowRef(null);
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
        return () => h(GhostUnstyledReasoning, {
            ...attrs,
            ...props,
            ref: inner,
            'data-themed': '',
            'onUpdate:open': (open) => {
                emit('update:open', open);
            },
        }, slots);
    },
});
/**
 * Themed progress summaries: quiet text, a rule beside the content, a chevron,
 * and a pulsing label while streaming. Same API as the headless component;
 * `data-themed` on the root scopes the recipe, so there is no wrapper element.
 */
export const GhostReasoning = GhostReasoningComponent;
