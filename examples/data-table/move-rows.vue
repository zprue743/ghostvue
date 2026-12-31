<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'

import {
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  defineDataTableColumns,
  type DataTableColumnDef,
} from '@ghostvue/themes'

interface ApprovalStep {
  id: string
  approver: string
  /** US dollars. The step is skipped for invoices below it. */
  from: number
}

// Your app owns the order: it is the order of this list.
const steps = shallowRef<readonly ApprovalStep[]>([
  { id: 'manager', approver: 'Team manager', from: 0 },
  { id: 'budget', approver: 'Budget owner', from: 500 },
  { id: 'procurement', approver: 'Procurement', from: 2500 },
  { id: 'finance', approver: 'Finance lead', from: 5000 },
  { id: 'legal', approver: 'Legal', from: 25000 },
])
const status = ref('')

const positions = computed(
  () => new Map(steps.value.map(({ id }, index) => [id, index])),
)

function move(step: ApprovalStep, by: -1 | 1): void {
  const from = steps.value.indexOf(step)
  const to = from + by
  if (to < 0 || to >= steps.value.length) return
  // A new list. Save it here, and put the old one back if that fails.
  const next = steps.value.filter(({ id }) => id !== step.id)
  next.splice(to, 0, step)
  steps.value = next
  status.value = `${step.approver} is now step ${String(to + 1)} of ${String(next.length)}`
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const helper = defineDataTableColumns<ApprovalStep>()
// Holds buttons and no value, so it has no accessor.
const moveColumn: DataTableColumnDef<ApprovalStep> & { id: 'move' } = {
  id: 'move',
  header: 'Move',
}
// Not sortable: a sorted table would hide the order that people set here.
const columns = [
  helper.accessorFn('step', {
    header: 'Step',
    accessorFn: ({ id }) => (positions.value.get(id) ?? 0) + 1,
    enableSorting: false,
  }),
  helper.accessorKey('approver', { header: 'Approver', enableSorting: false }),
  helper.accessorKey('from', { header: 'Invoices from', enableSorting: false }),
  moveColumn,
]
</script>

<template>
  <div class="approval">
    <GhostDataTable
      :data="steps"
      :columns="columns"
      :get-row-id="(step) => step.id"
      :enable-pagination="false"
      size="sm"
      variant="card"
      aria-label="Approval steps"
    >
      <GhostDataTablePreset
        :columns="columns"
        :show-global-filter="false"
        contain-horizontal
        scroll-label="Approval steps table"
      >
        <template #from="{ value }">
          <span class="approval__amount">{{ currency.format(value) }}</span>
        </template>
        <!--
          `aria-disabled` and not `disabled`: focus stays on the button when
          its row arrives at the end.
        -->
        <template #move="{ row }">
          <span class="approval__move">
            <GhostButton
              :aria-label="`Move ${row.approver} up`"
              :aria-disabled="row.id === steps[0]?.id ? 'true' : undefined"
              icon-only
              size="sm"
              tone="neutral"
              variant="ghost"
              @click="move(row, -1)"
            >
              <svg
                data-part="icon"
                aria-hidden="true"
                viewBox="0 0 16 16"
                width="16"
                height="16"
              >
                <path
                  d="M8 13V3M4 7l4-4 4 4"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                />
              </svg>
            </GhostButton>
            <GhostButton
              :aria-label="`Move ${row.approver} down`"
              :aria-disabled="row.id === steps.at(-1)?.id ? 'true' : undefined"
              icon-only
              size="sm"
              tone="neutral"
              variant="ghost"
              @click="move(row, 1)"
            >
              <svg
                data-part="icon"
                aria-hidden="true"
                viewBox="0 0 16 16"
                width="16"
                height="16"
              >
                <path
                  d="M8 3v10M4 9l4 4 4-4"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                />
              </svg>
            </GhostButton>
          </span>
        </template>
      </GhostDataTablePreset>
    </GhostDataTable>
    <p class="approval__status" role="status">{{ status }}</p>
  </div>
</template>

<style scoped>
.approval {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

/* Amounts end on one line, under their heading. */
.approval__amount {
  display: block;
  text-align: end;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.approval :deep(th[data-column-id='from']) {
  text-align: end;
}

.approval__move {
  display: flex;
}

/* Keeps its height while empty, so that the first move shifts nothing. */
.approval__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  min-block-size: 1.5em;
}
</style>
