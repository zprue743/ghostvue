<script setup lang="ts">
import { useId } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/vue'

// Each copy of the recipe references its own hint, including during hydration.
const hintId = useId()
</script>

<template>
  <form class="address" @submit.prevent>
    <fieldset class="address__group" :aria-describedby="hintId">
      <legend class="address__legend">Shipping address</legend>
      <p :id="hintId" class="address__hint">Deliveries go to this address.</p>

      <GhostField class="address__field">
        <GhostFieldLabel>Street address</GhostFieldLabel>
        <GhostFieldDescription class="address__hint">
          Include your apartment number.
        </GhostFieldDescription>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            name="shipping-street"
            autocomplete="shipping address-line1"
            default-value="200 Lake Ave"
            class="address__input"
          />
        </GhostFieldControl>
      </GhostField>

      <GhostField class="address__field">
        <GhostFieldLabel>City</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            name="shipping-city"
            autocomplete="shipping address-level2"
            default-value="Duluth"
            class="address__input"
          />
        </GhostFieldControl>
      </GhostField>
    </fieldset>
  </form>
</template>

<style scoped>
.address {
  max-inline-size: 24rem;
}

.address__group {
  /* currentColor keeps the frame readable in light and dark hosts. */
  border: 1px solid color-mix(in srgb, currentColor 35%, transparent);
  border-radius: 0.5rem;
  display: grid;
  gap: 0.75rem;
  grid-template-columns: minmax(0, 1fr);
  margin: 0;
  min-inline-size: 0;
  padding: 0.75rem 1rem 1rem;
}

.address__legend {
  font-weight: 600;
  /* Safari stretches the legend of a grid fieldset over the whole top border. */
  inline-size: fit-content;
  padding-inline: 0.25rem;
}

.address__field {
  display: grid;
  gap: 0.25rem;
  grid-template-columns: minmax(0, 1fr);
}

.address__hint {
  font-size: 0.875rem;
  margin: 0;
}

.address__input {
  background: transparent;
  border: 1px solid color-mix(in srgb, currentColor 60%, transparent);
  color: inherit;
  border-radius: 0.375rem;
  font: inherit;
  padding: 0.375rem 0.5rem;
}
</style>
