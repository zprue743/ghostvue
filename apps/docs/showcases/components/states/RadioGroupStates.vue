<script setup lang="ts">
import { GhostRadioGroup, GhostRadioGroupItem } from '@ghostvue/themes'

import { controlStates } from './control-states'
</script>

<template>
  <div class="radios">
    <GhostRadioGroup
      v-for="{ label, invalid, disabled } in controlStates"
      :key="label"
      :aria-label="`${label} density`"
      default-value="comfortable"
      orientation="horizontal"
      :invalid="invalid"
      :disabled="disabled"
    >
      <label class="radios__option">
        <GhostRadioGroupItem value="compact" />
        Compact
      </label>
      <label class="radios__option">
        <GhostRadioGroupItem value="comfortable" />
        {{ label }}
      </label>
    </GhostRadioGroup>
  </div>
</template>

<style scoped>
.radios {
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-stack-md);
}

.radios__option {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}
</style>
