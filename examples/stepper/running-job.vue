<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostButton, GhostSpinner, GhostStepper } from '@ghostvue/themes'

const job = [
  { value: 'install', label: 'Install packages' },
  { value: 'build', label: 'Build app' },
  { value: 'test', label: 'Run tests' },
  { value: 'publish', label: 'Publish' },
]

// How many steps the job has reported as finished.
const finished = ref(2)
const done = computed(() => finished.value === job.length)

const steps = computed(() =>
  job.map((step, index) => ({
    ...step,
    completed: index < finished.value,
    // The spinner is hidden from assistive technology, so say it in text too.
    ...(index === finished.value && { description: 'Running now' }),
  })),
)

// The last step stays current once the job is done.
const current = computed(
  () => job[Math.min(finished.value, job.length - 1)]?.value,
)

const status = computed(() =>
  done.value
    ? `All ${String(job.length)} steps finished`
    : `Step ${String(finished.value + 1)} of ${String(job.length)} is running`,
)

// Stand-in for the job reporting back, so each phase can be inspected.
function nextStep(): void {
  finished.value = done.value ? 0 : finished.value + 1
}
</script>

<template>
  <section class="job" aria-labelledby="job-title">
    <div class="job__header">
      <div>
        <p id="job-title" class="job__title">Publish storefront</p>
        <!-- One mounted status region: its text changes in place. -->
        <p class="job__status" role="status">{{ status }}</p>
      </div>
      <GhostButton size="sm" variant="outline" tone="neutral" @click="nextStep">
        {{ done ? 'Run again' : 'Finish step' }}
      </GhostButton>
    </div>
    <GhostStepper
      :steps="steps"
      :model-value="current"
      navigation="none"
      orientation="vertical"
      aria-label="Publish steps"
    >
      <!-- The indicator is aria-hidden, so nothing in it is announced. -->
      <template #indicator="{ completed, current: running, position }">
        <template v-if="completed">✓</template>
        <GhostSpinner v-else-if="running" class="job__spinner" />
        <template v-else>{{ position }}</template>
      </template>
    </GhostStepper>
  </section>
</template>

<style scoped>
.job {
  display: grid;
  gap: var(--ghost-space-gap-md);
  max-inline-size: 28rem;
}

.job__header {
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.job__title,
.job__status {
  margin: 0;
}

.job__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
}

.job__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}

/* The current indicator is filled, so the ring takes its text color. */
.job :deep(.job__spinner) {
  color: inherit;
}
</style>
