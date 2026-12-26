<script setup lang="ts">
import {
  GhostCard,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostFieldset,
  GhostInput,
} from '@ghostvue/themes'
</script>

<template>
  <div class="groups">
    <GhostCard>
      <GhostFieldset invalid>
        <template #legend><h2>Emergency contact</h2></template>
        <template #description>We call this person only if we must.</template>
        <template #error>Enter a phone number or an email address.</template>
        <GhostField>
          <GhostFieldLabel>Phone</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              name="phone"
              type="tel"
              autocomplete="off"
              block
            />
          </GhostFieldControl>
        </GhostField>
        <GhostField>
          <GhostFieldLabel>Email</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              name="email"
              type="email"
              autocomplete="off"
              block
            />
          </GhostFieldControl>
        </GhostField>
      </GhostFieldset>
    </GhostCard>
    <GhostCard>
      <GhostFieldset>
        <template #legend>Office hours</template>
        <GhostField>
          <GhostFieldLabel>Opens at</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              name="opens"
              autocomplete="off"
              default-value="9:00 AM"
              block
            />
          </GhostFieldControl>
        </GhostField>
        <GhostField>
          <GhostFieldLabel>Closes at</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              name="closes"
              autocomplete="off"
              default-value="5:00 PM"
              block
            />
          </GhostFieldControl>
        </GhostField>
      </GhostFieldset>
    </GhostCard>
  </div>
</template>

<style scoped>
.groups {
  align-items: start;
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr));
  max-inline-size: 44rem;
  min-inline-size: 0;
}
</style>
