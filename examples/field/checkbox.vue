<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostCheckbox,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
} from '@ghostvue/themes'

const digest = ref(false)
</script>

<template>
  <GhostField>
    <GhostFieldLabel associate="wrap" class="digest-label">
      <GhostFieldControl v-slot="field">
        <GhostCheckbox v-bind="field" v-model="digest" name="digest" />
      </GhostFieldControl>
      Weekly activity digest
    </GhostFieldLabel>
  </GhostField>
</template>

<style scoped>
.digest-label {
  display: inline-flex;
  align-items: center;
  gap: var(--ghost-space-gap-xs);
}
</style>
