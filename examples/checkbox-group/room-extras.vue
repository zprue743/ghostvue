<script setup lang="ts">
import { ref } from 'vue'

import { GhostCheckboxCard, GhostCheckboxGroup } from '@ghostvue/themes'

type Extra = 'breakfast' | 'late-checkout' | 'parking'

const extras = ref<Extra[]>(['breakfast'])
</script>

<template>
  <div class="extras">
    <!--
      Each card is its own tab stop. Space toggles the focused card, and a
      click anywhere on a card toggles it.
    -->
    <GhostCheckboxGroup v-model="extras" name="extras" class="extras__grid">
      <legend class="extras__legend">Extras</legend>
      <GhostCheckboxCard value="breakfast">
        Breakfast
        <template #description>Served 7 to 10 AM · $18 a person</template>
      </GhostCheckboxCard>
      <GhostCheckboxCard value="late-checkout">
        Late checkout
        <template #description>Leave at 2 PM · $30</template>
      </GhostCheckboxCard>
      <GhostCheckboxCard value="parking">
        Parking
        <template #description>Covered garage · $25 a night</template>
      </GhostCheckboxCard>
    </GhostCheckboxGroup>
    <p class="extras__status" role="status">
      Extras: {{ extras.length ? extras.join(', ') : 'none' }}
    </p>
  </div>
</template>

<style scoped>
.extras {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 40rem;
}

/* The themed group puts `class` on its inner fieldset, so reach it with :deep(). */
.extras :deep(.extras__grid) {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
}

.extras__legend {
  font-weight: var(--ghost-type-weight-semibold);
  margin-block-end: var(--ghost-space-stack-sm);
  padding: 0;
}

.extras__status {
  color: var(--ghost-text-muted);
  margin: 0;
}
</style>
