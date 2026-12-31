<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostSwitch,
} from '@ghostvue/themes'

const twoStep = ref(false)
const guestLinks = ref(true)
const isExposed = computed(() => guestLinks.value && !twoStep.value)
</script>

<template>
  <div class="policy">
    <GhostField :invalid="!twoStep">
      <div class="policy__row">
        <GhostFieldLabel class="policy__label"
          >Two-step sign-in</GhostFieldLabel
        >
        <GhostFieldControl v-slot="field">
          <GhostSwitch v-bind="field" v-model="twoStep" />
        </GhostFieldControl>
      </div>
      <GhostFieldError>Your organization requires it.</GhostFieldError>
    </GhostField>

    <GhostField :invalid="isExposed">
      <div class="policy__row">
        <GhostFieldLabel class="policy__label">Guest links</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostSwitch v-bind="field" v-model="guestLinks" />
        </GhostFieldControl>
      </div>
      <GhostFieldError>Turn on two-step sign-in first.</GhostFieldError>
    </GhostField>
  </div>
</template>

<style scoped>
.policy {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 22rem;
}

.policy__row {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-md);
  justify-content: space-between;
}

.policy__label {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
}
</style>
