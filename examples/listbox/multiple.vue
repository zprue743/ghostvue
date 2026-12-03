<script setup lang="ts">
import { ref } from 'vue'

import { GhostListbox, GhostListboxOption } from '@ghostvue/themes'

const toppings = [
  { value: 'basil', label: 'Basil' },
  { value: 'mozzarella', label: 'Mozzarella' },
  { value: 'mushroom', label: 'Mushroom' },
  { value: 'olive', label: 'Olive' },
  { value: 'pepper', label: 'Roasted pepper' },
]

const selected = ref<string[]>(['basil'])
</script>

<template>
  <div class="listbox-multiple-example">
    <p id="toppings-label" class="listbox-multiple-example__label">Toppings</p>
    <GhostListbox v-model="selected" multiple aria-labelledby="toppings-label">
      <GhostListboxOption
        v-for="topping in toppings"
        :key="topping.value"
        :value="topping.value"
      >
        {{ topping.label }}
      </GhostListboxOption>
    </GhostListbox>
    <p class="listbox-multiple-example__summary">
      Selected: {{ selected.join(', ') || 'none' }}
    </p>
  </div>
</template>

<style scoped>
.listbox-multiple-example {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  max-inline-size: 18rem;
}

.listbox-multiple-example__label {
  font-weight: var(--ghost-type-weight-medium);
  margin: 0;
}

.listbox-multiple-example__summary {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
