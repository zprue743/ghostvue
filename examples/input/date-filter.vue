<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/themes'

interface Invoice {
  readonly id: string
  readonly customer: string
  /** ISO date, so plain string comparison sorts by day. */
  readonly issued: string
}

const invoices: readonly Invoice[] = [
  { id: 'INV-3101', customer: 'Lumen Works', issued: '2026-01-12' },
  { id: 'INV-3102', customer: 'Orbit Analytics', issued: '2026-02-03' },
  { id: 'INV-3103', customer: 'Harbor & Co.', issued: '2026-03-15' },
  { id: 'INV-3104', customer: 'Fieldwork Labs', issued: '2026-04-20' },
]

/** No invoice is older, so an earlier date is one that is still being typed. */
const EARLIEST = '2020-01-01'

const from = ref('2026-02-01')
const to = ref('')

/*
 * While someone types the year 2026, the field gives 0002, 0020 and 0202 on the
 * way. Those dates are before `EARLIEST` and do not filter.
 */
function bound(date: string): string {
  return date >= EARLIEST ? date : ''
}

const matches = computed(() => {
  const first = bound(from.value)
  const last = bound(to.value)
  return invoices.filter(
    ({ issued }) => issued >= first && (last === '' || issued <= last),
  )
})
</script>

<template>
  <div class="invoices">
    <!-- A reset also removes a half-typed date, which reads as '' already. -->
    <form class="invoices__filter" aria-label="Filter invoices" @submit.prevent>
      <GhostField>
        <GhostFieldLabel>Issued from</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            v-model="from"
            type="date"
            :min="EARLIEST"
            block
          />
        </GhostFieldControl>
      </GhostField>
      <GhostField>
        <GhostFieldLabel>Issued to</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            v-model="to"
            type="date"
            :min="EARLIEST"
            block
          />
        </GhostFieldControl>
      </GhostField>
      <GhostButton type="reset" variant="outline">Clear dates</GhostButton>
    </form>
    <p class="invoices__count" role="status">
      {{ matches.length }} of {{ invoices.length }} invoices
    </p>
    <ul class="invoices__list" aria-label="Matching invoices">
      <li v-for="invoice in matches" :key="invoice.id">
        {{ invoice.id }}, {{ invoice.customer }}
      </li>
    </ul>
  </div>
</template>

<style scoped>
.invoices {
  container: invoices / inline-size;
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 36rem;
}

.invoices__filter {
  align-items: end;
  display: grid;
  gap: var(--ghost-space-gap-md);
}

@container invoices (min-width: 30rem) {
  .invoices__filter {
    grid-template-columns: 1fr 1fr auto;
  }
}

.invoices__count {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

/* Owns list spacing so docs prose rules do not decide it. */
.invoices__list {
  color: var(--ghost-text-default);
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-xs);
  line-height: var(--ghost-type-line-snug);
  list-style: none;
  margin: 0;
  padding: 0;
}
</style>
