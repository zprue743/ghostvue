<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/themes'

import BillingAddress from '../../../examples/field/billing-address.vue'

/*
 * Fixtures for the native fieldset recipe (docs/components/fieldset-spec.md):
 * the billing example with a caller-provided fieldset ID and an external
 * description, and a disabled section (with caller-provided control IDs) whose
 * first legend holds an enabled checkbox.
 * Native rules keep that checkbox focusable and successful.
 */
const legendEntries = ref<string[] | null>(null)

function submitLegendFixture(event: SubmitEvent): void {
  const form = event.currentTarget
  if (!(form instanceof HTMLFormElement)) return
  legendEntries.value = [...new FormData(form)].map(
    ([name, value]) =>
      `${name}=${typeof value === 'string' ? value : value.name}`,
  )
}
</script>

<template>
  <section
    role="region"
    aria-labelledby="fieldset-reference-heading"
    data-testid="fieldset-reference"
  >
    <h2 id="fieldset-reference-heading">GhostField fieldset recipe</h2>

    <div class="ghost-theme fieldset-reference">
      <div data-testid="fieldset-caller-ids">
        <p id="fieldset-reference-note">Invoices go to the finance team.</p>
        <BillingAddress
          id="billing-reference"
          describedby="fieldset-reference-note billing-reference-hint"
        />
      </div>

      <form
        class="fieldset-reference__legend-form"
        data-testid="fieldset-legend-fixture"
        @submit.prevent="submitLegendFixture"
      >
        <fieldset disabled class="fieldset-reference__group">
          <legend>
            <label>
              <input type="checkbox" name="include" value="yes" checked />
              Include a billing address
            </label>
          </legend>
          <GhostField id="legend-fixture-street">
            <GhostFieldLabel>Street address</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInput
                v-bind="field"
                name="street"
                default-value="14 Oak St"
              />
            </GhostFieldControl>
          </GhostField>
          <GhostField id="legend-fixture-city">
            <GhostFieldLabel>City</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInput v-bind="field" name="city" default-value="Madison" />
            </GhostFieldControl>
          </GhostField>
        </fieldset>
        <button type="submit">Save address</button>
        <p role="status" data-testid="fieldset-legend-entries">
          {{
            legendEntries === null
              ? 'Not submitted yet.'
              : `Entries: ${legendEntries.join(', ') || 'none'}`
          }}
        </p>
      </form>
    </div>
  </section>
</template>

<style scoped>
/* A minmax(0, 1fr) track keeps the fixtures inside a 320px viewport. */
.fieldset-reference {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: minmax(0, 1fr);
}

.fieldset-reference__legend-form,
.fieldset-reference__group {
  display: grid;
  gap: 0.75rem;
  max-inline-size: 32rem;
}
</style>
