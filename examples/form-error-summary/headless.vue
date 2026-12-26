<script setup lang="ts">
import { reactive } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostForm,
  GhostFormErrorSummary,
  GhostInput,
  type StandardSchemaV1,
} from '@ghostvue/vue'

interface Trip {
  from: string
  to: string
}

const schema: StandardSchemaV1<Trip> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(raw) {
      const value = raw as Trip
      const issues: StandardSchemaV1.Issue[] = []
      if (!value.from) {
        issues.push({ message: 'Enter where you start.', path: ['from'] })
      }
      if (!value.to) {
        issues.push({ message: 'Enter where you go.', path: ['to'] })
      }
      return issues.length > 0 ? { issues } : { value }
    },
  },
}

const values = reactive<Trip>({ from: '', to: '' })
// Errors from the server that rendered the page are listed from the start.
const initialIssues: StandardSchemaV1.Issue[] = [
  { message: 'Enter where you start.', path: ['from'] },
  { message: 'Enter where you go.', path: ['to'] },
]
const title = (count: number) =>
  count === 1 ? 'Fix 1 problem' : `Fix ${String(count)} problems`
</script>

<template>
  <GhostForm class="trip" :values :schema :initial-issues>
    <GhostFormErrorSummary class="trip__problems" :messages="{ title }" />
    <GhostField name="from" class="trip__field">
      <GhostFieldLabel>From</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput
          v-bind="field"
          v-model="values.from"
          name="from"
          class="trip__input"
        />
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>
    <GhostField name="to" class="trip__field">
      <GhostFieldLabel>To</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput
          v-bind="field"
          v-model="values.to"
          name="to"
          class="trip__input"
        />
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>
    <button type="submit" class="trip__button">Find trips</button>
  </GhostForm>
</template>

<style scoped>
.trip {
  display: grid;
  gap: 1rem;
  max-inline-size: 24rem;
}

.trip__problems {
  /* currentColor keeps the frame readable in light and dark hosts. */
  border: 2px solid currentColor;
  border-radius: 0.5rem;
  padding: 0.75rem 1rem;
}

.trip__problems :deep([data-part='title']) {
  font-size: 1rem;
  font-weight: 600;
  margin: 0 0 0.5rem;
}

.trip__problems :deep([data-part='list']) {
  display: grid;
  gap: 0.25rem;
  margin: 0;
  padding-inline-start: 1.25rem;
}

.trip__problems :deep([data-part='link']) {
  color: inherit;
}

.trip__field {
  display: grid;
  gap: 0.25rem;
}

.trip__input,
.trip__button {
  background: transparent;
  border: 1px solid color-mix(in srgb, currentColor 60%, transparent);
  border-radius: 0.375rem;
  color: inherit;
  font: inherit;
  padding: 0.375rem 0.5rem;
}

.trip__button {
  justify-self: start;
}
</style>
