<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostButton, GhostStepper } from '@ghostvue/themes'

const setup = [
  { value: 'account', label: 'Account' },
  { value: 'workspace', label: 'Workspace' },
  { value: 'invite', label: 'Invite team' },
] as const
type StepValue = (typeof setup)[number]['value']

const current = ref<StepValue>('account')
const completed = ref(new Set<StepValue>())

const steps = computed(() =>
  setup.map((step) => ({
    ...step,
    completed: completed.value.has(step.value),
  })),
)

const index = computed(() =>
  setup.findIndex((step) => step.value === current.value),
)

/** The stepper, Next and Back all move through this one function. */
function goTo(target: StepValue): void {
  const targetIndex = setup.findIndex((step) => step.value === target)
  if (targetIndex > index.value) {
    completed.value = new Set(completed.value).add(current.value)
  }
  current.value = target
}

function next(): void {
  const step = setup[index.value + 1]
  if (step) goTo(step.value)
}

function back(): void {
  const step = setup[index.value - 1]
  if (step) goTo(step.value)
}
</script>

<template>
  <div class="setup">
    <GhostStepper
      :steps="steps"
      :model-value="current"
      aria-label="Setup steps"
      @update:model-value="goTo"
    />
    <p class="setup__panel">
      {{ setup[index]?.label }}: step {{ index + 1 }} of {{ setup.length }}
    </p>
    <div class="setup__actions">
      <GhostButton
        variant="ghost"
        tone="neutral"
        :disabled="index === 0"
        @click="back"
      >
        Back
      </GhostButton>
      <GhostButton :disabled="index === setup.length - 1" @click="next">
        Next
      </GhostButton>
    </div>
  </div>
</template>

<style scoped>
.setup {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 32rem;
}

.setup__panel {
  color: var(--ghost-text-default);
  margin: 0;
}

.setup__actions {
  display: flex;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}
</style>
