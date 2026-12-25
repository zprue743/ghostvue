<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostDialog,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostEditable,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
  type GhostEditableCancelDetail,
} from '@ghostvue/themes'

const view = ref('My tasks')
const project = ref('Website relaunch')
const note = ref('')

function onCancel({ reason, draft }: GhostEditableCancelDetail): void {
  // Escape and Cancel are the user's own choice, so there is nothing to report.
  if (reason !== 'user') note.value = `Not saved: ${draft}`
}
</script>

<template>
  <div class="overlays">
    <div class="actions">
      <GhostPopover>
        <GhostPopoverTrigger :as="GhostButton" variant="outline">
          View options
        </GhostPopoverTrigger>
        <GhostPopoverContent aria-label="View options" :offset="8">
          <GhostEditable v-model="view" label="View name" />
        </GhostPopoverContent>
      </GhostPopover>
      <GhostDialog>
        <GhostDialogTrigger :as="GhostButton" variant="outline">
          Project details
        </GhostDialogTrigger>
        <GhostDialogOverlay />
        <GhostDialogContent>
          <GhostDialogTitle>Project details</GhostDialogTitle>
          <GhostDialogDescription>
            Select the name to change it.
          </GhostDialogDescription>
          <GhostEditable
            v-model="project"
            label="Project name"
            commit-on="action"
            block
            @update:editing="note = ''"
            @cancel="onCancel"
          />
        </GhostDialogContent>
      </GhostDialog>
    </div>
    <p>View: {{ view }}. Project: {{ project }}.</p>
    <p role="status">{{ note }}</p>
  </div>
</template>

<style scoped>
.overlays {
  display: grid;
  gap: var(--ghost-space-gap-md);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.overlays p {
  margin: 0;
}
</style>
