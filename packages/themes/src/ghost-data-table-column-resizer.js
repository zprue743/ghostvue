import { defineComponent, h, ref } from 'vue';
import { GhostDataTableColumnResizer as GhostUnstyledDataTableColumnResizer, } from '@ghostvue/vue';
const GhostDataTableColumnResizerComponent = defineComponent({
    name: 'GhostDataTableColumnResizer',
    inheritAttrs: false,
    setup(_props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledDataTableColumnResizer, { ...attrs, ref: inner }, slots);
    },
});
/** Themed {@link GhostDataTableColumnResizer} wrapper. */
export const GhostDataTableColumnResizer = GhostDataTableColumnResizerComponent;
