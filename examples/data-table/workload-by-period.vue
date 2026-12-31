<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useId, useTemplateRef } from 'vue'
import {
  GhostBadge,
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostRadioGroup,
  GhostRadioGroupItem,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  defineDataTableColumns,
  type DataTableRowId,
} from '@ghostvue/themes'

type PersonId = 'maya' | 'sam' | 'priya'
/** Unassigned work is grouped like a person, but has no availability. */
type OwnerId = PersonId | 'unassigned'
type PeriodId = 'dec-1' | 'dec-15'

interface Period {
  id: PeriodId
  label: string
  /** Hours each person can take on in this period. */
  availability: Record<PersonId, number>
}

interface Assignment {
  id: string
  periodId: PeriodId
  title: string
  ownerId: OwnerId
  /** Hours, or `null` while nobody has estimated it yet. */
  estimate: number | null
}

interface Capacity {
  label: string
  tone: 'danger' | 'warning' | 'success'
}

interface WorkloadRow {
  id: OwnerId
  owner: string
  /** Sum of the estimated assignments only. */
  known: number
  /** Assignments without an estimate, which `known` cannot include. */
  unestimated: number
  available: number | null
  capacity: Capacity | null
  assignments: readonly Assignment[]
}

const owners: readonly { id: OwnerId; name: string }[] = [
  { id: 'maya', name: 'Maya' },
  { id: 'sam', name: 'Sam' },
  { id: 'priya', name: 'Priya' },
  { id: 'unassigned', name: 'Unassigned work' },
]

const periods: readonly Period[] = [
  {
    id: 'dec-1',
    label: 'Dec 1–12',
    availability: { maya: 12, sam: 16, priya: 12 },
  },
  {
    id: 'dec-15',
    label: 'Dec 15–26',
    availability: { maya: 8, sam: 6, priya: 10 },
  },
]

// The app's record of confirmed assignments. Rows are replaced, never
// mutated, so every summary recomputes from the same source after a save.
const assignments = shallowRef<readonly Assignment[]>([
  {
    id: 'A-101',
    periodId: 'dec-1',
    title: 'Checkout copy review',
    ownerId: 'maya',
    estimate: 4,
  },
  {
    id: 'A-102',
    periodId: 'dec-1',
    title: 'Billing API spike',
    ownerId: 'maya',
    estimate: 6,
  },
  {
    id: 'A-103',
    periodId: 'dec-1',
    title: 'Release notes',
    ownerId: 'maya',
    estimate: 4,
  },
  {
    id: 'A-104',
    periodId: 'dec-1',
    title: 'Onboarding emails',
    ownerId: 'sam',
    estimate: 6,
  },
  {
    id: 'A-105',
    periodId: 'dec-1',
    title: 'Design QA',
    ownerId: 'priya',
    estimate: 6,
  },
  {
    id: 'A-106',
    periodId: 'dec-1',
    title: 'Search tuning',
    ownerId: 'priya',
    estimate: 4,
  },
  {
    id: 'A-107',
    periodId: 'dec-1',
    title: 'Accessibility audit',
    ownerId: 'priya',
    estimate: null,
  },
  {
    id: 'A-108',
    periodId: 'dec-1',
    title: 'Flaky test triage',
    ownerId: 'unassigned',
    estimate: 4,
  },
  {
    id: 'A-109',
    periodId: 'dec-1',
    title: 'Vendor contract review',
    ownerId: 'unassigned',
    estimate: null,
  },
  {
    id: 'A-201',
    periodId: 'dec-15',
    title: 'Release retrospective',
    ownerId: 'maya',
    estimate: 3,
  },
  {
    id: 'A-202',
    periodId: 'dec-15',
    title: 'Docs cleanup',
    ownerId: 'maya',
    estimate: 2,
  },
  {
    id: 'A-203',
    periodId: 'dec-15',
    title: 'Billing API build',
    ownerId: 'sam',
    estimate: 8,
  },
  {
    id: 'A-204',
    periodId: 'dec-15',
    title: 'Search tuning follow-up',
    ownerId: 'priya',
    estimate: 5,
  },
  {
    id: 'A-205',
    periodId: 'dec-15',
    title: 'Holiday on-call handoff',
    ownerId: 'unassigned',
    estimate: 2,
  },
])

/*
 * The app's capacity policy. It rates known hours only: unestimated work is
 * reported as a count next to the total instead of being guessed at.
 */
function rateCapacity(known: number, available: number): Capacity {
  if (known > available) {
    return { label: `Over by ${hours(known - available)}`, tone: 'danger' }
  }
  if (known >= available * 0.8) return { label: 'Near limit', tone: 'warning' }
  return { label: 'Has room', tone: 'success' }
}

