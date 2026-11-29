<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostButton, GhostCard, GhostProgress } from '@ghostvue/themes'

const BATCH_SIZE = 240

// `null` until the server reports how many rows the export holds.
const totalRows = ref<number | null>(null)
const exportedRows = ref(0)

const rows = new Intl.NumberFormat('en-US')

const isDone = computed(
  () => totalRows.value !== null && exportedRows.value >= totalRows.value,
)
// While the total is unknown, pass `value: null` and nothing else. Once it is
// known, `max` is the row total and `valueText` says what the number counts.
const progress = computed(() =>
  totalRows.value === null
    ? { value: null }
    : {
        value: exportedRows.value,
        max: totalRows.value,
        valueText: `${rows.format(exportedRows.value)} of ${rows.format(totalRows.value)} rows`,
      },
)
const statusText = computed(() => {
  if (progress.value.valueText === undefined) return 'Counting rows…'
  if (isDone.value) return `Export ready: ${progress.value.valueText}`
  return progress.value.valueText
})

// Stand-ins for server progress events, so each step can be inspected.
function receiveUpdate(): void {
  if (totalRows.value === null) {
    totalRows.value = 960
    return
  }
  exportedRows.value = Math.min(
    totalRows.value,
    exportedRows.value + BATCH_SIZE,
  )
}

function restart(): void {
  totalRows.value = null
  exportedRows.value = 0
}

const actionLabel = computed(() => {
  if (totalRows.value === null) return 'Finish counting'
  return isDone.value ? 'Start new export' : 'Export next batch'
})

function nextStep(): void {
  if (isDone.value) restart()
  else receiveUpdate()
}
</script>

<template>
  <section class="report-export" aria-labelledby="report-export-title">
    <GhostCard>
      <template #header>
        <div class="report-export__header">
          <h2 id="report-export-title" class="report-export__title">
            Export billing report
          </h2>
          <p class="report-export__lead">
            November invoices as CSV. The bar shows a value once the row count
            is known.
          </p>
        </div>
      </template>

      <div class="report-export__item">
        <div class="report-export__row">
          <span class="report-export__file">billing-2026-11.csv</span>
          <span class="report-export__value" role="status">{{
            statusText
          }}</span>
        </div>
        <GhostProgress
          label="Exporting billing-2026-11.csv"
          v-bind="progress"
        />
      </div>

      <template #footer>
        <!--
          One button walks every phase, so keyboard focus stays on it from
          counting through export and back to an unknown total.
        -->
        <GhostButton
          size="sm"
          variant="outline"
          tone="neutral"
          @click="nextStep"
        >
          {{ actionLabel }}
        </GhostButton>
      </template>
    </GhostCard>
  </section>
</template>

<style scoped>
.report-export {
  max-inline-size: 32rem;
}

.report-export__header {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

.report-export__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.report-export__lead {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.report-export__item {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

.report-export__row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.report-export__file {
  color: var(--ghost-text-default);
  font-family: var(--ghost-type-family-mono);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  line-height: var(--ghost-type-line-snug);
  overflow-wrap: anywhere;
}

.report-export__value {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-variant-numeric: tabular-nums;
}
</style>
