<script setup lang="ts">
import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
  GhostInputGroup,
  GhostInputGroupText,
} from '@ghostvue/themes'

const sizes = [
  { size: 'sm', label: 'Small' },
  { size: 'md', label: 'Medium' },
  { size: 'lg', label: 'Large' },
] as const
</script>

<template>
  <div class="group-states">
    <GhostField v-for="{ size, label } in sizes" :key="size">
      <GhostFieldLabel>{{ label }}</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInputGroup v-slot="control" v-bind="field" :size block>
          <GhostInputGroupText>$</GhostInputGroupText>
          <GhostInput v-bind="control" default-value="48.00" />
          <GhostInputGroupText>per seat</GhostInputGroupText>
        </GhostInputGroup>
      </GhostFieldControl>
    </GhostField>
    <GhostField invalid>
      <GhostFieldLabel>Invalid</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInputGroup v-slot="control" v-bind="field" block>
          <GhostInputGroupText>$</GhostInputGroupText>
          <GhostInput v-bind="control" default-value="forty" />
          <GhostInputGroupText>per seat</GhostInputGroupText>
        </GhostInputGroup>
      </GhostFieldControl>
      <GhostFieldError>Enter a price, such as 48.00.</GhostFieldError>
    </GhostField>
    <GhostField>
      <GhostFieldLabel>Read-only</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInputGroup v-slot="control" v-bind="field" block>
          <GhostInputGroupText>$</GhostInputGroupText>
          <GhostInput v-bind="control" default-value="48.00" readonly />
          <GhostInputGroupText>per seat</GhostInputGroupText>
        </GhostInputGroup>
      </GhostFieldControl>
    </GhostField>
    <GhostField disabled>
      <GhostFieldLabel>Disabled</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInputGroup v-slot="control" v-bind="field" block>
          <GhostInputGroupText>$</GhostInputGroupText>
          <GhostInput v-bind="control" default-value="48.00" />
          <GhostInputGroupText>per seat</GhostInputGroupText>
        </GhostInputGroup>
      </GhostFieldControl>
    </GhostField>
  </div>
</template>

<style scoped>
.group-states {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
  max-inline-size: 48rem;
  min-inline-size: 0;
}
</style>
