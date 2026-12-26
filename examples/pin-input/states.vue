<script setup lang="ts">
import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostPinInput,
} from '@ghostvue/themes'

const sizes = [
  { size: 'sm', label: 'Small' },
  { size: 'md', label: 'Medium' },
  { size: 'lg', label: 'Large' },
] as const
</script>

<template>
  <div class="pin-states">
    <GhostField v-for="{ size, label } in sizes" :key="size">
      <GhostFieldLabel>{{ label }}</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPinInput
          v-bind="field"
          :size
          autocomplete="off"
          default-value="123"
        />
      </GhostFieldControl>
    </GhostField>
    <GhostField>
      <GhostFieldLabel>Letters and digits</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPinInput
          v-bind="field"
          autocomplete="off"
          characters="alphanumeric"
          default-value="gH42"
          :length="8"
        />
      </GhostFieldControl>
    </GhostField>
    <GhostField invalid>
      <GhostFieldLabel>Invalid</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPinInput
          v-bind="field"
          autocomplete="off"
          default-value="12345"
        />
      </GhostFieldControl>
      <GhostFieldError>Enter all 6 digits.</GhostFieldError>
    </GhostField>
    <GhostField>
      <GhostFieldLabel>Read-only</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPinInput
          v-bind="field"
          autocomplete="off"
          default-value="123456"
          readonly
        />
      </GhostFieldControl>
    </GhostField>
    <GhostField disabled>
      <GhostFieldLabel>Disabled</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPinInput v-bind="field" autocomplete="off" default-value="123" />
      </GhostFieldControl>
    </GhostField>
  </div>
</template>

<style scoped>
.pin-states {
  align-items: start;
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr));
  max-inline-size: 48rem;
  min-inline-size: 0;
}
</style>
