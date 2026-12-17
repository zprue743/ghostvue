<script setup lang="ts">
import {
  computed,
  inject,
  onUnmounted,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostTableContextKey,
  type GhostTableCaptionExposed,
} from './ghost-table'
import {
  mergeGhostTablePartAttrs,
  useGhostTableCaption,
} from './use-ghost-table'
import { useGhostId } from './use-ghost-id'

defineProps</* @vue-ignore */ GhostHostAttributes<'caption'>>()

defineOptions({
  inheritAttrs: false,
  // Lets GhostTable find this caption in its slot without importing it.
  ghostTableCaption: true,
})

defineSlots<{ default(): unknown }>()

const context = inject(ghostTableContextKey, null)
const attrs = useAttrs()
const element = useTemplateRef<HTMLTableCaptionElement>('element')
const generatedId = useGhostId('ghost-table-caption')
const { rootProps } = useGhostTableCaption()

// Inside a table, the table owns the default id so it can name its scroll
// region in server markup; `generatedId` still runs so useId stays stable.
const captionId = computed(() => {
  const custom = attrs['id']
  if (typeof custom === 'string' && custom.length > 0) return custom
  return context?.defaultCaptionId.value ?? generatedId.value
})

watch(
  captionId,
  (id) => {
    context?.setCaptionId(id)
  },
  { immediate: true },
)

onUnmounted(() => {
  context?.setCaptionId(undefined)
})

const mergedAttrs = computed(() =>
  mergeGhostTablePartAttrs({ ...attrs, id: captionId.value }, rootProps.value),
)

defineExpose<GhostTableCaptionExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <caption ref="element" v-bind="mergedAttrs">
    <slot />
  </caption>
</template>
