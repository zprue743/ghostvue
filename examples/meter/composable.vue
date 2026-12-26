<script setup lang="ts">
import { computed } from 'vue'

import { useGhostMeter } from '@ghostvue/vue'

const { rootProps, context } = useGhostMeter({
  value: 3.4,
  max: 5,
  valueText: ({ value, max }) => `${String(value)} out of ${String(max)}`,
})

const filled = computed(() => Math.round((context.value?.percent ?? 0) / 20))
</script>

<template>
  <div class="score">
    <span id="meter-composable-score">Review score</span>
    <div
      v-bind="rootProps"
      class="score__blocks"
      aria-labelledby="meter-composable-score"
    >
      <span
        v-for="block in 5"
        :key="block"
        class="score__block"
        :class="{ 'score__block--filled': block <= filled }"
      />
    </div>
    <span>3.4 out of 5</span>
  </div>
</template>

<style scoped>
.score {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.score__blocks {
  display: flex;
  gap: 0.25rem;
}

.score__block {
  block-size: 1rem;
  border: 1px solid currentcolor;
  inline-size: 1.5rem;
}

.score__block--filled {
  background: currentcolor;
}
</style>
