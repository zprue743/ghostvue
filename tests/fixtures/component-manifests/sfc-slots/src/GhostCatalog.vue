<script
  setup
  lang="ts"
  generic="
    TEntry extends CatalogEntry,
    TColumns extends readonly CatalogColumn[] = readonly CatalogColumn[],
    TRegion extends CatalogRegionName = never
  "
>
import type {
  CatalogColumn,
  CatalogEntry,
  CatalogRegionName,
  CatalogSlots,
} from './ghost-catalog'

defineProps<{
  entries: readonly TEntry[]
  /**
   * Columns to show. Defaults to the columns of the parent table.
   * @inheritedFrom GhostTable
   */
  columns?: TColumns
  regions?: readonly TRegion[]
}>()

defineSlots<CatalogSlots<TEntry, TColumns, NoInfer<TRegion>>>()
</script>

<template>
  <div>{{ entries.length }}</div>
</template>
