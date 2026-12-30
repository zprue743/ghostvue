import { defineComponent, h, ref } from 'vue';
import { GhostSplitterHandle as GhostUnstyledSplitterHandle, } from '@ghostvue/vue';
const GhostSplitterHandleComponent = defineComponent({
    name: 'GhostSplitterHandle',
    inheritAttrs: false,
    setup(_props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledSplitterHandle, { ...attrs, ref: inner }, slots);
    },
});
/** Themed {@link GhostSplitterHandle} wrapper. */
export const GhostSplitterHandle = GhostSplitterHandleComponent;
