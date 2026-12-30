import { defineComponent } from 'vue';
import { GhostDataTableTable as UnstyledDataTableTable, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const DataTableTable = Object.assign(defineComponent((
// Host attributes are type-only: the runtime props option lists the
// declared props, so these stay fallthrough attributes.
props, { slots }) => {
    const themedScope = useThemedScopeWrapper('table', {
        class: 'ghost-data-table-table',
        'data-themed': '',
    });
    return () => themedScope(UnstyledDataTableTable, { ...props }, slots);
}, { name: 'GhostDataTableTable', inheritAttrs: false }), { props: { columns: Array, headerControls: Array } });
/** Themed native table mapper with the same typed column slots as the headless mapper. */
// The generic setup overload omits slot inference. Every slot is passed unchanged.
export const GhostDataTableTable = DataTableTable;
