<script setup lang="ts">
import { GhostCarousel } from '@ghostvue/vue'

const steps = [
  { value: 'plant', label: 'Plant', text: 'One seed per pot, a thumb deep.' },
  { value: 'water', label: 'Water', text: 'A little every second morning.' },
  { value: 'wait', label: 'Wait', text: 'The first leaves take two weeks.' },
]
</script>

<template>
  <GhostCarousel class="tips" aria-label="Growing basil" :slides="steps">
    <template #slide="{ slide }">
      <div class="tips__slide">
        <strong>{{ slide.label }}</strong>
        <p>{{ slide.text }}</p>
      </div>
    </template>
  </GhostCarousel>
</template>

<style scoped>
.tips {
  border: 1px solid;
  max-inline-size: 24rem;
}

.tips :deep([data-part='controls']) {
  align-items: center;
  border-block-end: 1px solid;
  display: flex;
  gap: 0.5rem;
  padding: 0.5rem;
}

.tips :deep([data-part='controls'] button) {
  background: none;
  block-size: 2.75rem;
  border: 1px solid;
  color: inherit;
  font: inherit;
  inline-size: 2.75rem;
}

.tips :deep([aria-disabled='true']) {
  border-style: dashed;
  color: GrayText;
}

.tips__slide {
  padding: 1rem;
}

.tips__slide p {
  margin: 0.5rem 0 0;
}
</style>
