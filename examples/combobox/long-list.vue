<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxEmpty,
  GhostComboboxGroup,
  GhostComboboxInput,
  GhostComboboxLabel,
  GhostComboboxVirtualOptions,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  type GhostComboboxVirtualItem,
} from '@ghostvue/themes'

interface Invoice extends GhostComboboxVirtualItem {
  readonly customer: string
  readonly amount: string
}

const customers = [
  'Northstar Studio',
  'Fieldwork Labs',
  'Canopy Digital',
  'Harbor & Co.',
]

const count = (value: number) => value.toLocaleString('en-US')

// 10,000 generated invoices stand in for a full history.
const invoices = Array.from({ length: 10_000 }, (_, index): Invoice => {
  const id = `INV-${String(10_001 + index)}`
  return {
    value: id,
    label: id,
    customer: customers[index % customers.length] ?? '',
    amount: `$${count(120 + ((index * 37) % 900))}`,
  }
})

const invoiceId = ref<string>()
const text = ref('')

// After a choice the input holds its label, which is not a search.
const query = computed(() =>
  text.value === invoiceId.value ? '' : text.value.trim().toLowerCase(),
)
const matches = computed(() =>
  query.value === ''
    ? invoices
    : invoices.filter(({ label, customer }) =>
        `${label} ${customer}`.toLowerCase().includes(query.value),
      ),
)

const messages = {
  results: (enabled: number) =>
    `${count(enabled)} ${enabled === 1 ? 'invoice' : 'invoices'}`,
}
</script>

<template>
  <GhostField class="invoice-field">
    <GhostFieldLabel>Invoice</GhostFieldLabel>
    <GhostFieldDescription>
      Scroll through all {{ count(invoices.length) }}, or type a number or a
      customer.
    </GhostFieldDescription>
    <GhostFieldControl v-slot="field">
      <GhostCombobox
        v-model="invoiceId"
        v-model:search="text"
        :messages="messages"
      >
        <GhostComboboxInput
          v-bind="field"
          placeholder="INV-10001"
          spellcheck="false"
        />
        <GhostComboboxContent :offset="6" class="invoice-list">
          <GhostComboboxGroup v-if="matches.length > 0">
            <GhostComboboxLabel>Invoices</GhostComboboxLabel>
            <GhostComboboxVirtualOptions v-slot="{ item }" :items="matches">
              <span class="invoice">
                <span>{{ item.label }}</span>
                <span class="customer">{{ item.customer }}</span>
                <span>{{ item.amount }}</span>
              </span>
            </GhostComboboxVirtualOptions>
          </GhostComboboxGroup>
          <GhostComboboxEmpty>No invoices match.</GhostComboboxEmpty>
        </GhostComboboxContent>
      </GhostCombobox>
    </GhostFieldControl>
  </GhostField>
</template>

<style scoped>
.invoice-field {
  max-inline-size: 26rem;
}

.invoice-list {
  max-block-size: min(20rem, var(--ghost-combobox-available-height));
}

.invoice {
  display: flex;
  flex-wrap: wrap;
  column-gap: var(--ghost-space-inset-sm);
  font-variant-numeric: tabular-nums;
}

.customer {
  flex: 1;
  color: var(--ghost-text-muted);
}
</style>
