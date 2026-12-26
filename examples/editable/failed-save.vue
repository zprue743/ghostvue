<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

import { GhostButton, GhostEditable } from '@ghostvue/themes'

const name = ref('Backlog')
const failed = ref<string | null>(null)
const status = ref('The first save fails, so you can see the retry.')
let attempts = 0
let timer: ReturnType<typeof setTimeout> | undefined

function save(next: string): void {
  const previous = name.value
  name.value = next
  failed.value = null
  status.value = 'Saving…'
  clearTimeout(timer)
  // Stands in for a request.
  timer = setTimeout(() => {
    attempts += 1
    if (attempts > 1) {
      status.value = `Saved as ${next}.`
      return
    }
    name.value = previous
    failed.value = next
    status.value = `Could not save ${next}.`
  }, 600)
}

onBeforeUnmount(() => {
  clearTimeout(timer)
})
</script>

<template>
  <div class="column-name">
    <GhostEditable
      label="Column name"
      :model-value="name"
      :invalid="failed !== null"
      aria-describedby="column-status"
      @update:model-value="save"
    />
    <p id="column-status" role="status">{{ status }}</p>
    <GhostButton v-if="failed !== null" size="sm" @click="save(failed)">
      Try again with {{ failed }}
    </GhostButton>
  </div>
</template>

<style scoped>
.column-name {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
}

.column-name p {
  margin: 0;
}
</style>
