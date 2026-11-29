<script setup lang="ts">
import { ref } from 'vue'

import { GhostNumberInput } from '@ghostvue/themes'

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
    size="lg"
    block
    name="retry-delay"
  />
</template>
