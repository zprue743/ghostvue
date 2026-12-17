<script setup lang="ts">
/**
 * Test-only fixture for `/field-controls.html`: controls that take
 * `GhostFieldControl` slot props inside a required, invalid, or described
 * field, so browser specs can check native form submission and axe.
 */
import { shallowRef } from 'vue'

import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostSlider,
  GhostSwitch,
} from '@ghostvue/vue'

const submitted = shallowRef('')

function onSubmit(event: Event): void {
  if (event.target instanceof HTMLFormElement) {
    submitted.value = new FormData(event.target)
      .getAll('labels')
      .filter((value) => typeof value === 'string')
      .join(',')
  }
}
</script>

<template>
  <h1>Field controls fixture</h1>
  <form aria-label="Labels" @submit.prevent="onSubmit">
    <GhostField required>
      <GhostFieldLabel>Labels</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostCombobox name="labels" multiple required>
          <GhostComboboxInput v-bind="field" />
          <GhostComboboxContent :portal="false">
            <GhostComboboxOption value="bug" text-value="Bug">
              Bug
            </GhostComboboxOption>
            <GhostComboboxOption value="docs" text-value="Docs">
              Docs
            </GhostComboboxOption>
          </GhostComboboxContent>
        </GhostCombobox>
      </GhostFieldControl>
    </GhostField>
    <button type="submit">Save labels</button>
    <output aria-label="Submitted labels">{{ submitted }}</output>
  </form>
  <section aria-label="Described controls">
    <GhostField invalid required>
      <GhostFieldLabel>Alerts</GhostFieldLabel>
      <GhostFieldDescription>Turn alerts on to continue.</GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostSwitch v-bind="field" />
      </GhostFieldControl>
    </GhostField>
    <GhostField invalid required>
      <GhostFieldDescription>Pick at least 10.</GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostSlider v-bind="field" aria-label="Volume" />
      </GhostFieldControl>
    </GhostField>
  </section>
</template>
