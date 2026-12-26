<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostEditable,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
} from '@ghostvue/themes'

const sent = ref('')

function submit(event: Event): void {
  const data = new FormData(event.target as HTMLFormElement)
  sent.value = `Sent: ${data.get('viewName') as string}`
}
</script>

<template>
  <form class="view-form" @submit.prevent="submit" @reset="sent = ''">
    <GhostField>
      <GhostFieldLabel>View name</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostEditable
          v-bind="field"
          label="View name"
          name="viewName"
          default-value="Open invoices"
          commit-on="action"
          block
        />
      </GhostFieldControl>
      <GhostFieldDescription>Shown in the sidebar.</GhostFieldDescription>
    </GhostField>
    <div class="actions">
      <GhostButton type="submit" size="sm">Submit form</GhostButton>
      <GhostButton type="reset" size="sm" variant="outline">Reset</GhostButton>
    </div>
    <p role="status">{{ sent }}</p>
  </form>
</template>

<style scoped>
.view-form {
  display: grid;
  gap: var(--ghost-space-gap-md);
  max-inline-size: 24rem;
}

.actions {
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.view-form p {
  margin: 0;
  min-block-size: 1lh;
}
</style>
