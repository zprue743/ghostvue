<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostAlertDialog,
  GhostButton,
  GhostDialogTrigger,
  type GhostAlertDialogMessages,
} from '@ghostvue/themes'

const status = shallowRef('')
let attempts = 0

// The first request fails and the next one works, so both can be seen.
async function cancelPlan(): Promise<void> {
  attempts += 1
  await new Promise((resolve) => setTimeout(resolve, 600))
  if (attempts % 2 === 1) {
    throw new Error('The billing service did not answer.')
  }
  status.value = 'Your plan ends on March 31.'
}

// The function form gets the error, to say what went wrong.
const messages: Partial<GhostAlertDialogMessages> = {
  cancel: 'Keep plan',
  pending: 'Ending your plan',
  failed: (error) =>
    `${error instanceof Error ? error.message : 'Something went wrong.'} Your plan has not changed. Try again.`,
}
</script>

<template>
  <div class="failed-request">
    <GhostAlertDialog
      title="End your plan?"
      description="You keep access until March 31. After that your team can only read its projects."
      confirm-label="End plan"
      :messages="messages"
      :action="cancelPlan"
    >
      <template #trigger>
        <GhostDialogTrigger :as="GhostButton" tone="neutral" variant="outline">
          End plan
        </GhostDialogTrigger>
      </template>
    </GhostAlertDialog>
    <p class="failed-request__status" role="status">{{ status }}</p>
  </div>
</template>

<style scoped>
.failed-request {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.failed-request__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}
</style>
