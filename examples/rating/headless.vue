<script setup lang="ts">
import { ref } from 'vue'

import { GhostRating } from '@ghostvue/vue'

const difficulty = ref<number | null>(null)
</script>

<template>
  <GhostRating
    v-model="difficulty"
    class="difficulty"
    :max="3"
    aria-label="Trail difficulty"
  >
    <template #item="{ value, fill }">
      <span class="bar" :class="{ filled: fill > 0 }">{{ value }}</span>
    </template>
  </GhostRating>
</template>

<style scoped>
.difficulty {
  display: inline-flex;
  gap: 0.75rem;
}

.difficulty :deep([data-part='item']) {
  align-items: center;
  cursor: pointer;
  display: inline-flex;
  gap: 0.25rem;
  min-block-size: 1.5rem;
}

.bar {
  border: 2px solid currentColor;
  min-inline-size: 1.5rem;
  text-align: center;
}

.filled {
  border-style: double;
  border-width: 5px;
  font-weight: 700;
}
</style>
