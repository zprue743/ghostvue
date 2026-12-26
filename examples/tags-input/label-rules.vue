<script setup lang="ts">
import { ref } from 'vue'

import { GhostField, GhostTagsInput } from '@ghostvue/themes'

const labels = ref<string[]>(['frontend'])
const error = ref('')

function update(next: string[]): void {
  const clean = [...new Set(next.map((label) => label.toLowerCase()))]
  const added = clean.some((label) => !labels.value.includes(label))

  error.value = ''
  if (clean.length > 5) {
    error.value = 'Use at most five labels.'
  } else if (next.length > labels.value.length && !added) {
    error.value = 'That label is already in the list.'
  }
  labels.value = clean.slice(0, 5)
}
</script>

<template>
  <GhostField
    v-slot="{ control }"
    class="label-rules"
    label="Labels"
    description="Up to five labels in lowercase. Paste a list to add one label per line."
    :error="error"
  >
    <GhostTagsInput
      v-bind="control"
      :model-value="labels"
      placeholder="Add a label"
      @update:model-value="update"
    />
  </GhostField>
</template>

<style scoped>
.label-rules {
  inline-size: min(100%, 28rem);
}
</style>
