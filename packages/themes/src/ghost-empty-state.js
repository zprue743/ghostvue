import { defineComponent, h, ref } from 'vue';
import { GhostEmptyState as GhostUnstyledEmptyState, } from '@ghostvue/vue';
const GhostEmptyStateComponent = defineComponent({
    name: 'GhostEmptyState',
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
    },
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledEmptyState, {
            ...attrs,
            as: props.as,
            headingLevel: props.headingLevel,
            ref: inner,
            'data-themed': '',
        }, slots);
    },
});
/**
 * Themed wrapper: `data-themed` for recipes without an extra layout wrapper.
 * Behavior and reading order stay on the unstyled primitive.
 */
export const GhostEmptyState = GhostEmptyStateComponent;
