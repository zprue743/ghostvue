import { defineComponent, h, ref } from 'vue';
import { GhostSplitterPanel as GhostUnstyledSplitterPanel, } from '@ghostvue/vue';
const GhostSplitterPanelComponent = defineComponent({
    name: 'GhostSplitterPanel',
    inheritAttrs: false,
    setup(_props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        // `side` arrives in attrs, and the headless panel requires it.
        return () => h(GhostUnstyledSplitterPanel, { ...attrs, ref: inner }, slots);
    },
});
/** Themed {@link GhostSplitterPanel} wrapper. */
export const GhostSplitterPanel = GhostSplitterPanelComponent;
