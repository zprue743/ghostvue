<script setup lang="ts">
import {
  GhostColorPicker,
  GhostColorPickerContent,
  GhostColorPickerPanel,
  GhostColorPickerTrigger,
} from '@ghostvue/themes'

import { controlStates } from './control-states'
</script>

<template>
  <div class="colors">
    <GhostColorPicker
      v-for="{ label, invalid, disabled } in controlStates"
      :key="label"
      default-value="#0f766e"
      :invalid="invalid"
      :disabled="disabled"
    >
      <GhostColorPickerTrigger :aria-label="`${label} color`" />
      <GhostColorPickerContent>
        <GhostColorPickerPanel />
      </GhostColorPickerContent>
    </GhostColorPicker>
  </div>
</template>

<style scoped>
.colors {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}
</style>
