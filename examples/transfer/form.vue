<script setup lang="ts">
import { ref } from 'vue'

import { GhostButton, GhostSwitch, GhostTransfer } from '@ghostvue/themes'

const reports = [
  { value: 'sales', label: 'Sales' },
  { value: 'traffic', label: 'Traffic' },
  { value: 'support', label: 'Support tickets' },
  { value: 'revenue', label: 'Revenue' },
]
const paused = ref(false)
const sent = ref('')

function submit(event: Event): void {
  const data = new FormData(event.target as HTMLFormElement)
  sent.value = `Sent: ${data.getAll('report').map(String).join(', ') || 'nothing'}`
}
</script>

<template>
  <form class="digest" @submit.prevent="submit" @reset="sent = ''">
    <label class="pause">
      <GhostSwitch v-model="paused" />
      Pause the weekly email
    </label>
    <fieldset :disabled="paused">
      <legend id="digest-legend">Weekly email</legend>
      <GhostTransfer
        name="report"
        size="sm"
        :items="reports"
        :default-value="['sales']"
        source-label="Other reports"
        target-label="Included reports"
        aria-labelledby="digest-legend"
      />
    </fieldset>
    <div class="actions">
      <GhostButton type="submit" size="sm">Submit</GhostButton>
      <GhostButton type="reset" size="sm" variant="outline">Reset</GhostButton>
    </div>
    <p role="status">{{ sent }}</p>
  </form>
</template>

<style scoped>
.digest {
  display: grid;
  gap: var(--ghost-space-gap-md);
}

.digest fieldset {
  border: 0;
  margin: 0;
  min-inline-size: 0;
  padding: 0;
}

.digest legend {
  font-weight: var(--ghost-type-weight-semibold);
  margin-block-end: var(--ghost-space-gap-sm);
  padding: 0;
}

.pause,
.actions {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.digest p {
  margin: 0;
  min-block-size: 1lh;
}
</style>
