<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import { GhostStepper, type GhostStepperExposed } from '../src/components'

/*
 * Themed GhostStepper keeps the headless step type: extra step fields reach
 * slots, `v-model` carries the literal step values, and `size` rejects
 * unknown strings.
 */
const wizard = [
  { value: 'cart', label: 'Cart', total: 3 },
  { value: 'pay', label: 'Payment', total: 0 },
] as const

const current = ref<(typeof wizard)[number]['value']>('cart')
const stepper = useTemplateRef<GhostStepperExposed>('stepper')

function focusStepper(): void {
  stepper.value?.focus()
}
</script>

<template>
  <GhostStepper
    ref="stepper"
    v-model="current"
    :steps="wizard"
    size="sm"
    @focusin="focusStepper"
  >
    <template #label="{ step }">{{ step.label }} ({{ step.total }})</template>
  </GhostStepper>

  <!-- @vue-expect-error size rejects unknown strings. -->
  <GhostStepper :steps="wizard" size="xl" />
</template>
