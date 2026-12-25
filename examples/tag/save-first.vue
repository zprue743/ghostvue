<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

import { GhostTag, GhostTagGroup } from '@ghostvue/themes'

const reviewers = ref(['Ana Silva', 'Marcus Lee', 'Priya Nair', 'Tom Baker'])
const saving = ref(new Set<string>())
const status = ref('Tom Baker is required, so the server keeps that reviewer.')
const timers = new Set<ReturnType<typeof setTimeout>>()

// Stands in for a request.
function saveRemoval(name: string): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      timers.delete(timer)
      resolve(name !== 'Tom Baker')
    }, 800)
    timers.add(timer)
  })
}

async function removeReviewer(name: string): Promise<void> {
  saving.value.add(name)
  status.value = `Removing ${name}…`
  const accepted = await saveRemoval(name)
  saving.value.delete(name)
  if (accepted) {
    reviewers.value = reviewers.value.filter((reviewer) => reviewer !== name)
    status.value = `${name} was removed.`
  } else {
    status.value = `${name} is a required reviewer and was not removed.`
  }
}

onBeforeUnmount(() => {
  for (const timer of timers) clearTimeout(timer)
})
</script>

<template>
  <div class="tag-reviewers">
    <p id="reviewers-label"><strong>Reviewers</strong></p>
    <GhostTagGroup aria-labelledby="reviewers-label">
      <GhostTag
        v-for="name in reviewers"
        :key="name"
        removable
        tone="accent"
        :disabled="saving.has(name)"
        @remove="removeReviewer(name)"
      >
        {{ name }}
      </GhostTag>
    </GhostTagGroup>
    <p role="status">{{ status }}</p>
  </div>
</template>

<style scoped>
.tag-reviewers {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.tag-reviewers p {
  margin: 0;
}
</style>
