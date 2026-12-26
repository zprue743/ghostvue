<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostButton, GhostProgress } from '@ghostvue/themes'

import '@ghostvue/themes/recipes/progress-ring.css'

const total = 48
const uploaded = ref(18)
const isDone = computed(() => uploaded.value === total)

function next(): void {
  uploaded.value = isDone.value ? 0 : Math.min(total, uploaded.value + 10)
}
</script>

<template>
  <div class="rings">
    <div class="rings__row">
      <!-- The slot shows the percent. A screen reader gets the value text. -->
      <GhostProgress
        v-slot="{ percent }"
        data-shape="ring"
        size="lg"
        :tone="isDone ? 'success' : 'accent'"
        :value="uploaded"
        :max="total"
        label="Uploading photos"
        :value-text="`${uploaded} of ${total} photos`"
      >
        {{ percent === null ? '' : `${Math.round(percent)}%` }}
      </GhostProgress>
      <div class="rings__text">
        <strong>Uploading photos</strong>
        <span>{{ uploaded }} of {{ total }}</span>
      </div>
      <GhostButton size="sm" variant="outline" tone="neutral" @click="next">
        {{ isDone ? 'Start again' : 'Next batch' }}
      </GhostButton>
    </div>

    <div class="rings__row">
      <GhostProgress data-shape="ring" size="sm" label="Preparing the album" />
      <span class="rings__text">Preparing the album…</span>
    </div>
  </div>
</template>

<style scoped>
.rings,
.rings__text {
  display: grid;
}

.rings {
  color: var(--ghost-text-default);
  font-family: var(--ghost-type-family-sans);
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-stack-md);
}

.rings__row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-md);
}
</style>
