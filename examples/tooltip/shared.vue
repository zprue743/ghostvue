<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostCard,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
} from '@ghostvue/themes'

interface Month {
  /** Also the column's `triggerValue`, which the tooltip looks it up by. */
  id: string
  label: string
  open: number
  fixed: number
}

const months: readonly Month[] = [
  { id: '2026-01', label: 'January', open: 6, fixed: 9 },
  { id: '2026-02', label: 'February', open: 8, fixed: 6 },
  { id: '2026-03', label: 'March', open: 4, fixed: 14 },
  { id: '2026-04', label: 'April', open: 7, fixed: 12 },
  { id: '2026-05', label: 'May', open: 3, fixed: 17 },
  { id: '2026-06', label: 'June', open: 2, fixed: 11 },
]
const tallest = Math.max(...months.map((month) => month.open + month.fixed))

const selectedId = ref('2026-06')

function findMonth(id: string | undefined): Month | undefined {
  return months.find((month) => month.id === id)
}

function toShare(count: number): string {
  return `${String((count / tallest) * 100)}%`
}
</script>

<template>
  <GhostCard class="findings">
    <template #header>
      <h2 class="findings__title">Findings by month</h2>
    </template>

    <!-- One root and one tooltip for every column. -->
    <GhostTooltip :delay-duration="150">
      <div class="findings__columns" role="group" aria-label="Month">
        <GhostTooltipTrigger
          v-for="month in months"
          :key="month.id"
          :trigger-value="month.id"
          :aria-label="`${month.label}: ${month.open + month.fixed} findings`"
          :aria-pressed="month.id === selectedId"
          class="findings__column"
          @click="selectedId = month.id"
        >
          <span
            class="findings__part findings__part--open"
            :style="{ blockSize: toShare(month.open) }"
          />
          <span
            class="findings__part findings__part--fixed"
            :style="{ blockSize: toShare(month.fixed) }"
          />
        </GhostTooltipTrigger>
      </div>

      <GhostTooltipContent v-slot="{ value }" :offset="8">
        <template v-if="findMonth(value)">
          {{ findMonth(value)?.label }}: {{ findMonth(value)?.open }} open,
          {{ findMonth(value)?.fixed }} fixed
        </template>
      </GhostTooltipContent>
    </GhostTooltip>

    <template #footer>
      <p class="findings__selected" role="status">
        Showing findings from {{ findMonth(selectedId)?.label }}
      </p>
    </template>
  </GhostCard>
</template>

<style scoped>
.findings {
  inline-size: 100%;
  max-inline-size: 28rem;
}

.findings__title,
.findings__selected {
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.findings__columns {
  block-size: 9rem;
  display: grid;
  gap: var(--ghost-space-gap-xs);
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

.findings__column {
  background: none;
  border: 0;
  border-block-end: 2px solid var(--ghost-border-default);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;
  justify-content: flex-end;
  padding: 0;
}

.findings__column[aria-pressed='true'] {
  border-block-end-color: var(--ghost-text-primary);
}

.findings__column[data-state='open'] {
  background: var(--ghost-surface-muted-bg);
}

.findings__column:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: var(--ghost-focus-ring-offset);
}

.findings__part {
  border-radius: var(--ghost-radius-sm);
}

.findings__part--open {
  background: var(--ghost-chart-series-1);
}

.findings__part--fixed {
  background: var(--ghost-chart-series-0);
}

@media (forced-colors: active) {
  .findings__part {
    border: 1px solid CanvasText;
  }
}
</style>
