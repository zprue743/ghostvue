<script setup lang="ts">
import { computed, inject } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostSelectContextKey,
  type GhostSelectContext,
  type GhostSelectValueSlotProps,
} from './ghost-select'
import { trackReactiveReads } from './track-reactive-reads'

defineProps</* @vue-ignore */ GhostHostAttributes<'span'>>()

const injected = inject(ghostSelectContextKey)
if (!injected) {
  throw new Error('GhostSelectValue must be used inside GhostSelect')
}
const context: GhostSelectContext = injected

defineSlots<{
  default?: (props: GhostSelectValueSlotProps) => unknown
  placeholder?: () => unknown
}>()

const slotProps = computed<GhostSelectValueSlotProps>(() => {
  trackReactiveReads(context.optionOrder, context.labelVersion)
  const values = context.selectedValues.value
  const labels = values.map((value) => context.getOptionText(value) ?? value)
  return { values, labels }
})

const displayText = computed(() => {
  const { labels } = slotProps.value
  if (labels.length === 0) {
    return context.placeholder.value
  }
  const separator = context.messages.value?.listSeparator ?? ', '
  return labels.join(separator)
})

const hasSelection = computed(() => context.selectedValues.value.length > 0)
</script>

<template>
  <span data-part="value" :data-state="hasSelection ? 'checked' : undefined">
    <slot v-if="hasSelection" v-bind="slotProps">{{ displayText }}</slot>
    <slot v-else name="placeholder">{{ displayText }}</slot>
  </span>
</template>
