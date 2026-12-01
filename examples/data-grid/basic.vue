<script setup lang="ts">
import { GhostDataGrid, type DataGridColumnDef } from '@ghostvue/vue'

interface Release {
  version: string
  channel: string
  date: string
}

const releases: Release[] = [
  { version: '0.3.0', channel: 'Next', date: '2026-12-15' },
  { version: '0.2.1', channel: 'Stable', date: '2026-11-30' },
  { version: '0.2.0', channel: 'Stable', date: '2026-11-12' },
]

// Read-only columns: every cell is reachable with the arrow keys and exposes
// aria-readonly. The Version column labels each row.
const columns: DataGridColumnDef<Release>[] = [
  { id: 'version', header: 'Version', accessorKey: 'version', rowHeader: true },
  { id: 'channel', header: 'Channel', accessorKey: 'channel' },
  { id: 'date', header: 'Released', accessorKey: 'date' },
]
</script>

<template>
  <GhostDataGrid
    aria-label="Releases"
    :data="releases"
    :columns="columns"
    :get-row-id="(release) => release.version"
  >
    <template #empty>No releases yet.</template>
  </GhostDataGrid>
</template>