function hours(value: number): string {
  return `${String(value)} h`
}

function ownerName(id: DataTableRowId): string {
  return owners.find((owner) => owner.id === id)?.name ?? String(id)
}

const periodId = ref<PeriodId>('dec-1')
const period = computed(() => {
  const selected = periods.find((entry) => entry.id === periodId.value)
  if (!selected) throw new Error(`Unknown planning period ${periodId.value}`)
  return selected
})

const rows = computed<WorkloadRow[]>(() =>
  owners.map(({ id, name }) => {
    const owned = assignments.value.filter(
      (assignment) =>
        assignment.periodId === periodId.value && assignment.ownerId === id,
    )
    const known = owned.reduce(
      (total, assignment) => total + (assignment.estimate ?? 0),
      0,
    )
    const available = id === 'unassigned' ? null : period.value.availability[id]
    return {
      id,
      owner: name,
      known,
      unestimated: owned.filter((assignment) => assignment.estimate === null)
        .length,
      available,
      // Unassigned work has nobody's availability to rate against.
      capacity: available === null ? null : rateCapacity(known, available),
      assignments: owned,
    }
  }),
)

// Ratings and grouped rows have no meaningful order to sort by, and sorting
// would move the unassigned row away from the people it is balanced against.
const helper = defineDataTableColumns<WorkloadRow>()
const columns = [
  helper.accessorKey('owner', { header: 'Owner', enableSorting: false }),
  helper.accessorKey('known', { header: 'Known hours', enableSorting: false }),
  helper.accessorKey('unestimated', {
    header: 'Unestimated',
    enableSorting: false,
  }),
  helper.accessorKey('available', {
    header: 'Available',
    enableSorting: false,
  }),
  helper.accessorKey('capacity', { header: 'Capacity', enableSorting: false }),
]

// Row ids are owner ids, so an expanded person stays expanded when the
// period changes and the detail row shows that period's assignments.
const expandedRowIds = ref<DataTableRowId[]>([])
const status = ref('')

const root = useTemplateRef<HTMLElement>('root')
const ownerLabelId = useId()

const editing = ref<Assignment>()
const draftOwner = ref<string>()
const editorOpen = ref(false)
const saving = ref(false)
/** Assignment whose Edit button should take focus when the editor closes. */
const focusAfterClose = ref<string>()

function openEditor(assignment: Assignment): void {
  editing.value = assignment
  draftOwner.value = assignment.ownerId
  focusAfterClose.value = undefined
  editorOpen.value = true
}

function setEditorOpen(open: boolean): void {
  // Keep the editor up until the app answers, so a save is never applied
  // behind a dialog the planner already dismissed.
  if (!open && saving.value) return
  editorOpen.value = open
}

function isOwnerId(value: string | undefined): value is OwnerId {
  return owners.some((owner) => owner.id === value)
}

async function confirmEdit(): Promise<void> {
  const assignment = editing.value
  const nextOwner = draftOwner.value
  if (!assignment || !isOwnerId(nextOwner) || saving.value) return
  if (nextOwner === assignment.ownerId) {
    editorOpen.value = false
    return
  }
  saving.value = true
  // Stands in for the app's request. Totals change only after it confirms.
  await new Promise((resolve) => setTimeout(resolve, 400))
  assignments.value = assignments.value.map((entry) =>
    entry.id === assignment.id ? { ...entry, ownerId: nextOwner } : entry,
  )
  // Show the assignment under its new owner, then return focus to it there:
  // the Edit button that opened the editor left with the old owner's list.
  if (!expandedRowIds.value.includes(nextOwner)) {
    expandedRowIds.value = [...expandedRowIds.value, nextOwner]
  }
  status.value = `${assignment.title} moved from ${ownerName(assignment.ownerId)} to ${ownerName(nextOwner)}.`
  focusAfterClose.value = assignment.id
  saving.value = false
  await nextTick()
  editorOpen.value = false
}

function editorReturnTarget(): HTMLElement | null {
  const id = focusAfterClose.value
  if (!id) return null
  return (
    root.value?.querySelector<HTMLElement>(`[data-assignment-id="${id}"]`) ??
    null
  )
}
</script>

