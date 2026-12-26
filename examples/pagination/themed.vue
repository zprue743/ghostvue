<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostBadge,
  GhostCard,
  GhostPagination,
  GhostTable,
  GhostTableBody,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
} from '@ghostvue/themes'

/*
 * Optional so the sample runs as-is; the docs props playground passes them
 * to try other states. The defaults are what this sample renders.
 */
const { size = 'sm', disabled } = defineProps<{
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
}>()

type InvoiceStatus = 'paid' | 'open' | 'past-due'

interface Invoice {
  id: string
  customer: string
  amount: string
  status: InvoiceStatus
}

const customers = [
  'Northstar Studio',
  'Fieldwork Labs',
  'Canopy Digital',
  'Harbor & Co.',
  'Summit Supply',
  'Lumen Works',
  'Juniper Systems',
  'Meridian Design',
] as const

const statuses: readonly InvoiceStatus[] = ['paid', 'paid', 'open', 'past-due']

// An explicit locale keeps server and client output identical.
const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

/*
 * Deterministic local data: 40 invoices built from fixed lists, so every
 * page and range is the same on each render. A real app would fetch one
 * page at a time and pass the total from the response.
 */
const invoices: readonly Invoice[] = Array.from({ length: 40 }, (_, index) => {
  const cents = 12_000 + ((index * 7_919) % 180_000)
  return {
    id: `INV-${String(1201 + index)}`,
    customer: customers[index % customers.length] ?? 'Unknown',
    amount: currency.format(cents / 100),
    status: statuses[index % statuses.length] ?? 'paid',
  }
})

const pageSize = 5
const pageCount = Math.ceil(invoices.length / pageSize)
const page = ref(3)

// The page index is 1-based; slice the matching window of records.
const pageStart = computed(() => (page.value - 1) * pageSize)
const visibleInvoices = computed(() =>
  invoices.slice(pageStart.value, pageStart.value + pageSize),
)

const rangeLabel = computed(() => {
  const start = pageStart.value + 1
  const end = Math.min(pageStart.value + pageSize, invoices.length)
  return `Showing ${String(start)}–${String(end)} of ${String(invoices.length)} invoices`
})

const statusLabel: Record<InvoiceStatus, string> = {
  paid: 'Paid',
  open: 'Open',
  'past-due': 'Past due',
}

// Badge tone is a color intent, not a status vocabulary: map it here.
const statusTone: Record<InvoiceStatus, 'success' | 'neutral' | 'danger'> = {
  paid: 'success',
  open: 'neutral',
  'past-due': 'danger',
}
</script>

<template>
  <!--
    The pager sits below the rows it controls. Paging swaps the rows and
    the polite status reads the new range once, while focus stays on the
    page button the user pressed.
  -->
  <GhostCard class="invoices">
    <!--
      contain-horizontal is a safety net: on the narrowest phones the rows
      scroll inside the named "Invoices" region instead of widening the page.
    -->
    <GhostTable
      contain-horizontal
      scroll-label="Invoices"
      aria-label="Invoices"
    >
      <GhostTableHead>
        <GhostTableRow>
          <GhostTableHeaderCell scope="col">Invoice</GhostTableHeaderCell>
          <GhostTableHeaderCell scope="col">Status</GhostTableHeaderCell>
          <GhostTableHeaderCell scope="col" class="invoices__number">
            Amount
          </GhostTableHeaderCell>
        </GhostTableRow>
      </GhostTableHead>
      <GhostTableBody>
        <GhostTableRow v-for="invoice in visibleInvoices" :key="invoice.id">
          <!-- The invoice number names the row; the customer is its detail. -->
          <GhostTableHeaderCell scope="row">
            <span class="invoices__lines">
              <span class="invoices__id">{{ invoice.id }}</span>
              <span class="invoices__customer">{{ invoice.customer }}</span>
            </span>
          </GhostTableHeaderCell>
          <GhostTableCell>
            <GhostBadge :tone="statusTone[invoice.status]">
              {{ statusLabel[invoice.status] }}
            </GhostBadge>
          </GhostTableCell>
          <GhostTableCell class="invoices__number">
            {{ invoice.amount }}
          </GhostTableCell>
        </GhostTableRow>
      </GhostTableBody>
    </GhostTable>

    <template #footer>
      <div class="invoices__footer">
        <p class="invoices__summary" role="status">{{ rangeLabel }}</p>
        <GhostPagination
          v-model="page"
          :page-count="pageCount"
          :size
          :disabled="disabled === true"
          aria-label="Invoice pages"
        />
      </div>
    </template>
  </GhostCard>
</template>

<style scoped>
.invoices {
  inline-size: 100%;
  max-inline-size: 40rem;
}

/* Summary and pager share a row on wide cards and stack on phones. */
.invoices__footer {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
  justify-content: space-between;
}

.invoices__summary {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  font-variant-numeric: var(--ghost-type-numeric-tabular);
  margin: 0;
}

.invoices__lines {
  display: grid;
}

.invoices__id,
.invoices__number {
  font-variant-numeric: var(--ghost-type-numeric-tabular);
  white-space: nowrap;
}

.invoices__customer {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-weight: var(--ghost-type-weight-regular);
}

.invoices__number {
  text-align: end;
}
</style>
