<script setup lang="ts">
import { computed, reactive } from 'vue'

import { GhostCheckbox } from '@ghostvue/vue'

const steps = reactive([
  { id: 'brief', label: 'Write the brief', done: true, locked: false },
  { id: 'draft', label: 'Review the draft', done: false, locked: false },
  { id: 'budget', label: 'Approve the budget', done: true, locked: true },
])

const openSteps = computed(() => steps.filter((step) => !step.locked))
const allDone = computed(() => openSteps.value.every((step) => step.done))
const someDone = computed(
  () => openSteps.value.some((step) => step.done) && !allDone.value,
)

function setAll(done: boolean): void {
  for (const step of openSteps.value) step.done = done
}
</script>

<template>
  <div class="steps">
    <label>
      <GhostCheckbox
        class="round-check"
        :model-value="allDone"
        :indeterminate="someDone"
        @update:model-value="setAll"
      />
      All open steps
    </label>
    <label v-for="step in steps" :key="step.id">
      <GhostCheckbox
        v-model="step.done"
        class="round-check"
        :disabled="step.locked"
      />
      {{ step.label }}
    </label>
  </div>
</template>

<style scoped>
.steps {
  display: grid;
  gap: 0.5rem;
  justify-items: start;
}

label {
  align-items: center;
  display: flex;
  gap: 0.5rem;
}

/*
 * The checkbox stays one native input. It draws the circle, and its ::before
 * draws the mark. System colors work in light, dark and forced colors, so the
 * browser needs no adjusting.
 */
.round-check {
  appearance: none;
  background: Canvas;
  block-size: 1.5rem;
  border: 2px solid ButtonText;
  border-radius: 50%;
  box-sizing: border-box;
  color: HighlightText;
  display: inline-grid;
  flex: none;
  forced-color-adjust: none;
  grid-template: none;
  inline-size: 1.5rem;
  margin: 0;
  place-content: center;
}

/*
 * Inside `.ghost-theme` the theme draws its own box and mark in ::before. A
 * class wins over it, so everything the theme sets there is set back here.
 */
.round-check::before {
  background: none;
  block-size: 0.875rem;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  color: inherit;
  content: '';
  inline-size: 0.875rem;
  outline: none;
  scale: none;
  transition: none;
}

.round-check[data-state] {
  background: Highlight;
  border-color: Highlight;
}

.round-check[data-state]::before {
  background: currentcolor;
}

.round-check[data-state='checked']::before {
  clip-path: polygon(14% 44%, 0 58%, 42% 96%, 100% 18%, 84% 6%, 41% 67%);
}

.round-check[data-state='indeterminate']::before {
  clip-path: inset(40% 8%);
}

.round-check:focus-visible {
  outline: 2px solid Highlight;
  outline-offset: 2px;
}

.round-check:disabled {
  border-color: GrayText;
}

.round-check[data-state]:disabled {
  background: Canvas;
  color: GrayText;
}
</style>
