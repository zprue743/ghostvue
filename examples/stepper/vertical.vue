<script setup lang="ts">
import { ref } from 'vue'

import { GhostStepper } from '@ghostvue/themes'

const steps = [
  {
    value: 'profile',
    label: 'Complete your profile',
    description: 'Add a photo and a display name.',
    completed: true,
  },
  {
    value: 'calendar',
    label: 'Connect a calendar',
    description: 'Sync availability from Google or Outlook.',
  },
  {
    value: 'hours',
    label: 'Set working hours',
    description: 'Teammates only book you inside these hours.',
  },
  {
    value: 'billing',
    label: 'Add billing details',
    description: 'Only workspace owners can change billing.',
    disabled: true,
  },
]

const current = ref('calendar')
</script>

<template>
  <div class="onboarding">
    <GhostStepper
      v-model="current"
      :steps="steps"
      navigation="free"
      orientation="vertical"
      aria-label="Onboarding checklist"
    />
    <p class="onboarding__status">Open task: {{ current }}</p>
  </div>
</template>

<style scoped>
.onboarding {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 28rem;
}

.onboarding__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
