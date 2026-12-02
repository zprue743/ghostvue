<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostStepper as GhostStepperThemed } from '@ghostvue/themes'
import { GhostStepper } from '@ghostvue/vue'

/*
 * GhostStepper fixtures for the browser tests (docs/components/stepper-spec.md,
 * "Test plan"). The booking walkthrough runs on examples/stepper/booking-wizard;
 * this section adds focus repair and RTL. Progress changes are buttons for
 * manual checks and also `window.__ghostStepper` functions, so e2e can apply
 * one while focus stays on a trigger.
 */

const packing = ['Passport', 'Chargers', 'Snacks', 'Earbuds'] as const
type Item = (typeof packing)[number]

const packed = ref(new Set<Item>(['Passport', 'Chargers']))
const current = ref<Item>('Passport')

const packingSteps = computed(() =>
  packing.map((item) => ({
    value: item,
    label: item,
    completed: packed.value.has(item),
  })),
)

const progress = {
  unpackAll: () => {
    packed.value = new Set()
  },
  packAll: () => {
    packed.value = new Set(packing)
  },
}

declare global {
  interface Window {
    __ghostStepper?: typeof progress
  }
}

if (typeof window !== 'undefined') {
  window.__ghostStepper = progress
}

const rtlSteps = [
  { value: 'cart', label: 'السلة', completed: true },
  { value: 'shipping', label: 'الشحن' },
  { value: 'payment', label: 'الدفع' },
]
const rtlCurrent = ref('shipping')
</script>

<template>
  <section aria-labelledby="stepper-heading">
    <h2 id="stepper-heading">GhostStepper</h2>
    <p>
      A packing list as steps: the two packed items are complete, so the first
      unpacked item is the next one you can reach. Unpacking everything locks
      the later steps and moves focus back to the current step.
    </p>
    <GhostStepper
      v-model="current"
      :steps="packingSteps"
      aria-label="Packing steps"
      class="playground-stepper"
      data-testid="stepper-headless"
    />
    <p data-testid="stepper-status">Checking: {{ current }}</p>
    <p>
      <button type="button" @click="progress.unpackAll">Unpack all</button>
      <button type="button" @click="progress.packAll">Pack all</button>
    </p>

    <div class="ghost-theme" dir="rtl" lang="ar">
      <GhostStepperThemed
        v-model="rtlCurrent"
        :steps="rtlSteps"
        aria-label="خطوات الدفع"
        data-testid="stepper-rtl"
      />
    </div>
  </section>
</template>

<style scoped>
.playground-stepper :deep([data-part='list']) {
  flex-wrap: wrap;
  gap: 0.5rem;
}

.playground-stepper :deep([data-part='trigger']) {
  align-items: center;
  display: flex;
  gap: 0.25rem;
  min-block-size: 2.5rem;
  position: relative;
}

.playground-stepper :deep([data-part='trigger'][aria-current='step']) {
  font-weight: 700;
}
</style>
