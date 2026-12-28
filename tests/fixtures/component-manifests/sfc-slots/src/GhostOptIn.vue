<script
  setup
  lang="ts"
  generic="
    TColumns extends readonly CatalogColumn[] = readonly CatalogColumn[],
    TListed extends TColumns[number]['id'] = never
  "
>
import type { CatalogColumn, OptInSlots } from './ghost-catalog'

defineProps<{
  columns: TColumns
  listed?: readonly TListed[]
}>()

defineSlots<OptInSlots<TColumns, NoInfer<TListed>>>()
</script>

<template>
  <div>{{ columns.length }}</div>
</template>
