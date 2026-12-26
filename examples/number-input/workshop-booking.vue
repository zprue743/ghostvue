<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostNumberInput,
} from '@ghostvue/themes'

const MAX_SEATS = 6
const MAX_MINUTES = 180
const RATE_PER_SEAT_HOUR = 30

const seats = ref<number | null>(2)
const minutes = ref<number | null>(90)
const reserved = ref('')

const price = computed(() =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(
    ((seats.value ?? 0) * (minutes.value ?? 0) * RATE_PER_SEAT_HOUR) / 60,
  ),
)

// One polite message for whichever limit the reader reaches. The stepper
// button for that direction is disabled at the bound, so say why in words.
const limitMessage = computed(() => {
  if (reserved.value) return reserved.value
  const limits: string[] = []
  if (seats.value === MAX_SEATS) {
    limits.push(`a booking holds up to ${String(MAX_SEATS)} seats`)
  }
  if (minutes.value === MAX_MINUTES) limits.push('sessions run up to 3 hours')
  return limits.length ? `Limit reached: ${limits.join(' and ')}.` : ''
})

function reserve(): void {
  if (seats.value === null || minutes.value === null) return
  reserved.value = `Reserved ${String(seats.value)} seats for ${String(minutes.value)} minutes.`
}
</script>

<template>
  <form
    class="booking"
    novalidate
    @submit.prevent="reserve"
    @input="reserved = ''"
  >
    <GhostCard as="section" aria-labelledby="booking-title">
      <template #header>
        <div class="booking__header">
          <h2 id="booking-title" class="booking__title">
            Book a design workshop
          </h2>
          <p class="booking__lead">
            $30 per seat per hour. Seats and length stop at their limits.
          </p>
        </div>
      </template>

      <div class="booking__fields">
        <GhostField required>
          <GhostFieldLabel>Seats</GhostFieldLabel>
          <GhostFieldDescription
            >1 to 6 seats per booking.</GhostFieldDescription
          >
          <GhostFieldControl v-slot="field">
            <GhostNumberInput
              v-bind="field"
              v-model="seats"
              :min="1"
              :max="MAX_SEATS"
              name="seats"
              decrement-label="Remove a seat"
              increment-label="Add a seat"
              block
              @update:model-value="reserved = ''"
            />
          </GhostFieldControl>
        </GhostField>

        <GhostField required>
          <GhostFieldLabel>Session length</GhostFieldLabel>
          <GhostFieldDescription>
            30 minutes to 3 hours, in 30-minute steps.
          </GhostFieldDescription>
          <GhostFieldControl v-slot="field">
            <!-- The unit format shows "90 minutes" in the field and in aria-valuetext. -->
            <GhostNumberInput
              v-bind="field"
              v-model="minutes"
              :min="30"
              :max="MAX_MINUTES"
              :step="30"
              locale="en-US"
              :format-options="{
                style: 'unit',
                unit: 'minute',
                unitDisplay: 'long',
              }"
              name="minutes"
              decrement-label="Shorten session"
              increment-label="Lengthen session"
              block
              @update:model-value="reserved = ''"
            />
          </GhostFieldControl>
        </GhostField>
      </div>

      <template #footer>
        <div class="booking__footer">
          <p class="booking__total">
            Total <strong class="booking__price">{{ price }}</strong>
          </p>
          <p class="booking__status" role="status">{{ limitMessage }}</p>
          <GhostButton type="submit" class="booking__action">
            Reserve seats
          </GhostButton>
        </div>
      </template>
    </GhostCard>
  </form>
</template>

<style scoped>
.booking {
  container: booking / inline-size;
  max-inline-size: 32rem;
}

.booking__header {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  padding-block-end: var(--ghost-space-stack-sm);
}

.booking__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.booking__lead,
.booking__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
  overflow-wrap: anywhere;
}

.booking__fields {
  display: grid;
  gap: var(--ghost-space-stack-lg);
  /*
   * The spinbutton's intrinsic width sets its min-content size, so an auto
   * track would push the steppers past a phone-width card. Let it shrink.
   */
  grid-template-columns: minmax(0, 1fr);
}

.booking :deep([data-part='description']) {
  overflow-wrap: anywhere;
}

.booking__footer {
  display: grid;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.booking__total {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.booking__price {
  font-variant-numeric: tabular-nums;
  font-weight: var(--ghost-type-weight-semibold);
}

.booking :deep(.booking__action) {
  inline-size: 100%;
}

@container booking (min-width: 30rem) {
  .booking__footer {
    align-items: center;
    grid-template-columns: auto minmax(0, 1fr) auto;
  }

  .booking :deep(.booking__action) {
    inline-size: auto;
  }
}
</style>
