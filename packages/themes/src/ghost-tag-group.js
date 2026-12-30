import { defineComponent, h, useTemplateRef } from 'vue';
import { GhostTagGroup as GhostUnstyledTagGroup, } from '@ghostvue/vue';
const GhostTagGroupComponent = defineComponent({
    name: 'GhostTagGroup',
    inheritAttrs: false,
    setup(_props, { attrs, expose, slots }) {
        const inner = useTemplateRef('inner');
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledTagGroup, { ...attrs, ref: 'inner', 'data-themed': '' }, slots);
    },
});
/** Themed list that wraps its tags. */
export const GhostTagGroup = GhostTagGroupComponent;
