import { defineComponent, type SetupContext } from 'vue'

import {
  GhostDataTablePreset as UnstyledDataTablePreset,
  type DataTableColumnDef,
  type DataTableTableColumnRef,
  type GhostDataTablePresetLayoutSlotName,
  type GhostDataTablePresetProps,
  type GhostDataTablePresetSlots,
  type GhostHostAttributes,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'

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
      { slots }: SetupContext,
    ) => {
      const themedScope = useThemedScopeWrapper('table', {
        class: 'ghost-data-table-preset',
        'data-themed': '',
      })
      return () => themedScope(UnstyledDataTablePreset, { ...props }, slots)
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
