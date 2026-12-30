import { defineComponent, ref } from 'vue';
import { GhostColorPickerPanel as GhostUnstyledColorPickerPanel, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostColorPickerPanelComponent = defineComponent({
    name: 'GhostColorPickerPanel',
    inheritAttrs: false,
    setup(_props, { expose }) {
        const themedScope = useThemedScopeWrapper('contents');
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => themedScope(GhostUnstyledColorPickerPanel, { ref: inner });
    },
});
/** Themed swatches, color area, sliders and hex field of GhostColorPicker. */
export const GhostColorPickerPanel = GhostColorPickerPanelComponent;
