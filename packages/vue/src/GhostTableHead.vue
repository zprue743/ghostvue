<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostTableSectionExposed } from './ghost-table'
import { mergeGhostTablePartAttrs, useGhostTableHead } from './use-ghost-table'

defineProps</* @vue-ignore */ GhostHostAttributes<'thead'>>()

defineOptions({
  inheritAttrs: false,
})

defineSlots<{ default(): unknown }>()

const attrs = useAttrs()
const element = useTemplateRef<HTMLTableSectionElement>('element')
const { rootProps } = useGhostTableHead()

const mergedAttrs = computed(() =>
  mergeGhostTablePartAttrs(attrs, rootProps.value),
)

defineExpose<GhostTableSectionExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <thead ref="element" v-bind="mergedAttrs">
    <slot />
  </thead>
</template>
