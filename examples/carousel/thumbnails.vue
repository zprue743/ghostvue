<script setup lang="ts">
import { ref } from 'vue'

import { GhostButton, GhostCarousel } from '@ghostvue/themes'

const colors = [
  { value: 'moss', label: 'Moss', from: '#6f8f5b', to: '#2f4a32' },
  { value: 'clay', label: 'Clay', from: '#d99a6c', to: '#8a4b32' },
  { value: 'slate', label: 'Slate', from: '#8fa3b8', to: '#3b4a5e' },
]

const color = ref('clay')
</script>

<template>
  <GhostCarousel
    v-model="color"
    class="rug"
    aria-label="Colors of the rug"
    loop
    :slides="colors"
  >
    <template
      #controls="{ index, canPrevious, canNext, previous, next, select }"
    >
      <GhostButton
        size="sm"
        variant="outline"
        :disabled="!canPrevious"
        @click="previous"
      >
        Previous
      </GhostButton>
      <button
        v-for="(item, at) in colors"
        :key="item.value"
        type="button"
        class="rug__thumbnail"
        :aria-label="item.label"
        :aria-pressed="at === index"
        :style="{ '--from': item.from, '--to': item.to }"
        @click="select(item.value)"
      />
      <GhostButton
        size="sm"
        variant="outline"
        :disabled="!canNext"
        @click="next"
      >
        Next
      </GhostButton>
    </template>
    <template #slide="{ slide }">
      <div
        class="rug__picture"
        role="img"
        :aria-label="`The rug in ${slide.label}`"
        :style="{ '--from': slide.from, '--to': slide.to }"
      />
      <p>{{ slide.label }}</p>
    </template>
  </GhostCarousel>
</template>

<style scoped>
.rug {
  max-inline-size: 28rem;
}

.rug__picture,
.rug__thumbnail {
  background: repeating-linear-gradient(
    45deg,
    var(--from) 0 12%,
    var(--to) 12% 24%
  );
}

.rug__picture {
  aspect-ratio: 16 / 9;
  border-radius: var(--ghost-radius-lg);
}

.rug__thumbnail {
  block-size: 2.25rem;
  border: 2px solid transparent;
  border-radius: var(--ghost-radius-md);
  cursor: pointer;
  inline-size: 2.75rem;
  padding: 0;
}

.rug__thumbnail[aria-pressed='true'] {
  border-color: var(--ghost-surface-bg);
  box-shadow: 0 0 0 2px var(--ghost-surface-fg);
}

.rug__thumbnail:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: 4px;
}

.rug p {
  margin: 0.5rem 0 0;
}
</style>
