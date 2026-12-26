<script setup lang="ts">
import { ref } from 'vue'

import { GhostRating, type GhostRatingSize } from '../src/components'

const score = ref<number | null>(null)
const size: GhostRatingSize = 'lg'
</script>

<template>
  <GhostRating v-model="score" :size="size" :max="4" aria-label="Service">
    <template #item="{ value, fill, preview }">
      {{ preview ? fill : value }}
    </template>
  </GhostRating>
  <!-- @vue-expect-error The rating has three sizes. -->
  <GhostRating size="xl" />
  <!-- @vue-expect-error The score is a number. -->
  <GhostRating model-value="3" />
</template>