<template>
  <section ref="root" class="workload" aria-labelledby="workload-title">
    <div class="workload__header">
      <div class="workload__intro">
        <h2 id="workload-title" class="workload__title">Team workload</h2>
        <p class="workload__lead">
          Known hours against availability for {{ period.label }}.
        </p>
      </div>
      <GhostSegmentedControl
        v-model="periodId"
        size="sm"
        aria-label="Planning period"
      >
        <GhostSegmentedControlItem
          v-for="entry in periods"
          :key="entry.id"
          :value="entry.id"
        >
          {{ entry.label }}
        </GhostSegmentedControlItem>
      </GhostSegmentedControl>
    </div>

    <GhostDataTable
      v-model:expanded-row-ids="expandedRowIds"
      :data="rows"
      :columns="columns"
      :get-row-id="(row) => row.id"
      enable-row-expansion
      size="sm"
      variant="card"
      aria-label="Workload by owner"
    >
      <GhostDataTablePreset
        :columns="columns"
        :show-global-filter="false"
        :row-expansion-label="
          (rowId) => `Show assignments for ${ownerName(rowId)}`
        "
        expansion-header-label="Assignments"
        contain-horizontal
        scroll-label="Workload table"
      >
        <template #known="{ value }">
          <span class="workload__number">{{ hours(value) }}</span>
        </template>
        <template #unestimated="{ value }">
          {{ value === 0 ? 'None' : `${String(value)} unestimated` }}
        </template>
        <template #available="{ value }">
          <span class="workload__number">
            {{ value === null ? '—' : hours(value) }}
          </span>
        </template>
        <template #capacity="{ value }">
          <GhostBadge v-if="value" :tone="value.tone" size="sm">
            {{ value.label }}
          </GhostBadge>
        </template>
        <template #detail="{ row }">
          <ul
            v-if="row.assignments.length"
            class="workload-detail"
            :aria-label="`${row.owner}, ${period.label}`"
          >
            <li
              v-for="assignment in row.assignments"
              :key="assignment.id"
              class="workload-detail__item"
            >
              <span class="workload-detail__title">{{ assignment.title }}</span>
              <span
                v-if="assignment.estimate !== null"
                class="workload__number"
              >
                {{ hours(assignment.estimate) }}
              </span>
              <GhostBadge v-else variant="outline" size="sm">
                Not estimated
              </GhostBadge>
              <GhostButton
                size="sm"
                variant="outline"
                tone="neutral"
                :data-assignment-id="assignment.id"
                :aria-label="`Edit ${assignment.title}`"
                @click="openEditor(assignment)"
              >
                Edit
              </GhostButton>
            </li>
          </ul>
          <span v-else>No assignments in {{ period.label }}.</span>
        </template>
      </GhostDataTablePreset>
    </GhostDataTable>

    <p class="workload__status" role="status">{{ status }}</p>

    <GhostDialog :open="editorOpen" @update:open="setEditorOpen">
      <GhostDialogOverlay />
      <GhostDialogContent :return-focus="editorReturnTarget">
        <div class="workload-editor__header">
          <GhostDialogTitle>Edit assignment</GhostDialogTitle>
          <GhostDialogDescription v-if="editing">
            {{ editing.title }},
            {{
              editing.estimate === null
                ? 'not estimated'
                : hours(editing.estimate)
            }}, {{ period.label }}. Totals update once the change is saved.
          </GhostDialogDescription>
        </div>
        <form class="workload-editor__form" @submit.prevent="confirmEdit">
          <span :id="ownerLabelId" class="workload-editor__label">Owner</span>
          <GhostRadioGroup
            v-model="draftOwner"
            name="owner"
            :aria-labelledby="ownerLabelId"
            :disabled="saving"
          >
            <label
              v-for="owner in owners"
              :key="owner.id"
              class="workload-editor__option"
            >
              <GhostRadioGroupItem :value="owner.id" />
              {{ owner.name }}
            </label>
          </GhostRadioGroup>
          <div class="workload-editor__actions">
            <GhostDialogClose
              :as="GhostButton"
              variant="soft"
              tone="neutral"
              :disabled="saving"
            >
              Cancel
            </GhostDialogClose>
            <GhostButton type="submit" :loading="saving">Save</GhostButton>
          </div>
        </form>
      </GhostDialogContent>
    </GhostDialog>
  </section>
</template>

<style scoped>
.workload {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

.workload__header {
  align-items: end;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-md);
  justify-content: space-between;
}

.workload__intro {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

/* Native text picks up docs prose styles, so each element resets its own. */
.workload__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.workload__lead,
.workload__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

/* Tabular figures keep hour totals aligned down each column. */
.workload__number {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Hours in the table end on one line, under their headings. */
.workload :deep(th:is([data-column-id='known'], [data-column-id='available'])),
.workload :deep(td > .workload__number) {
  text-align: end;
}

.workload :deep(td > .workload__number) {
  display: block;
}

.workload-detail {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.workload-detail__item {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  margin: 0;
}

.workload-detail__title {
  flex: 1 1 10rem;
  min-inline-size: 0;
}

.workload-editor__header {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

.workload-editor__form {
  display: grid;
  gap: var(--ghost-space-stack-md);
  margin: 0;
}

.workload-editor__label {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
}

.workload-editor__option {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.workload-editor__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}
</style>
