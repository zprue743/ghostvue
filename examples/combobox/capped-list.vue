<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxEmpty,
  GhostComboboxGroup,
  GhostComboboxInput,
  GhostComboboxLabel,
  GhostComboboxOption,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
} from '@ghostvue/themes'

const customers = [
  'Northstar Studio',
  'Fieldwork Labs',
  'Canopy Digital',
  'Harbor & Co.',
]

// 2,000 generated invoices stand in for a long history.
const invoices = Array.from({ length: 2000 }, (_, index) => {
  const id = `INV-${String(1001 + index)}`
  return { id, label: `${id}, ${customers[index % customers.length] ?? ''}` }
})

/*
 * Only the first matches are rendered. Every option in the list can then be
 * reached with the arrow keys, and typing is how people get to the rest.
 */
const LIMIT = 50

const invoiceId = ref<string>()
const text = ref('')

const query = computed(() => {
  const chosen = invoices.find(({ id }) => id === invoiceId.value)
  return text.value === chosen?.label ? '' : text.value.trim().toLowerCase()
})
const matches = computed(() =>
  invoices.filter(({ label }) => label.toLowerCase().includes(query.value)),
)
const shown = computed(() => matches.value.slice(0, LIMIT))

const count = (value: number) => value.toLocaleString('en-US')

const groupLabel = computed(() =>
  matches.value.length > LIMIT
    ? `Invoices, ${count(LIMIT)} of ${count(matches.value.length)}`
    : 'Invoices',
)

// Announced instead of the default text, which would only count what is shown.
const messages = {
  results: (rendered: number) =>
    matches.value.length > rendered
      ? `${count(matches.value.length)} results, showing ${count(rendered)}`
      : `${count(rendered)} ${rendered === 1 ? 'result' : 'results'}`,
}
</script>

<template>
  <GhostField class="invoice-field">
    <GhostFieldLabel>Invoice</GhostFieldLabel>
    <GhostFieldDescription>
      Type a number or a customer to narrow the list.
    </GhostFieldDescription>
    <GhostFieldControl v-slot="field">
      <GhostCombobox
        v-model="invoiceId"
        v-model:search="text"
        :messages="messages"
      >
        <GhostComboboxInput
          v-bind="field"
          placeholder="INV-1001"
          spellcheck="false"
        />
        <GhostComboboxContent :offset="6">
          <GhostComboboxGroup v-if="shown.length > 0">
            <GhostComboboxLabel>{{ groupLabel }}</GhostComboboxLabel>
            <GhostComboboxOption
              v-for="invoice in shown"
              :key="invoice.id"
              :value="invoice.id"
              :text-value="invoice.label"
            >
              {{ invoice.label }}
            </GhostComboboxOption>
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
</style>
