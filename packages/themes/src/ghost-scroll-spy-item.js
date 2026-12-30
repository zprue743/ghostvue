import { defineComponent, h, ref } from 'vue';
import { GhostScrollSpyItem as GhostUnstyledScrollSpyItem, } from '@ghostvue/vue';
const GhostScrollSpyItemComponent = defineComponent({
    name: 'GhostScrollSpyItem',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object],
            default: 'li',
        },
        target: { type: String, default: undefined },
    },
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledScrollSpyItem, {
            ...attrs,
            ref: inner,
            as: props.as,
            ...(props.target !== undefined ? { target: props.target } : {}),
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostScrollSpyItem} wrapper. */
export const GhostScrollSpyItem = GhostScrollSpyItemComponent;
