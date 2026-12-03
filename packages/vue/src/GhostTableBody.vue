<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostTableSectionExposed } from './ghost-table'
import { mergeGhostTablePartAttrs, useGhostTableBody } from './use-ghost-table'

defineProps</* @vue-ignore */ GhostHostAttributes<'tbody'>>()

defineOptions({
  inheritAttrs: false,
})

defineSlots<{ default(): unknown }>()

const attrs = useAttrs()
const element = useTemplateRef<HTMLTableSectionElement>('element')
const { rootProps } = useGhostTableBody()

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
  <tbody ref="element" v-bind="mergedAttrs">
    <slot />
  </tbody>
</template>
