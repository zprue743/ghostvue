<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostAlertDialog,
  GhostButton,
  GhostDialogTrigger,
} from '@ghostvue/themes'

const status = shallowRef('')

// Stands in for a request. The dialog waits for the returned promise.
async function deleteWorkspace(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 800))
  status.value = 'Workspace deleted.'
}
</script>

<template>
  <div class="delete-workspace">
    <GhostAlertDialog
      title="Delete workspace?"
      description="This removes 12 projects and cannot be undone."
      confirm-label="Delete workspace"
      :messages="{ pending: 'Deleting the workspace' }"
      :action="deleteWorkspace"
    >
      <template #trigger>
        <GhostDialogTrigger :as="GhostButton" tone="danger" variant="outline">
          Delete workspace
        </GhostDialogTrigger>
      </template>
    </GhostAlertDialog>
    <p class="delete-workspace__status" role="status">{{ status }}</p>
  </div>
</template>

<style scoped>
.delete-workspace {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.delete-workspace__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}
</style>
