<script setup lang="ts">
import { computed, inject } from 'vue'

import { ghostSelectContextKey, type GhostSelectContext } from './ghost-select'
import { trackReactiveReads } from './track-reactive-reads'

const injected = inject(ghostSelectContextKey)
if (!injected) {
  throw new Error('GhostSelectValue must be used inside GhostSelect')
}
const context: GhostSelectContext = injected

defineSlots<{
  /**
   * Renders only with a selection. `values` is the duplicate-free selection
   * in model order and `labels[i]` the label for `values[i]`; single mode
   * passes one-element arrays.
   */
  default?: (props: {
    values: readonly string[]
    labels: readonly string[]
  }) => unknown
  /** Renders only with no selection; replaces root `placeholder`. */
  placeholder?: () => unknown
}>()

/** Labels for `selectedValues`: last registered `textValue`, else the raw value. */
const labels = computed((): readonly string[] => {
  trackReactiveReads(context.optionOrder, context.labelVersion)
  return context.selectedValues.value.map(
    (value) => context.getOptionText(value) ?? value,
  )
})

const displayText = computed(() => {
  const values = context.selectedValues.value
  if (values.length === 0) {
    return context.placeholder.value
  }
  return labels.value.join(context.listSeparator.value)
})

const hasSelection = computed(() => context.selectedValues.value.length > 0)
</script>

<template>
  <span data-part="value" :data-state="hasSelection ? 'checked' : undefined">
    <slot
      v-if="hasSelection"
      :values="context.selectedValues.value"
      :labels="labels"
      >{{ displayText }}</slot
    >
    <slot v-else name="placeholder">{{ displayText }}</slot>
  </span>
</template>
