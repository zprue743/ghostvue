<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostCheckboxCard,
  GhostCheckboxGroup,
  GhostRadioCard,
  GhostRadioGroup,
  type GhostRadioCardExposed,
} from '@ghostvue/themes'

interface Option {
  id: string
  name: string
  detail: string
  price: number
  unavailable?: boolean
}

const plans: readonly Option[] = [
  { id: 'solo', name: 'Solo', detail: '1 seat · $12 a month', price: 12 },
  {
    id: 'team',
    name: 'Team',
    detail: 'Up to 10 seats · $40 a month',
    price: 40,
  },
  {
    id: 'studio',
    name: 'Studio',
    detail: 'Up to 50 seats · $90 a month',
    price: 90,
  },
]

const addOns: readonly Option[] = [
  {
    id: 'storage',
    name: 'Extra storage',
    detail: '500 GB · $8 a month',
    price: 8,
  },
  {
    id: 'support',
    name: 'Priority support',
    detail: 'Replies in 2 hours · $15 a month',
    price: 15,
  },
  {
    id: 'sso',
    name: 'Single sign-on',
    detail: 'Not available yet',
    price: 0,
    unavailable: true,
  },
]

// No plan is preselected, so the form can be submitted empty and turn invalid.
// The group keeps its own value and reports changes: binding v-model to
// undefined and setting it later would switch it to controlled (GHOST001).
const plan = ref<string>()
const selectedAddOns = ref<string[]>([])
const planMissing = ref(false)
const planCards = useTemplateRef<GhostRadioCardExposed[]>('planCards')

const summary = computed(() => {
  const chosen = plans.find((option) => option.id === plan.value)
  if (!chosen) return 'No plan chosen yet'
  const extras = addOns.filter((option) =>
    selectedAddOns.value.includes(option.id),
  )
  const total = extras.reduce((sum, option) => sum + option.price, chosen.price)
  return `${[chosen, ...extras].map((option) => option.name).join(' + ')}: $${String(total)} a month`
})

function choosePlan(next: string): void {
  plan.value = next
  planMissing.value = false
}

function submit(): void {
  planMissing.value = plan.value === undefined
  // Send people to the first card of the group that needs an answer.
  if (planMissing.value) planCards.value?.[0]?.focus()
}
</script>

<template>
  <form class="plan" @submit.prevent="submit">
    <!-- Pick one: the legend names the group, each card names its option. -->
    <GhostRadioGroup
      name="plan"
      :invalid="planMissing"
      :aria-describedby="planMissing ? 'plan-error' : undefined"
      class="plan__cards"
      @update:model-value="choosePlan"
    >
      <legend class="plan__legend">Plan</legend>
      <GhostRadioCard
        v-for="option in plans"
        :key="option.id"
        ref="planCards"
        :value="option.id"
      >
        {{ option.name }}
        <template #description>{{ option.detail }}</template>
      </GhostRadioCard>
    </GhostRadioGroup>
    <p v-if="planMissing" id="plan-error" class="plan__error">
      Choose a plan to continue.
    </p>

    <!-- Pick any: the same card shape, with one tab stop per card. -->
    <GhostCheckboxGroup
      v-model="selectedAddOns"
      name="add-ons"
      class="plan__cards"
    >
      <legend class="plan__legend">Add-ons (optional)</legend>
      <GhostCheckboxCard
        v-for="option in addOns"
        :key="option.id"
        :value="option.id"
        :disabled="Boolean(option.unavailable)"
      >
        {{ option.name }}
        <template #description>{{ option.detail }}</template>
      </GhostCheckboxCard>
    </GhostCheckboxGroup>

    <div class="plan__footer">
      <p class="plan__summary" role="status">{{ summary }}</p>
      <GhostButton type="submit">Continue</GhostButton>
    </div>
  </form>
</template>

<style scoped>
.plan {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 44rem;
}

/* The themed groups put `class` on their inner fieldset, so reach it with :deep(). */
.plan :deep(.plan__cards) {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
}

.plan__legend {
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  margin-block-end: var(--ghost-space-stack-sm);
  padding: 0;
}

.plan__error {
  color: var(--ghost-text-danger);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.plan__footer {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.plan__summary {
  color: var(--ghost-text-muted);
  flex: 1 1 14rem;
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
