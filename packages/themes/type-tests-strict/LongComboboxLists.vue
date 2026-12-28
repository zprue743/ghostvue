<script setup lang="ts">
// The slot of a long combobox list has the type of the app's own items, in both
// packages.
import * as Headless from '@ghostvue/vue'

import { GhostComboboxVirtualOptions } from '../src/index'
import type { GhostComboboxVirtualItem } from '../src/index'

interface Invoice extends GhostComboboxVirtualItem {
  readonly customer: string
}

const invoices: readonly Invoice[] = [
  { value: 'inv-1', label: 'INV-1', customer: 'Northstar' },
]
</script>

<template>
  <GhostComboboxVirtualOptions
    v-slot="{ item, index }"
    :items="invoices"
    :overscan="8"
  >
    {{ index.toFixed() }} {{ item.customer.toUpperCase() }}
    <!-- @vue-expect-error An invoice has no such field. -->
    {{ item.supplier }}
  </GhostComboboxVirtualOptions>
  <!-- @vue-expect-error Items need a label. -->
  <GhostComboboxVirtualOptions :items="[{ value: 'inv-1' }]" />

  <Headless.GhostComboboxVirtualOptions
    v-slot="{ item, index }"
    :items="invoices"
  >
    {{ index.toFixed() }} {{ item.customer.toUpperCase() }}
    <!-- @vue-expect-error An invoice has no such field. -->
    {{ item.supplier }}
  </Headless.GhostComboboxVirtualOptions>
  <!-- @vue-expect-error Items need a label. -->
  <Headless.GhostComboboxVirtualOptions :items="[{ value: 'inv-1' }]" />
</template>
