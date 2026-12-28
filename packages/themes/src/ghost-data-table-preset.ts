import { defineComponent, shallowRef, type SetupContext } from 'vue'

import {
  GhostDataTablePreset as UnstyledDataTablePreset,
  type DataTableColumnDef,
  type DataTableTableColumnRef,
  type GhostDataTablePresetExposed,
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
      THeader extends TColumns[number]['id'] = never,
    >(
      // Host attributes are type-only: the runtime props option lists the
      // declared props, so these stay fallthrough attributes.
      props: GhostDataTablePresetProps<TColumns, TLayout, THeader> &
        GhostHostAttributes<'table'>,
      { expose, slots }: SetupContext,
    ) => {
      const preset = shallowRef<GhostDataTablePresetExposed | null>(null)
      expose({
        scrollToRow: (rowId, options) =>
          preset.value?.scrollToRow(rowId, options) ?? false,
        scrollToOffset: (offset, options) => {
          preset.value?.scrollToOffset(offset, options)
        },
        getScrollOffset: () => preset.value?.getScrollOffset() ?? 0,
        invalidateTabbableCache: (rowIds) => {
          preset.value?.invalidateTabbableCache(rowIds)
        },
      } satisfies GhostDataTablePresetExposed)
      const themedScope = useThemedScopeWrapper('table', {
        class: 'ghost-data-table-preset',
        'data-themed': '',
      })
      return () =>
        themedScope(UnstyledDataTablePreset, { ...props, ref: preset }, slots)
    },
    {
      name: 'GhostDataTablePreset',
      inheritAttrs: false,
    },
  ),
  { props: { columns: Array, layoutSlots: Array, headerControls: Array } },
)

/** Themed preset that retains the headless preset's typed cell and layout slots. */
// Layout ownership and all slot invocation stay in the headless preset.
export const GhostDataTablePreset = DataTablePreset as (new <
  TColumns extends readonly DataTableTableColumnRef[] =
    readonly DataTableColumnDef<unknown>[],
  TLayout extends GhostDataTablePresetLayoutSlotName = never,
  THeader extends TColumns[number]['id'] = never,
>(
  ...args: ConstructorParameters<
    typeof DataTablePreset<TColumns, TLayout, THeader>
  >
) => InstanceType<typeof DataTablePreset<TColumns, TLayout, THeader>> &
  GhostDataTablePresetExposed & {
    $slots: GhostDataTablePresetSlots<
      TColumns,
      NoInfer<TLayout>,
      NoInfer<THeader>
    >
  }) &
  Pick<typeof DataTablePreset, 'props'>
