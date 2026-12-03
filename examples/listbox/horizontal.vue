<script setup lang="ts">
import { ref } from 'vue'

import { GhostListbox, GhostListboxOption, GhostSwitch } from '@ghostvue/themes'

const sizes = ['XS', 'S', 'M', 'L', 'XL']
const size = ref<string | undefined>('M')
const rtl = ref(false)
</script>

<template>
  <div class="listbox-horizontal-example">
    <GhostSwitch v-model="rtl">Right-to-left</GhostSwitch>
    <div :dir="rtl ? 'rtl' : 'ltr'">
      <GhostListbox
        v-model="size"
        orientation="horizontal"
        aria-label="Shirt size"
      >
        <GhostListboxOption v-for="item in sizes" :key="item" :value="item">
          {{ item }}
        </GhostListboxOption>
      </GhostListbox>
    </div>
    <p class="listbox-horizontal-example__summary">Size: {{ size }}</p>
  </div>
</template>

<style scoped>
.listbox-horizontal-example {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
}

.listbox-horizontal-example__summary {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
