<script setup lang="ts">
import { ref } from 'vue'
import {
  GhostDataTable,
  GhostDataTablePreset,
  defineDataTableColumns,
  type DataTableRowId,
} from '@ghostvue/themes'

interface Deployment {
  id: string
  service: string
  region: string
  status: 'Healthy' | 'Degraded' | 'Rolled back'
}

const helper = defineDataTableColumns<Deployment>()
const columns = [
  helper.accessorKey('id', { header: 'Deployment' }),
  helper.accessorKey('service', { header: 'Service' }),
  helper.accessorKey('status', { header: 'Status' }),
]

const deployments: readonly Deployment[] = [
  {
    id: 'DEP-412',
    service: 'Checkout API',
    region: 'eu-west-1',
    status: 'Healthy',
  },
  { id: 'DEP-411', service: 'Search', region: 'us-east-1', status: 'Degraded' },
  {
    id: 'DEP-410',
    service: 'Billing worker',
    region: 'ap-south-1',
    status: 'Rolled back',
  },
]

const expandedRowIds = ref<DataTableRowId[]>(['DEP-411'])
</script>

<template>
  <GhostDataTable
    v-model:expanded-row-ids="expandedRowIds"
    :data="deployments"
    :columns="columns"
    :get-row-id="(row) => row.id"
    :enable-row-expansion="true"
    size="sm"
    variant="card"
    aria-label="Deployments"
  >
    <!--
      `expandIndicator` must be listed in `layoutSlots`; without it a column
      with that id would keep its cell slot. The preset wraps the artwork in an
      aria-hidden `data-part="expand-indicator"` span, so the themed painted
      chevron turns off and the button keeps its "Show details for …" name.
    -->
    <GhostDataTablePreset
      :columns="columns"
      :layout-slots="['expandIndicator']"
      :show-global-filter="false"
      contain-horizontal
      scroll-label="Deployments table"
    >
      <template #expandIndicator="{ expanded }">
        <svg
          class="deployment-indicator"
          viewBox="0 0 16 16"
          width="16"
          height="16"
          focusable="false"
        >
          <path d="M3 8h10" />
          <path v-if="!expanded" d="M8 3v10" />
        </svg>
      </template>
      <template #detail="{ row }">
        {{ row.service }} runs in {{ row.region }}.
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
</template>

<style scoped>
/* Paint in the button's text color so tone, disabled, and forced colors apply. */
.deployment-indicator {
  display: block;
  inline-size: var(--ghost-action-icon-size);
  block-size: var(--ghost-action-icon-size);
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-width: 1.5;
}
</style>
