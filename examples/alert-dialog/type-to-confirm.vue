<script setup lang="ts">
import { shallowRef, watch } from 'vue'

import {
  GhostAlertDialog,
  GhostButton,
  GhostDialogTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/themes'

const project = 'atlas-web'

const open = shallowRef(false)
const typed = shallowRef('')
const status = shallowRef('')

watch(open, (isOpen) => {
  if (isOpen) typed.value = ''
})

function deleteProject(): void {
  status.value = `Deleted ${project}.`
}
</script>

<template>
  <div class="type-to-confirm">
    <GhostAlertDialog
      v-model:open="open"
      :title="`Delete ${project}?`"
      description="Its deployments, domains and logs are deleted too. This cannot be undone."
      confirm-label="Delete project"
      :confirm-disabled="typed !== project"
      :action="deleteProject"
    >
      <template #trigger>
        <GhostDialogTrigger :as="GhostButton" tone="danger" variant="outline">
          Delete project
        </GhostDialogTrigger>
      </template>

      <GhostField>
        <GhostFieldLabel>Type {{ project }} to confirm</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <!-- data-autofocus: the field gets focus instead of Cancel. -->
          <GhostInput
            v-bind="field"
            v-model="typed"
            autocomplete="off"
            block
            data-autofocus
            spellcheck="false"
          />
        </GhostFieldControl>
      </GhostField>
    </GhostAlertDialog>
    <p class="type-to-confirm__status" role="status">{{ status }}</p>
  </div>
</template>

<style scoped>
.type-to-confirm {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.type-to-confirm__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}
</style>
