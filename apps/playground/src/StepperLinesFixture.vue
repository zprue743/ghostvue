<script setup lang="ts">
import { GhostStepper } from '@ghostvue/themes'

/*
 * Steppers for docs/components/stepper-spec.md#connected-steps-amendment: every
 * size and density, vertical with and without descriptions, and horizontal in a
 * narrow container. The last section has every state of a step.
 */
const densities = ['compact', 'comfortable', 'spacious'] as const
const sizes = ['sm', 'md', 'lg'] as const

const long =
  'Name, address and tax number appear on every invoice. You can change them later, and invoices that were sent keep the old ones.'

const steps = [
  { value: 'account', label: 'Account', completed: true },
  { value: 'company', label: 'Company', completed: true },
  { value: 'plan', label: 'Plan' },
  { value: 'done', label: 'Done' },
]
const described = steps.map((step, index) => ({
  ...step,
  label:
    index === 0 ? 'Account of the person who looks after billing' : step.label,
  description: index === 1 ? long : 'One line of text.',
}))
const wrapped = steps.map((step) => ({
  ...step,
  label:
    step.value === 'plan'
      ? 'Choose the plan that fits your company best'
      : step.label,
}))
const states = [
  { value: 'finished', label: 'Finished', completed: true },
  {
    value: 'locked',
    label: 'Finished, disabled',
    completed: true,
    disabled: true,
  },
  { value: 'current', label: 'Current' },
  { value: 'error', label: 'Error', invalid: true },
  { value: 'open', label: 'Open' },
  { value: 'disabled', label: 'Disabled', disabled: true },
]
const dir = new URLSearchParams(location.search).get('dir') ?? 'ltr'
</script>

<template>
  <div class="ghost-theme page" :dir="dir">
    <h1>Stepper lines</h1>
    <div class="states" data-testid="states">
      <GhostStepper
        :steps="states"
        default-value="current"
        navigation="free"
        orientation="vertical"
        aria-label="States"
      />
    </div>
    <div class="narrow">
      <GhostStepper
        :steps="wrapped"
        default-value="plan"
        navigation="free"
        aria-label="wrapped narrow"
      />
    </div>
    <section
      v-for="density in densities"
      :key="density"
      :data-ghost-density="density"
    >
      <h2>{{ density }}</h2>
      <div v-for="size in sizes" :key="size" class="row">
        <GhostStepper
          v-for="(items, name) in { plain: steps, described }"
          :key="name"
          :steps="items"
          :size="size"
          default-value="plan"
          navigation="free"
          orientation="vertical"
          class="vertical"
          :aria-label="`${density} ${size} ${name}`"
        />
        <div class="narrow">
          <GhostStepper
            :steps="steps"
            :size="size"
            default-value="plan"
            navigation="free"
            :aria-label="`${density} ${size} narrow`"
          />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.page {
  padding: 1rem;
}

.states {
  inline-size: fit-content;
  padding: 1rem;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 2rem;
  margin-block-end: 2rem;
}

.vertical {
  inline-size: 15rem;
}

.narrow {
  inline-size: 21rem;
}
</style>
