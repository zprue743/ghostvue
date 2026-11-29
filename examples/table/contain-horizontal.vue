<script setup lang="ts">
import { GhostTable } from '@ghostvue/themes'
import {
  GhostTableBody,
  GhostTableCaption,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
} from '@ghostvue/vue'

// Deterministic local data with long values, so the table is wider than a phone.
const deployments = [
  {
    service: 'billing-api',
    route: 'POST /v2/invoices/{invoiceId}/finalize',
    owner: 'Payments platform',
    region: 'eu-west-1',
    updated: '2026-11-18',
  },
  {
    service: 'search-indexer',
    route: 'PUT /v1/indexes/{indexName}/documents',
    owner: 'Discovery',
    region: 'us-east-2',
    updated: '2026-11-17',
  },
  {
    service: 'webhook-relay',
    route: 'POST /v1/endpoints/{endpointId}/deliveries/retry',
    owner: 'Integrations',
    region: 'ap-southeast-1',
    updated: '2026-11-16',
  },
] as const
</script>

<template>
  <!--
    Routes and regions read badly when they wrap, so the cells keep one line
    and the table grows wider than the frame. contain-horizontal moves that
    overflow into a keyboard-focusable scroll region; the page never scrolls
    sideways. With no scroll-label, the visible caption names the region
    (aria-labelledby), so both read "Recent deployments".
  -->
  <div class="deployments">
    <GhostTable contain-horizontal>
      <GhostTableCaption>Recent deployments</GhostTableCaption>
      <GhostTableHead>
        <GhostTableRow>
          <GhostTableHeaderCell scope="col">Service</GhostTableHeaderCell>
          <GhostTableHeaderCell scope="col">Route</GhostTableHeaderCell>
          <GhostTableHeaderCell scope="col">Owner</GhostTableHeaderCell>
          <GhostTableHeaderCell scope="col">Region</GhostTableHeaderCell>
          <GhostTableHeaderCell scope="col">Updated</GhostTableHeaderCell>
        </GhostTableRow>
      </GhostTableHead>
      <GhostTableBody>
        <GhostTableRow v-for="row in deployments" :key="row.service">
          <GhostTableHeaderCell scope="row">{{
            row.service
          }}</GhostTableHeaderCell>
          <GhostTableCell>{{ row.route }}</GhostTableCell>
          <GhostTableCell>{{ row.owner }}</GhostTableCell>
          <GhostTableCell>{{ row.region }}</GhostTableCell>
          <GhostTableCell class="deployments__date">{{
            row.updated
          }}</GhostTableCell>
        </GhostTableRow>
      </GhostTableBody>
    </GhostTable>
  </div>
</template>

<style scoped>
/* Values stay on one line (inherited by the cells); the region scrolls. */
.deployments {
  max-inline-size: 40rem;
  white-space: nowrap;
}

.deployments__date {
  font-variant-numeric: var(--ghost-type-numeric-tabular);
}
</style>
