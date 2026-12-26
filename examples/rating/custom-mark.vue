<script setup lang="ts">
import { ref } from 'vue'

import { GhostRating } from '@ghostvue/themes'

const heat = ref<number | null>(2)
const labels = ['Mild', 'Medium', 'Hot', 'Very hot']
</script>

<template>
  <div class="rating-heat">
    <span id="heat-level">How spicy?</span>
    <GhostRating
      v-model="heat"
      :max="4"
      size="lg"
      aria-labelledby="heat-level"
      :messages="{
        valueLabel: (value, max) =>
          `${labels[value - 1]}, ${value} out of ${max}`,
      }"
    >
      <template #item="{ fill }">
        <svg viewBox="0 0 16 16" width="1em" height="1em">
          <path
            d="M8 1c1 3 4 4.500 4 8.500a4 4 0 0 1-8 0C4 7.500 5 6.500 5.500 5c1 .5 1.500 1.500 1.500 2C8 5.500 8.500 3.500 8 1z"
            :fill="fill > 0 ? 'currentColor' : 'none'"
            stroke="currentColor"
          />
        </svg>
      </template>
    </GhostRating>
    <p>{{ heat === null ? 'Not chosen' : labels[heat - 1] }}</p>
  </div>
</template>

<style scoped>
.rating-heat {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
}

.rating-heat p {
  margin: 0;
}
</style>
