<script setup lang="ts">
import { GhostNumberInput } from '@ghostvue/themes'

/*
 * A small field for a number. Attributes such as `id` and `aria-labelledby` go
 * to the field. An empty field emits `undefined`.
 */
defineOptions({ inheritAttrs: false })

defineProps<{
  /** Names the buttons beside the field. */
  label: string
  value: number | undefined
  min: number
  max: number
  step: number
}>()
const emit = defineEmits<{ change: [value: number | undefined] }>()

/** Enough for 0.8125rem. More would only show how computers add 0.1 and 0.2. */
const DIGITS = 4

function onChange(value: number | null): void {
  emit('change', value === null ? undefined : Number(value.toFixed(DIGITS)))
}
</script>

<template>
  <!-- The Studio is in English, and shows numbers as they are in the code. -->
  <GhostNumberInput
    v-bind="$attrs"
    size="sm"
    block
    locale="en"
    :format-options="{ maximumFractionDigits: DIGITS, useGrouping: false }"
    :decrement-label="`Decrease ${label}`"
    :increment-label="`Increase ${label}`"
    :min="min"
    :max="max"
    :step="step"
    :model-value="value ?? null"
    @update:model-value="onChange"
  />
</template>
