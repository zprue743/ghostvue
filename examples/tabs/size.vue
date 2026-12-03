<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostInput,
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
} from '@ghostvue/themes'

const views = [
  { value: 'all', label: 'All', summary: '42 invoices this quarter.' },
  {
    value: 'open',
    label: 'Open',
    summary: '7 invoices are waiting on payment.',
  },
  { value: 'paid', label: 'Paid', summary: '35 invoices are paid in full.' },
] as const

const search = ref('')
</script>

<template>
  <!--
    size="sm" on GhostTabsList sizes every trigger to match the small input
    and button in the header. Panels keep their padding at every size.
  -->
  <GhostTabs default-value="all">
    <div class="invoice-header">
      <GhostTabsList size="sm" aria-label="Invoice status">
        <GhostTabsTrigger
          v-for="view in views"
          :key="view.value"
          :value="view.value"
        >
          {{ view.label }}
        </GhostTabsTrigger>
      </GhostTabsList>
      <GhostInput
        v-model="search"
        size="sm"
        type="search"
        aria-label="Search invoices"
        placeholder="Search invoices"
      />
      <GhostButton size="sm">New invoice</GhostButton>
    </div>
    <GhostTabsContent
      v-for="view in views"
      :key="view.value"
      :value="view.value"
    >
      {{ view.summary }}
    </GhostTabsContent>
  </GhostTabs>
</template>

<style scoped>
.invoice-header {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}
</style>
