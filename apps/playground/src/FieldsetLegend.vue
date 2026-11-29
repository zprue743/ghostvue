<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/themes'

const result = ref('')
function submit(event: SubmitEvent) {
  if (!(event.currentTarget instanceof HTMLFormElement)) return
  const entries = new URLSearchParams()
  for (const [name, value] of new FormData(event.currentTarget)) {
    if (typeof value === 'string') entries.append(name, value)
  }
  result.value = entries.toString() || 'No address fields submitted.'
}
</script>

<template>
  <h1>Disabled billing address</h1>
  <form @submit.prevent="submit">
    <fieldset disabled>
      <legend>
        <label>
          <input type="checkbox" name="include" value="yes" checked />
          Include a billing address
        </label>
      </legend>
      <GhostField id="legend-fixture-street">
        <GhostFieldLabel>Street address</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput v-bind="field" name="street" default-value="14 Oak St" />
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
    <output aria-label="Submitted entries">{{ result }}</output>
  </form>
</template>
