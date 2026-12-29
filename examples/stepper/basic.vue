<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton,
  GhostCheckbox,
  GhostCheckboxGroup,
  GhostStepper,
} from '@ghostvue/themes'

const setup = [
  { value: 'account', label: 'Account' },
  { value: 'workspace', label: 'Workspace' },
  { value: 'invite', label: 'Invite team' },
] as const
type StepValue = (typeof setup)[number]['value']

const current = ref<StepValue>('account')
const completed = ref(new Set<StepValue>())
const notNeeded = ref<StepValue[]>([])
const finished = ref(false)

// Every step states `disabled`, also the ones that never use it, so that
// `neighbour` can read it from any of them.
const steps = computed(() =>
  setup.map((step) => ({
    ...step,
    disabled: notNeeded.value.includes(step.value),
    completed: completed.value.has(step.value),
  })),
)

const indexOf = (value: StepValue) =>
  setup.findIndex((step) => step.value === value)

/** The nearest step in a direction that is not disabled, or `undefined`. */
function neighbour(direction: 1 | -1): StepValue | undefined {
  const list = steps.value
  let index = list.findIndex((step) => step.value === current.value)
  if (index < 0) return undefined
  do index += direction
  while (list[index]?.disabled)
  return list[index]?.value
}
const nextStep = computed(() => neighbour(1))
const previousStep = computed(() => neighbour(-1))

function complete(): void {
  completed.value = new Set(completed.value).add(current.value)
}

/** The stepper, Next and Back all move through this one function. */
function goTo(target: StepValue): void {
  if (indexOf(target) > indexOf(current.value)) complete()
  finished.value = false
  current.value = target
}

function next(): void {
  if (nextStep.value) {
    goTo(nextStep.value)
    return
  }
  complete()
  finished.value = true
}

function back(): void {
  if (previousStep.value) goTo(previousStep.value)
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
    <p class="setup__panel" role="status">
      {{ finished ? 'Setup finished.' : steps[indexOf(current)]?.label }}
    </p>
    <GhostCheckboxGroup v-model="notNeeded">
      <legend>Steps you can skip</legend>
      <label class="setup__option">
        <GhostCheckbox value="account" />
        Single sign-on made my account
      </label>
      <label class="setup__option">
        <GhostCheckbox value="workspace" />
        My team has a workspace
      </label>
      <label class="setup__option">
        <GhostCheckbox value="invite" />
        I work alone
      </label>
    </GhostCheckboxGroup>
    <div class="setup__actions">
      <!-- aria-disabled, not disabled: a disabled button would lose keyboard focus. -->
      <GhostButton
        variant="ghost"
        tone="neutral"
        :aria-disabled="previousStep ? undefined : 'true'"
        :data-state="previousStep ? undefined : 'disabled'"
        @click="back"
      >
        Back
      </GhostButton>
      <GhostButton @click="next">
        {{ nextStep ? 'Next' : 'Finish' }}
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

.setup__option {
  align-items: center;
  color: var(--ghost-text-default);
  cursor: pointer;
  display: flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
}

.setup__actions {
  display: flex;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}
</style>
