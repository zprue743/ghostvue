import { defineComponent, h, ref } from 'vue';
import { GhostScrollSpyList as GhostUnstyledScrollSpyList, } from '@ghostvue/vue';
const GhostScrollSpyListComponent = defineComponent({
    name: 'GhostScrollSpyList',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object],
            default: 'ol',
        },
    },
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledScrollSpyList, {
            ...attrs,
            ref: inner,
            as: props.as,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostScrollSpyList} wrapper. */
export const GhostScrollSpyList = GhostScrollSpyListComponent;
