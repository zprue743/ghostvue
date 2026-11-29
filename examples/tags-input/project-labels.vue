<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostTagsInput,
} from '@ghostvue/themes'

const initialLabels = ['frontend']
const labels = ref<string[]>([...initialLabels])
const saved = ref<string[] | null>(null)

function save(event: SubmitEvent): void {
  if (!(event.target instanceof HTMLFormElement)) return
  saved.value = new FormData(event.target).getAll('labels').map(String)
}
</script>

<template>
  <form class="project-labels" @submit.prevent="save">
    <GhostField required>
      <GhostFieldLabel>Project labels</GhostFieldLabel>
      <GhostFieldDescription>
        Press Enter to add a label. Press Backspace on the empty entry to focus
        the last label's remove button.
      </GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostTagsInput
          v-bind="field"
          v-model="labels"
          :default-value="initialLabels"
          name="labels"
          placeholder="Add a label"
        />
      </GhostFieldControl>
    </GhostField>
    <div class="project-label-actions">
      <GhostButton type="submit">Save project</GhostButton>
      <GhostButton type="reset">Reset labels</GhostButton>
    </div>
    <p v-if="saved">Saved labels: {{ saved.join(', ') }}</p>
  </form>
</template>

<style scoped>
.project-labels,
.project-label-actions {
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.project-labels {
  flex-direction: column;
  inline-size: min(100%, 28rem);
}

.project-label-actions {
  flex-wrap: wrap;
}
</style>
