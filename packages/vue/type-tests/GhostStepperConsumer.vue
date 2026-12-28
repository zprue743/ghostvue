<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostStepper,
  useGhostStepper,
  type GhostStepperExposed,
  type GhostStepperStep,
  type GhostStepperValue,
} from '../src'

import { markUsed } from './mark-used'

/*
 * Type contract for GhostStepper (docs/components/stepper-spec.md, "Test
 * plan"): TStep inference keeps extra fields in slot props, `v-model` carries
 * `TStep['value']`, and the string unions reject unknown values.
 */

const wizard = [
  { value: 'dates', label: 'Dates', fields: ['checkIn', 'checkOut'] },
  { value: 'guests', label: 'Guests', fields: ['adults'] },
] as const

type StepValue = (typeof wizard)[number]['value']

const current = ref<StepValue>('dates')
const plainCurrent = ref('a')
const plainSteps: GhostStepperStep[] = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B', completed: true },
]
const stepper = useTemplateRef<GhostStepperExposed>('stepper')

function goTo(target: StepValue): void {
  current.value = target
}

function goToPlain(target: string): void {
  plainCurrent.value = target
}

function fieldCount(fields: readonly string[]): number {
  return fields.length
}

function focusStepper(): void {
  stepper.value?.focus({ preventScroll: true })
  stepper.value?.blur()
  const element: HTMLElement | null = stepper.value?.element ?? null
  markUsed(element)
}

const composable = useGhostStepper({
  steps: wizard,
  modelValue: current,
  onUpdateModelValue: (value) => {
    const narrowed: StepValue = value
    markUsed(narrowed)
  },
})
composable.select('guests')
// @ts-expect-error select only takes a step value of the wizard.
composable.select('room')
const currentValue: StepValue | undefined = composable.currentValue.value
const literal: GhostStepperValue<(typeof wizard)[number]> = 'dates'
const plain: GhostStepperValue<GhostStepperStep> = 'anything'

markUsed(focusStepper, currentValue, literal, plain)
</script>

<template>
  <GhostStepper
    ref="stepper"
    v-model="current"
    :steps="wizard"
    navigation="linear"
    orientation="vertical"
    aria-label="Booking steps"
    :get-position-label="(position, count) => `${position}/${count}`"
    @update:model-value="goTo"
  >
    <template #label="{ step, position, count, state, navigable }">
      {{ step.label }} {{ fieldCount(step.fields) }} {{ position }}/{{ count }}
      {{ state }} {{ navigable }}
    </template>
    <template #indicator="{ step }">{{ step.fields[0] }}</template>
  </GhostStepper>

  <GhostStepper
    :steps="plainSteps"
    :model-value="plainCurrent"
    @update:model-value="goToPlain"
  />

  <GhostStepper :steps="wizard" :model-value="null" navigation="none" />

  <!-- @vue-expect-error a value that is no step of the wizard fails. -->
  <GhostStepper :steps="wizard" model-value="room" navigation="none" />

  <!-- @vue-expect-error navigation rejects unknown strings. -->
  <GhostStepper :steps="plainSteps" navigation="jump" />

  <!-- @vue-expect-error orientation rejects unknown strings. -->
  <GhostStepper :steps="plainSteps" orientation="diagonal" />

  <!-- @vue-expect-error a step without a label fails. -->
  <GhostStepper :steps="[{ value: 'a' }]" />

  <!-- @vue-expect-error a step without a value fails. -->
  <GhostStepper :steps="[{ label: 'A' }]" />
</template>
