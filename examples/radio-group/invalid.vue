<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostRadioGroup,
  GhostRadioGroupItem,
} from '@ghostvue/themes'

const speeds = [
  { value: 'standard', label: 'Standard, 3 to 5 days' },
  { value: 'express', label: 'Express, next day' },
  { value: 'pickup', label: 'Pick up in a store' },
]

const speed = ref('express')
const isUnavailable = computed(() => speed.value === 'express')
</script>

<template>
  <GhostField :invalid="isUnavailable">
    <!-- A label's `for` cannot name a fieldset, so the group points back at it. -->
    <GhostFieldLabel id="delivery-speed-label">Delivery speed</GhostFieldLabel>
    <GhostFieldControl v-slot="field">
      <GhostRadioGroup
        v-bind="field"
        v-model="speed"
        aria-labelledby="delivery-speed-label"
        name="delivery-speed"
      >
        <label v-for="{ value, label } in speeds" :key="value" class="speed">
          <GhostRadioGroupItem :value />
          {{ label }}
        </label>
      </GhostRadioGroup>
    </GhostFieldControl>
    <GhostFieldError
      >Express is not available for this address.</GhostFieldError
    >
  </GhostField>
</template>

<style scoped>
.speed {
  align-items: center;
  color: var(--ghost-text-default);
  display: flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-xs);
}
</style>
