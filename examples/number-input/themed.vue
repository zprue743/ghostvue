<script setup lang="ts">
import { ref } from 'vue'

import { GhostNumberInput, type GhostInputSize } from '@ghostvue/themes'

/*
 * Optional so the sample runs as-is; the docs props playground passes them
 * to try other states. The defaults are what this sample renders.
 */
const {
  size = 'lg',
  disabled,
  invalid,
} = defineProps<{
  size?: GhostInputSize
  disabled?: boolean
  invalid?: boolean
}>()

const retryDelay = ref(30)
</script>

<template>
  <label for="retry-delay">Retry delay</label>
  <!-- The unit format shows "30 seconds" in the field and in aria-valuetext. -->
  <GhostNumberInput
    id="retry-delay"
    v-model="retryDelay"
    :min="0"
    :max="300"
    :step="15"
    locale="en-US"
    :format-options="{ style: 'unit', unit: 'second', unitDisplay: 'long' }"
    decrement-label="Shorten retry delay"
    increment-label="Lengthen retry delay"
    :size
    :disabled
    :invalid
    block
    name="retry-delay"
  />
</template>
