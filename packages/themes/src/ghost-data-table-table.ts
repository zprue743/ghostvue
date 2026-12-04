import { defineComponent, h, type SetupContext } from 'vue'

import {
  GhostDataTableTable as UnstyledDataTableTable,
  type DataTableColumnDef,
  type DataTableTableColumnRef,
  type GhostDataTableTableProps,
  type GhostDataTableTableSlots,
  type GhostHostAttributes,
} from '@ghostvue/vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'

const DataTableTable = Object.assign(
  defineComponent(
    <
      TColumns extends readonly DataTableTableColumnRef[] =
        readonly DataTableColumnDef<unknown>[],
    >(
      // Host attributes are type-only: the runtime props option lists the
      // declared props, so these stay fallthrough attributes.
      props: GhostDataTableTableProps<TColumns> & GhostHostAttributes<'table'>,
      { attrs, slots }: SetupContext,
    ) => {
      const scopeAttrs = useConsumerScopeAttrs()
      return () =>
        h(
          'div',
          {
            class: 'ghost-data-table-table ghost-themed-scope',
            'data-themed': '',
          },
          [
            h(
              UnstyledDataTableTable,
              { ...attrs, ...scopeAttrs(), ...props },
              slots,
            ),
          ],
        )
    },
    { name: 'GhostDataTableTable', inheritAttrs: false },
  ),
  { props: { columns: Array } },
)

/** Themed native table mapper with the same typed column slots as the headless mapper. */
// The generic setup overload omits slot inference. Every slot is passed unchanged.
export const GhostDataTableTable = DataTableTable as (new <
  TColumns extends readonly DataTableTableColumnRef[] =
    readonly DataTableColumnDef<unknown>[],
>(
  ...args: ConstructorParameters<typeof DataTableTable<TColumns>>
) => InstanceType<typeof DataTableTable<TColumns>> & {
  $slots: GhostDataTableTableSlots<TColumns>
}) &
  Pick<typeof DataTableTable, 'props'>
