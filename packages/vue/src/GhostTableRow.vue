<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostTableRowExposed } from './ghost-table'
import { mergeGhostTablePartAttrs, useGhostTableRow } from './use-ghost-table'

defineProps</* @vue-ignore */ GhostHostAttributes<'tr'>>()

defineOptions({
  inheritAttrs: false,
})

defineSlots<{ default(): unknown }>()

const attrs = useAttrs()
const element = useTemplateRef<HTMLTableRowElement>('element')
const { rootProps } = useGhostTableRow()

const mergedAttrs = computed(() =>
  mergeGhostTablePartAttrs(attrs, rootProps.value),
)

defineExpose<GhostTableRowExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <tr ref="element" v-bind="mergedAttrs">
    <slot />
  </tr>
</template>
