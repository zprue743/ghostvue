<script setup lang="ts">
import { computed, shallowRef } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostMeter,
  type GhostMeterSize,
} from '@ghostvue/themes'
import { useGhostMeter } from '@ghostvue/vue'

/*
 * Optional so the sample runs as-is; the docs props playground passes it to
 * size the bar. The default is what this sample renders.
 */
const { size = 'lg' } = defineProps<{
  size?: GhostMeterSize
}>()

const used = shallowRef(38)

/*
 * One set of numbers for the bar and for the text. `optimum: 0` says that less
 * is better: up to 35 GB is fine, and above 45 GB is critical.
 */
const quota = { max: 50, low: 35, high: 45, optimum: 0 }
const { context } = useGhostMeter({ ...quota, value: used })

function remove(): void {
  if (used.value >= 5) used.value -= 5
}

const status = computed(() => {
  switch (context.value?.level) {
    case 'critical':
      return used.value > quota.max ? 'over the limit' : 'almost full'
    case 'suboptimum':
      return 'filling up'
    default:
      return 'plenty of room'
  }
})
const amount = computed(() => `${String(used.value)} of 50 GB used`)
</script>

<template>
  <GhostCard class="quota">
    <div class="quota__head">
      <h2 id="meter-storage-quota" class="quota__title">Team storage</h2>
      <!-- The words say what the color says, for everyone who can't use it. -->
      <p class="quota__text">{{ amount }}, {{ status }}</p>
    </div>
    <GhostMeter
      v-bind="quota"
      :value="used"
      :value-text="`${amount}, ${status}`"
      aria-labelledby="meter-storage-quota"
      :size
    />
    <div class="quota__actions">
      <GhostButton size="sm" variant="outline" @click="used += 5">
        Upload 5 GB
      </GhostButton>
      <!-- aria-disabled, not disabled: a disabled button would lose keyboard focus. -->
      <GhostButton
        size="sm"
        variant="ghost"
        tone="neutral"
        :aria-disabled="used < 5 ? 'true' : undefined"
        :data-state="used < 5 ? 'disabled' : undefined"
        @click="remove"
      >
        Delete 5 GB
      </GhostButton>
    </div>
  </GhostCard>
</template>

<style scoped>
.quota {
  inline-size: min(100%, 28rem);
}

.quota__head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs) var(--ghost-space-gap-md);
  justify-content: space-between;
  margin-block-end: var(--ghost-space-gap-sm);
}

.quota__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  margin: 0;
}

.quota__text {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.quota__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  margin-block-start: var(--ghost-space-stack-md);
}
</style>
