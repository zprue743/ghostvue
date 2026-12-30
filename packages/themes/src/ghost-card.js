import { defineComponent, h, ref } from 'vue';
import { GhostCard as GhostUnstyledCard, } from '@ghostvue/vue';
const GhostCardComponent = defineComponent({
    name: 'GhostCard',
    inheritAttrs: false,
    props: {
        as: {
            type: String,
            default: 'article',
        },
        interactive: {
            type: String,
            default: undefined,
        },
    },
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        const effects = () => props.interactive === 'spotlight' ? ['spotlight'] : [];
        return () => h(GhostUnstyledCard, {
            ...attrs,
            ref: inner,
            as: props.as,
            effects: effects(),
            'data-themed': '',
        }, slots);
    },
});
/**
 * Themed wrapper: `data-themed` for recipes without an extra layout wrapper.
 * Behavior and part order stay on the unstyled primitive.
 */
export const GhostCard = GhostCardComponent;
