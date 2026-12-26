<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostRating } from '@ghostvue/themes'

const previous = { total: 128, count: 37 }
const vote = ref<number | null>(null)
const count = computed(() => previous.count + (vote.value === null ? 0 : 1))
const average = computed(
  () => (previous.total + (vote.value ?? 0)) / count.value,
)
</script>

<template>
  <div class="rating-average">
    <div class="rating-average-score">
      <GhostRating
        readonly
        size="sm"
        :model-value="average"
        aria-label="Average rating"
      />
      {{ average.toFixed(1) }} from {{ count }} reviews
    </div>
    <span id="your-rating">Your rating</span>
    <!-- Read-only once you have voted. Focus stays on the rating. -->
    <GhostRating
      v-model="vote"
      :readonly="vote !== null"
      aria-labelledby="your-rating"
    />
  </div>
</template>

<style scoped>
.rating-average {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
}

.rating-average-score {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}
</style>
