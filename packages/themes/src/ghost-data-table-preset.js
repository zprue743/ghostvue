import { defineComponent, shallowRef } from 'vue';
import { GhostDataTablePreset as UnstyledDataTablePreset, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const DataTablePreset = Object.assign(defineComponent((
// Host attributes are type-only: the runtime props option lists the
// declared props, so these stay fallthrough attributes.
props, { expose, slots }) => {
    const preset = shallowRef(null);
    expose({
        scrollToRow: (rowId, options) => preset.value?.scrollToRow(rowId, options) ?? false,
        scrollToOffset: (offset, options) => {
            preset.value?.scrollToOffset(offset, options);
        },
        getScrollOffset: () => preset.value?.getScrollOffset() ?? 0,
        invalidateTabbableCache: (rowIds) => {
            preset.value?.invalidateTabbableCache(rowIds);
        },
    });
    const themedScope = useThemedScopeWrapper('table', {
        class: 'ghost-data-table-preset',
        'data-themed': '',
    });
    return () => themedScope(UnstyledDataTablePreset, { ...props, ref: preset }, slots);
}, {
    name: 'GhostDataTablePreset',
    inheritAttrs: false,
}), { props: { columns: Array, layoutSlots: Array, headerControls: Array } });
/** Themed preset that retains the headless preset's typed cell and layout slots. */
// Layout ownership and all slot invocation stay in the headless preset.
export const GhostDataTablePreset = DataTablePreset;
