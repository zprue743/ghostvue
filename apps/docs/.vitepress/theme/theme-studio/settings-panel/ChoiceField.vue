<script setup lang="ts">
import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  type GhostFieldControlSlotProps,
} from '@ghostvue/themes'

import StudioSelect from './StudioSelect.vue'

/* A few options side by side, or in a list where their words would break. */
defineProps<{
  options: readonly { label: string; value: string }[]
  field: GhostFieldControlSlotProps
  labelId: string
  narrow: boolean
}>()
const value = defineModel<string>({ required: true })
</script>

<template>
  <StudioSelect
    v-if="narrow"
    v-bind="field"
    v-model="value"
    :aria-labelledby="labelId"
    :options="options"
  />
  <GhostSegmentedControl
    v-else
    class="theme-setting__choice"
    size="sm"
    :aria-labelledby="labelId"
    :aria-describedby="field['aria-describedby']"
    :model-value="value"
    @update:model-value="(next) => (value = String(next))"
  >
    <GhostSegmentedControlItem
      v-for="option in options"
      :key="option.value"
      :value="option.value"
      >{{ option.label }}</GhostSegmentedControlItem
    >
  </GhostSegmentedControl>
</template>
