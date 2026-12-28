import { defineComponent, type SetupContext } from 'vue'

import {
  GhostDataTableTable as UnstyledDataTableTable,
  type DataTableColumnDef,
  type DataTableTableColumnRef,
  type GhostDataTableTableProps,
  type GhostDataTableTableSlots,
  type GhostHostAttributes,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'

const DataTableTable = Object.assign(
  defineComponent(
    <
      TColumns extends readonly DataTableTableColumnRef[] =
        readonly DataTableColumnDef<unknown>[],
      THeader extends TColumns[number]['id'] = never,
    >(
      // Host attributes are type-only: the runtime props option lists the
      // declared props, so these stay fallthrough attributes.
      props: GhostDataTableTableProps<TColumns, THeader> &
        GhostHostAttributes<'table'>,
      { slots }: SetupContext,
    ) => {
      const themedScope = useThemedScopeWrapper('table', {
        class: 'ghost-data-table-table',
        'data-themed': '',
      })
      return () => themedScope(UnstyledDataTableTable, { ...props }, slots)
    },
    { name: 'GhostDataTableTable', inheritAttrs: false },
  ),
  { props: { columns: Array, headerControls: Array } },
)

/** Themed native table mapper with the same typed column slots as the headless mapper. */
// The generic setup overload omits slot inference. Every slot is passed unchanged.
export const GhostDataTableTable = DataTableTable as (new <
  TColumns extends readonly DataTableTableColumnRef[] =
    readonly DataTableColumnDef<unknown>[],
  THeader extends TColumns[number]['id'] = never,
>(
  ...args: ConstructorParameters<typeof DataTableTable<TColumns, THeader>>
) => InstanceType<typeof DataTableTable<TColumns, THeader>> & {
  $slots: GhostDataTableTableSlots<TColumns, NoInfer<THeader>>
}) &
  Pick<typeof DataTableTable, 'props'>
