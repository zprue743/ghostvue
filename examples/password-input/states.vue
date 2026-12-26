<script setup lang="ts">
import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostPasswordInput,
} from '@ghostvue/themes'

const sizes = [
  { size: 'sm', label: 'Small' },
  { size: 'md', label: 'Medium' },
  { size: 'lg', label: 'Large' },
] as const
</script>

<template>
  <div class="password-states">
    <GhostField v-for="{ size, label } in sizes" :key="size">
      <GhostFieldLabel>{{ label }}</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPasswordInput
          v-bind="field"
          :messages="{ toggle: `Show ${label.toLowerCase()} password` }"
          :size
          autocomplete="off"
          default-value="correct horse"
          block
        />
      </GhostFieldControl>
    </GhostField>
    <GhostField>
      <GhostFieldLabel>Visible</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPasswordInput
          v-bind="field"
          :messages="{ toggle: 'Show visible password' }"
          autocomplete="off"
          default-value="correct horse"
          default-revealed
          block
        />
      </GhostFieldControl>
    </GhostField>
    <GhostField invalid>
      <GhostFieldLabel>Invalid</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPasswordInput
          v-bind="field"
          :messages="{ toggle: 'Show invalid password' }"
          autocomplete="off"
          default-value="horse"
          block
        />
      </GhostFieldControl>
      <GhostFieldError>Use 12 characters or more.</GhostFieldError>
    </GhostField>
    <GhostField>
      <GhostFieldLabel>Read-only</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPasswordInput
          v-bind="field"
          :messages="{ toggle: 'Show read-only password' }"
          autocomplete="off"
          default-value="correct horse"
          readonly
          block
        />
      </GhostFieldControl>
    </GhostField>
    <GhostField disabled>
      <GhostFieldLabel>Disabled</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPasswordInput
          v-bind="field"
          :messages="{ toggle: 'Show disabled password' }"
          autocomplete="off"
          default-value="correct horse"
          block
        />
      </GhostFieldControl>
    </GhostField>
  </div>
</template>

<style scoped>
.password-states {
  align-items: start;
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
  max-inline-size: 48rem;
  min-inline-size: 0;
}
</style>
