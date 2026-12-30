<script setup lang="ts">
import type { GhostFieldControlSlotProps } from '@ghostvue/themes'

import NumberField from './NumberField.vue'

/* A setting that is several numbers, each with its own small label. */
defineProps<{
  label: string
  numbers: readonly {
    label: string
    value: number | undefined
    min: number
    max: number
    step: number
  }[]
  field: GhostFieldControlSlotProps
  labelId: string
}>()
const emit = defineEmits<{ change: [index: number, value: number] }>()
</script>

<template>
  <div class="theme-setting__pair">
    <div v-for="(number, index) in numbers" :key="number.label">
      <span :id="`${labelId}-${String(index)}`" class="theme-setting__mode">{{
        number.label
      }}</span>
      <!-- An emptied field gets its number back: the setting needs all of them. -->
      <NumberField
        v-bind="number"
        :label="`${label} ${number.label}`"
        :aria-labelledby="`${labelId} ${labelId}-${String(index)}`"
        :aria-describedby="field['aria-describedby']"
        :invalid="field.invalid"
        @change="(value) => value !== undefined && emit('change', index, value)"
      />
    </div>
  </div>
</template>
