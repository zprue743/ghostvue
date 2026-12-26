<script setup lang="ts">
import { ref } from 'vue'

import { GhostPinInput } from '@ghostvue/vue'

const code = ref('')
</script>

<template>
  <div class="pairing">
    <label class="pairing__label" for="pairing-code">Pairing code</label>
    <GhostPinInput
      id="pairing-code"
      v-model="code"
      class="pairing__control"
      aria-describedby="pairing-hint"
    />
    <p id="pairing-hint" class="pairing__hint">
      The 6 digits are on the other screen.
    </p>
  </div>
</template>

<style scoped>
.pairing {
  color: CanvasText;
  display: grid;
  gap: 0.375rem;
  justify-items: start;
}

.pairing__label {
  font-weight: 600;
}

.pairing__hint {
  margin: 0;
}

.pairing__control {
  font-size: 1.25rem;
  gap: 0.375rem;
}

.pairing__control :deep([data-part='cell']) {
  align-items: center;
  background: Canvas;
  block-size: 2.75rem;
  border-block-end: 2px solid GrayText;
  box-sizing: border-box;
  display: flex;
  inline-size: 2.25rem;
  justify-content: center;
}

/* Two groups of three. */
.pairing__control :deep([data-part='cell']:nth-of-type(4)) {
  margin-inline-start: 0.75rem;
}

.pairing__control :deep([data-active]) {
  outline: 2px solid Highlight;
  outline-offset: 2px;
}
</style>
