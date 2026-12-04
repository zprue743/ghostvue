import { defineComponent, h, type SetupContext } from 'vue'

import {
  GhostDataTablePreset as UnstyledDataTablePreset,
  type DataTableColumnDef,
  type DataTableTableColumnRef,
  type GhostDataTablePresetLayoutSlotName,
  type GhostDataTablePresetProps,
  type GhostDataTablePresetSlots,
  type GhostHostAttributes,
} from '@ghostvue/vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'

const DataTablePreset = Object.assign(
  defineComponent(
    <
      TColumns extends readonly DataTableTableColumnRef[] =
        readonly DataTableColumnDef<unknown>[],
      TLayout extends GhostDataTablePresetLayoutSlotName = never,
    >(
      // Host attributes are type-only: the runtime props option lists the
      // declared props, so these stay fallthrough attributes.
      props: GhostDataTablePresetProps<TColumns, TLayout> &
        GhostHostAttributes<'table'>,
      { attrs, slots }: SetupContext,
    ) => {
      const scopeAttrs = useConsumerScopeAttrs()
      return () =>
        h(
          'div',
          {
            class: 'ghost-data-table-preset ghost-themed-scope',
            'data-themed': '',
          },
          [
            h(
              UnstyledDataTablePreset,
              { ...attrs, ...scopeAttrs(), ...props },
              slots,
            ),
          ],
        )
    },
    {
      name: 'GhostDataTablePreset',
      inheritAttrs: false,
    },
  ),
  { props: { columns: Array, layoutSlots: Array } },
)

/** Themed preset that retains the headless preset's typed cell and layout slots. */
// Layout ownership and all slot invocation stay in the headless preset.
export const GhostDataTablePreset = DataTablePreset as (new <
  TColumns extends readonly DataTableTableColumnRef[] =
    readonly DataTableColumnDef<unknown>[],
  TLayout extends GhostDataTablePresetLayoutSlotName = never,
>(
  ...args: ConstructorParameters<typeof DataTablePreset<TColumns, TLayout>>
) => InstanceType<typeof DataTablePreset<TColumns, TLayout>> & {
  $slots: GhostDataTablePresetSlots<TColumns, NoInfer<TLayout>>
}) &
  Pick<typeof DataTablePreset, 'props'>
