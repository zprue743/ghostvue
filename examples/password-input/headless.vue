<script setup lang="ts">
import { ref } from 'vue'

import { GhostPasswordInput } from '@ghostvue/vue'

const password = ref('')
</script>

<template>
  <div class="unlock">
    <label class="unlock__label" for="unlock-password">Vault password</label>
    <GhostPasswordInput
      id="unlock-password"
      v-model="password"
      class="unlock__control"
      autocomplete="current-password"
    />
  </div>
</template>

<style scoped>
.unlock {
  color: CanvasText;
  display: grid;
  gap: 0.375rem;
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 18rem;
}

.unlock__label {
  font-weight: 600;
}

.unlock__control {
  background: Canvas;
  border: 1px solid GrayText;
  border-radius: 0.25rem;
  display: flex;
}

.unlock__control :deep([data-part]) {
  background: transparent;
  border: 0;
  color: inherit;
  font: inherit;
  padding: 0.5rem 0.75rem;
}

.unlock__control :deep([data-part='input']) {
  flex: 1;
  min-inline-size: 0;
}

/* Edge draws its own reveal button. Hide it, so there is one. */
.unlock__control :deep(input::-ms-reveal) {
  display: none;
}
</style>
