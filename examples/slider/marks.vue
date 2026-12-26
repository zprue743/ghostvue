<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostSlider } from '@ghostvue/themes'

const MAX = 1000
const marks = [0, 250, 500, 1000] as const

const storage = ref(250)
/** Follows only finished changes, as a request for the price would. */
const priced = ref(storage.value)

const size = (gigabytes: number) =>
  gigabytes === MAX ? '1 TB' : `${String(gigabytes)} GB`
const price = computed(
  () =>
    `$${(2 + priced.value * 0.02).toFixed(2)} a month for ${size(priced.value)}`,
)
</script>

<template>
  <div class="storage">
    <div class="storage__head">
      <span id="storage-label">Backup storage</span>
      <span>{{ size(storage) }}</span>
    </div>
    <GhostSlider
      v-model="storage"
      class="storage__slider"
      aria-labelledby="storage-label"
      :max="MAX"
      :step="50"
      :format-value="size"
      @commit="priced = $event"
    >
      <!-- The thumb already reads out its value, so the marks stay silent. -->
      <span class="storage__marks" aria-hidden="true">
        <span
          v-for="mark in marks"
          :key="mark"
          class="storage__mark"
          :style="{ insetInlineStart: `${(mark / MAX) * 100}%` }"
        >
          {{ size(mark) }}
        </span>
      </span>
    </GhostSlider>
    <p class="storage__price" role="status">{{ price }}</p>
  </div>
</template>

<style scoped>
.storage {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  line-height: 1.25rem;
  max-inline-size: 26rem;
  padding-inline: 1rem;
}

.storage__head {
  display: flex;
  font-variant-numeric: tabular-nums;
  justify-content: space-between;
}

/* The themed slider passes `class` to its inner root, so reach it with :deep(). */
.storage :deep(.storage__slider) {
  inline-size: 100%;
  margin-block-end: 1.25rem;
}

/*
 * The root is the positioning context of the rail too, so a percentage means
 * the same place for a mark and for the thumb. The slot is painted after the
 * rail, so the marks sit below it, where they can't cover the thumb.
 */
.storage__marks {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  inset-block-start: calc(50% + var(--ghost-track-thumb-md) / 2 + 0.125rem);
  inset-inline: 0;
  pointer-events: none;
  position: absolute;
}

/* No width of its own, so the tick and label are centered on the position. */
.storage__mark {
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  inline-size: 0;
  position: absolute;
  white-space: nowrap;
}

.storage__mark::before {
  background: currentcolor;
  block-size: 0.375rem;
  content: '';
  inline-size: 1px;
}

.storage__price {
  margin: 0;
}

@media (forced-colors: active) {
  .storage__mark::before {
    background: CanvasText;
  }
}
</style>
