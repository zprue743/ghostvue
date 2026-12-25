<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostButton, GhostProgress } from '@ghostvue/themes'

const steps = [
  'Installing packages',
  'Building images',
  'Running checks',
  'Publishing',
]

const finishedSteps = ref(2)
const isPaused = ref(false)

const isDone = computed(() => finishedSteps.value === steps.length)
const isRunning = computed(() => !isPaused.value && !isDone.value)

// Movement alone says nothing to a screen reader, or to anyone who asks what is
// taking so long, so the current step is always in the text as well.
const statusText = computed(() => {
  if (isDone.value) return 'Release published'
  const step = steps[finishedSteps.value] ?? ''
  return isPaused.value ? `Paused: ${step}` : `${step}…`
})
const valueText = computed(
  () =>
    `${String(finishedSteps.value)} of ${String(steps.length)} steps done. ${statusText.value}`,
)

// Stands in for the server reporting that a step ended.
function finishStep(): void {
  finishedSteps.value = isDone.value ? 0 : finishedSteps.value + 1
}
</script>

<template>
  <section class="release-run" aria-labelledby="release-run-title">
    <h2 id="release-run-title" class="release-run__title">Release 2.4.0</h2>

    <div class="release-run__job">
      <div class="release-run__row">
        <span role="status">{{ statusText }}</span>
        <span class="release-run__count">
          {{ finishedSteps }} of {{ steps.length }} steps
        </span>
      </div>
      <GhostProgress
        aria-labelledby="release-run-title"
        :active="isRunning"
        :value="finishedSteps"
        :max="steps.length"
        :value-text="valueText"
      />
    </div>

    <div class="release-run__actions">
      <GhostButton
        size="sm"
        variant="outline"
        tone="neutral"
        :disabled="isDone"
        @click="isPaused = !isPaused"
      >
        {{ isPaused ? 'Resume' : 'Pause' }}
      </GhostButton>
      <GhostButton
        size="sm"
        variant="outline"
        tone="neutral"
        :disabled="isPaused"
        @click="finishStep"
      >
        {{ isDone ? 'Run again' : 'Finish step' }}
      </GhostButton>
    </div>
  </section>
</template>

<style scoped>
.release-run {
  color: var(--ghost-text-default);
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-stack-md);
  inline-size: min(100%, 28rem);
  line-height: var(--ghost-type-line-snug);
}

.release-run__title {
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.release-run__job {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

.release-run__row,
.release-run__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.release-run__row {
  justify-content: space-between;
}

.release-run__count {
  color: var(--ghost-text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
