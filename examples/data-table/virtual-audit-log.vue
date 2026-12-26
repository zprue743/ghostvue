<script setup lang="ts">
import { ref } from 'vue'
import {
  GhostDataTable,
  GhostDataTableTable,
  GhostDataTableViewport,
  defineDataTableColumns,
  type DataTableRowId,
  type DataTableSlotRow,
} from '@ghostvue/vue'

interface AuditEvent {
  id: string
  actor: string
  action: string
  failed: boolean
}

const actors = ['ana', 'kai', 'mo', 'sam']
const actions = ['Signed in', 'Exported report', 'Changed role', 'Rotated key']

// 5,000 events. Only failed events (every 40th) have a row action, so most
// rows hold no control and Tab must cross long unmounted runs.
const events: AuditEvent[] = Array.from({ length: 5000 }, (_, index) => ({
  id: `event-${String(index + 1)}`,
  actor: actors[index % actors.length] ?? 'ana',
  action: actions[index % actions.length] ?? 'Signed in',
  failed: (index + 1) % 40 === 0,
}))

const helper = defineDataTableColumns<AuditEvent>()
const columns = [
  helper.accessorKey('id', { header: 'Event', enableSorting: false }),
  helper.accessorKey('actor', { header: 'Actor', enableSorting: true }),
  helper.accessorKey('action', { header: 'Action', enableSorting: true }),
  helper.accessorKey('failed', { header: 'Result', enableSorting: false }),
]

// Tells the viewport which unmounted rows render a control, so Tab goes
// straight to the next action instead of mounting rows to look.
const useHint = ref(true)
function hasAction(row: DataTableSlotRow<AuditEvent>): boolean {
  return row.row.failed
}

const retried = ref<string[]>([])
function retry(id: DataTableRowId): void {
  retried.value = [...retried.value, String(id)]
}
</script>

<template>
  <div class="audit-log">
    <label>
      <input v-model="useHint" type="checkbox" />
      Use the row action hint
    </label>
    <GhostDataTable
      :data="events"
      :columns="columns"
      :get-row-id="(row) => row.id"
      :enable-pagination="false"
      aria-label="Audit log"
    >
      <GhostDataTableViewport
        :row-height="36"
        :row-has-tabbable="useHint ? hasAction : undefined"
        class="viewport"
      >
        <GhostDataTableTable :columns="columns">
          <template #failed="{ row, rowId }">
            <button v-if="row.failed" type="button" @click="retry(rowId)">
              Retry {{ rowId }}
            </button>
            <template v-else>OK</template>
          </template>
        </GhostDataTableTable>
      </GhostDataTableViewport>
    </GhostDataTable>
    <p data-testid="audit-retried" aria-live="polite">
      {{
        retried.length === 0
          ? 'No retries yet'
          : `Retried ${retried[retried.length - 1] ?? ''}`
      }}
    </p>
  </div>
</template>

<style scoped>
.audit-log {
  display: grid;
  gap: 0.75rem;
}

.audit-log p {
  margin: 0;
}

.viewport {
  block-size: 18rem;
}

.viewport :deep(table) {
  inline-size: 100%;
  /* Below this width the region scrolls, so no column is cut. */
  min-inline-size: 36rem;
  table-layout: fixed;
  border-collapse: collapse;
}

.viewport :deep(tr) {
  block-size: 36px;
}

.viewport :deep(td),
.viewport :deep(th) {
  overflow: hidden;
  padding-block: 0;
  white-space: nowrap;
}
</style>
