<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostRating, type GhostRatingSize } from '@ghostvue/themes'

/*
 * Optional so the sample runs as-is; the docs props playground passes them
 * to try other states. The defaults are what this sample renders.
 */
const {
  size = 'sm',
  disabled,
  readonly,
} = defineProps<{
  size?: GhostRatingSize
  disabled?: boolean
  readonly?: boolean
}>()

const minimum = ref<number | null>(3)
const hotels = [
  { name: 'Harbor House', stars: 5 },
  { name: 'Station Hotel', stars: 3 },
  { name: 'Pine Lodge', stars: 4 },
  { name: 'City Hostel', stars: 2 },
]
const matches = computed(() =>
  hotels.filter((hotel) => hotel.stars >= (minimum.value ?? 0)),
)
</script>

<template>
  <div class="rating-filter">
    <span id="minimum-stars">Minimum stars</span>
    <GhostRating
      v-model="minimum"
      clearable
      :size
      :disabled
      :readonly
      aria-labelledby="minimum-stars"
      aria-describedby="minimum-stars-hint"
    />
    <p id="minimum-stars-hint">Choose the same star again to clear.</p>
    <ul aria-label="Hotels">
      <li v-for="hotel in matches" :key="hotel.name">
        {{ hotel.name }}, {{ hotel.stars }} stars
      </li>
    </ul>
  </div>
</template>

<style scoped>
.rating-filter {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
}

.rating-filter :is(p, ul) {
  margin: 0;
}
</style>
