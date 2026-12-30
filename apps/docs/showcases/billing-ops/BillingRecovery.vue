<script setup lang="ts">
import {
  computed,
  onMounted,
  reactive,
  ref,
  shallowRef,
  useId,
  useTemplateRef,
} from 'vue'
import {
  GhostBadge,
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  GhostDialog,
  GhostInlineAlert,
  GhostPagination,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostSwitch,
  defineDataTableColumns,
  useGhostDataTableServerRequest,
  useGhostToast,
  type DataTableSelection,
  type DataTableStateChangePayload,
  type GhostDataTableThemedExposed,
} from '@ghostvue/themes'

import {
  createBillingServer,
  type NextChange,
  type ServerInvoice,
  type ServerInvoiceStatus,
} from './billing-server'
import { problemFor, type ChangeProblem } from './change-problem'
import InvoiceEmailDialogContent from './InvoiceEmailDialogContent.vue'

const nextChangeLabels: Record<NextChange, string> = {
  succeeds: 'Succeeds',
  fails: 'Fails once',
  conflicts: 'A colleague gets there first',
  refused: 'My permission is taken away',
}

const server = createBillingServer()
const { conditions, log } = server
const { toast, toasts, update, dismiss } = useGhostToast()
const prefix = useId()
const number = new Intl.NumberFormat('en-US')

function invoiceCount(count: number): string {
  return `${number.format(count)} ${count === 1 ? 'invoice' : 'invoices'}`
}

/* ------------------------------------------------------------------ Table */

const helper = defineDataTableColumns<ServerInvoice>()
const columns = [
  helper.accessorKey('id', { header: 'Invoice', enableSorting: false }),
  helper.accessorKey('customer', { header: 'Customer', enableSorting: false }),
  helper.accessorKey('email', {
    header: 'Billing email',
    enableSorting: false,
  }),
  helper.accessorKey('remindersPaused', {
    header: 'Reminders',
    enableSorting: false,
  }),
]

const table =
  useTemplateRef<GhostDataTableThemedExposed<ServerInvoice>>('invoiceTable')
const section = useTemplateRef<HTMLElement>('section')
const request = useGhostDataTableServerRequest()
const rows = shallowRef<ServerInvoice[]>([])
const total = ref(0)
const loading = ref(true)
/** The last page did not arrive. The rows on screen are from before it. */
const loadFailed = ref(false)
const status = ref<ServerInvoiceStatus>('Unpaid')
/** The status that the rows and the total on screen were loaded for. */
const loadedStatus = ref<ServerInvoiceStatus>('Unpaid')
const selection = ref<DataTableSelection>({ mode: 'ids', ids: [] })

function statusOf(
  filters: readonly { id: string; value: unknown }[],
): ServerInvoiceStatus {
  const value = filters.find((filter) => filter.id === 'status')?.value
  return value === 'Disputed' ? 'Disputed' : 'Unpaid'
}

async function loadPage({
  requestId,
  query,
}: DataTableStateChangePayload): Promise<void> {
  request.begin(requestId)
  loading.value = true
  const requested = statusOf(query.columnFilters)
  const page = await server
    .list({ status: requested, ...query.pagination })
    .catch(() => undefined)
  // An answer to an older question must not replace a newer one.
  if (!request.isLatest(requestId)) return
  loading.value = false
  loadFailed.value = !page
  if (!page) return
  // "Try again" goes away now. Its focus moves to the filter of these rows.
  if (document.activeElement?.matches('[data-load-again]'))
    section.value
      ?.querySelector<HTMLElement>('[aria-pressed="true"]')
      ?.focus({ preventScroll: true })
  rows.value = page.rows
  total.value = page.total
  loadedStatus.value = requested
}

/** What the rows on screen are, for the line under the table. */
const listStatus = computed(() => {
  if (loading.value) return `Loading ${status.value.toLowerCase()} invoices…`
  const loaded = loadedStatus.value.toLowerCase()
  if (!loadFailed.value)
    return `${number.format(total.value)} ${loaded} ${total.value === 1 ? 'invoice' : 'invoices'}`
  return rows.value.length > 0
    ? `The server did not respond. Still showing ${loaded} invoices from before.`
    : 'The server did not respond.'
})

onMounted(() => {
  table.value?.retry()
})

function changeStatus(next: unknown): void {
  if (next !== 'Unpaid' && next !== 'Disputed') return
  status.value = next
  pauseProblem.value = undefined
  table.value?.setColumnFilter('status', next)
}

/* ------------------------------------------------------------ Bulk action */

const pausing = ref(false)
const pauseProblem = ref<ChangeProblem>()

function deselect(ids: readonly string[]): void {
  const now = selection.value
  if (now.mode !== 'ids') return
  const gone = new Set<string | number>(ids)
  selection.value = {
    mode: 'ids',
    ids: now.ids.filter((id) => !gone.has(id)),
  }
}

/** Drops what was sent and keeps anything selected since. */
function clearSent(sent: DataTableSelection): void {
  if (sent.mode === 'ids') deselect(sent.ids.map(String))
  else if (JSON.stringify(selection.value) === JSON.stringify(sent))
    table.value?.resetRowSelection()
}

async function pauseReminders(
  sent: DataTableSelection,
  expectedCount: number,
): Promise<void> {
  // While a page loads, the total on screen answers the previous filter.
  if (pausing.value || loading.value) return
  pausing.value = true
  pauseProblem.value = undefined
  const result = await server.pauseReminders(
    sent.mode === 'ids'
      ? { ids: sent.ids.map(String) }
      : {
          status: statusOf(sent.query.columnFilters),
          excludedIds: sent.excludedIds.map(String),
          expectedCount,
        },
  )
  pausing.value = false
  if (result.ok) {
    clearSent(sent)
    offerUndo(
      `Reminders paused for ${invoiceCount(result.value)}`,
      result.undoToken,
    )
  } else {
    // The selection stays, so the same button tries again. Invoices that are
    // gone have no checkbox left to clear, so they leave it here.
    const missing = result.reason === 'conflict' ? result.missingIds : undefined
    if (missing) deselect(missing)
    pauseProblem.value = problemFor(
      result,
      missing
        ? `Nothing was changed. ${invoiceCount(missing.length)} you selected ${missing.length === 1 ? 'was settled and is' : 'were settled and are'} no longer selected. Check the rest, then try again.`
        : 'Nothing was changed, because the list no longer matches what you selected. Check the new total, then try again.',
    )
    if (result.reason !== 'conflict') return
  }
  table.value?.retry()
}

/* ------------------------------------------------------------ Email dialog */

const editing = shallowRef<ServerInvoice>()
const dialogOpen = ref(false)
const saving = ref(false)
const saveProblem = ref<ChangeProblem>()
/** Unsaved emails by invoice, so closing the dialog does not lose one. */
const drafts = reactive(new Map<string, string>())

const draft = computed({
  get: () => drafts.get(editing.value?.id ?? '') ?? editing.value?.email ?? '',
  set: (email) => {
    if (editing.value) drafts.set(editing.value.id, email)
  },
})

function editEmail(invoice: ServerInvoice): void {
  editing.value = invoice
  saveProblem.value = undefined
  dialogOpen.value = true
}

function setDialogOpen(open: boolean): void {
  // The answer is shown in the dialog, so it stays until the answer is here.
  if (!saving.value) dialogOpen.value = open
}

function editButton(): HTMLElement | null {
  return (
    section.value?.querySelector<HTMLElement>(
      `[data-edit-email="${editing.value?.id ?? ''}"]`,
    ) ?? null
  )
}

async function saveEmail(): Promise<void> {
  const invoice = editing.value
  if (!invoice || saving.value) return
  saving.value = true
  const result = await server.saveEmail(
    invoice.id,
    draft.value.trim(),
    invoice.version,
  )
  saving.value = false
  if (result.ok) {
    editing.value = result.value
    drafts.delete(invoice.id)
    showInvoice(result.value)
    dialogOpen.value = false
    offerUndo(`Billing email changed for ${invoice.id}`, result.undoToken)
    return
  }
  const current = result.reason === 'conflict' ? result.current : undefined
  if (current) {
    // Keep what was typed. The next try replaces the version named here.
    drafts.set(invoice.id, draft.value)
    showInvoice(current)
    editing.value = current
  }
  saveProblem.value = problemFor(
    result,
    `The billing email is now ${current?.email ?? 'different'}. Try again to replace it with yours.`,
  )
}

/** Updates one row in place, so the page and its focus stay as they are. */
function showInvoice(invoice: ServerInvoice): void {
  rows.value = rows.value.map((row) => (row.id === invoice.id ? invoice : row))
}

/* -------------------------------------------------------------------- Undo */

let undoToast: string | undefined
let undoing = false

/** Offers Undo for the last change only, in place of the offer before it. */
function offerUndo(title: string, token: string): void {
  if (undoToast) dismiss(undoToast)
  undoToast = `undo-${token}`
  toast({
    id: undoToast,
    title,
    action: {
      label: 'Undo',
      onClick: () => {
        void undo(token)
      },
    },
  })
}

async function undo(token: string): Promise<void> {
  if (undoing) return
  undoing = true
  const id = `undo-${token}`
  const result = await server.undo(token)
  undoing = false
  if (!result.ok && result.reason !== 'conflict') {
    const { title, message } = problemFor(result, '')
    const failure = {
      id,
      title: 'Not undone',
      description: `${title}. ${message}`,
      type: 'error',
      action: {
        label: 'Try undo again',
        onClick: () => {
          void undo(token)
        },
      },
    } as const
    // Updated in place, the toast keeps focus on its button for the next try.
    // It is gone if it was closed, or a newer change replaced it, meanwhile.
    if (toasts.value.some((entry) => entry.id === id))
      update(id, { ...failure, announceUpdate: true })
    else toast(failure)
    return
  }
  dismiss(id)
  toast(
    result.ok
      ? { title: `Undone for ${invoiceCount(result.value)}`, type: 'success' }
      : {
          title: 'Not undone',
          description:
            'Someone changed it since. Their change was kept, and the table shows it.',
          type: 'warning',
        },
  )
  table.value?.retry()
}
</script>

<template>
  <section
    ref="section"
    class="billing-recovery"
    :aria-labelledby="`${prefix}-title`"
  >
    <header>
      <h2 :id="`${prefix}-title`">When the server says no</h2>
      <p>
        Choose what goes wrong, then use the table. Selections, drafts and
        keyboard focus stay where they were.
      </p>
    </header>

    <div
      class="billing-recovery__conditions"
      role="group"
      aria-label="What goes wrong"
    >
      <div class="billing-recovery__select">
        <span :id="`${prefix}-next`">Next change</span>
        <GhostSelect v-model="conditions.nextChange">
          <GhostSelectTrigger :aria-labelledby="`${prefix}-next`">
            <GhostSelectValue />
          </GhostSelectTrigger>
          <GhostSelectContent placement="bottom-start" :offset="6">
            <GhostSelectOption
              v-for="(label, value) in nextChangeLabels"
              :key="value"
              :value="value"
              >{{ label }}</GhostSelectOption
            >
          </GhostSelectContent>
        </GhostSelect>
      </div>
      <div class="billing-recovery__switch">
        <GhostSwitch :id="`${prefix}-hold`" v-model="conditions.hold" />
        <label :for="`${prefix}-hold`">Hold server answers</label>
      </div>
      <div class="billing-recovery__switch">
        <GhostSwitch
          :id="`${prefix}-permission`"
          :model-value="!conditions.viewOnly"
          @update:model-value="conditions.viewOnly = !$event"
        />
        <label :for="`${prefix}-permission`">I can edit invoices</label>
      </div>
    </div>

    <GhostSegmentedControl
      :model-value="status"
      size="sm"
      aria-label="Invoices from the server"
      @update:model-value="changeStatus"
    >
      <GhostSegmentedControlItem value="Unpaid"
        >Unpaid</GhostSegmentedControlItem
      >
      <GhostSegmentedControlItem value="Disputed"
        >Disputed</GhostSegmentedControlItem
      >
    </GhostSegmentedControl>

    <GhostInlineAlert
      v-if="pauseProblem"
      tone="danger"
      variant="outline"
      announce="alert"
    >
      <template #title>{{ pauseProblem.title }}</template>
      <template #message>{{ pauseProblem.message }}</template>
    </GhostInlineAlert>

    <GhostDataTable
      ref="invoiceTable"
      v-model:selection="selection"
      :data="rows"
      :columns="columns"
      :get-row-id="(row) => row.id"
      :row-count="total"
      :default-pagination="{ pageIndex: 1, pageSize: 5 }"
      :default-column-filters="[{ id: 'status', value: 'Unpaid' }]"
      :loading="loading"
      manual-pagination
      manual-filtering
      manual-sorting
      enable-row-selection
      enable-query-selection
      size="sm"
      variant="card"
      aria-label="Invoice reminders"
      @state-change="loadPage"
    >
      <GhostDataTablePreset
        :columns="columns"
        :layout-slots="['bulkActions', 'footer']"
        :show-global-filter="false"
        contain-horizontal
        scroll-label="Invoice reminders table"
        :empty-title="loadFailed ? 'Invoices did not load' : 'No invoices'"
        :empty-heading-level="3"
        select-all-label="Select all invoices on this page"
        :row-selection-label="(rowId) => `Select invoice ${String(rowId)}`"
      >
        <template
          #bulkActions="{
            selection: current,
            selectedCount,
            canSelectAllMatching,
            selectAllMatching,
            clearSelection,
          }"
        >
          <span>{{ number.format(selectedCount) }} selected</span>
          <GhostButton
            size="sm"
            :loading="pausing || loading"
            @click="pauseReminders(current, selectedCount)"
            >Pause reminders</GhostButton
          >
          <GhostButton
            size="sm"
            tone="neutral"
            variant="outline"
            :loading="loading"
            @click="
              current.mode === 'ids' && canSelectAllMatching
                ? selectAllMatching()
                : clearSelection()
            "
          >
            {{
              current.mode === 'ids' && canSelectAllMatching
                ? `Select all ${number.format(total)} ${loadedStatus.toLowerCase()} invoices`
                : 'Clear selection'
            }}
          </GhostButton>
        </template>
        <template #email="{ row }">
          <span class="billing-recovery__email">
            {{ row.email }}
            <GhostButton
              size="sm"
              variant="ghost"
              :data-edit-email="row.id"
              :aria-label="`Edit the billing email of ${row.id}`"
              @click="editEmail(row)"
              >Edit</GhostButton
            >
          </span>
        </template>
        <template #remindersPaused="{ value }">
          <GhostBadge
            :tone="value ? 'warning' : 'neutral'"
            variant="soft"
            size="sm"
            >{{ value ? 'Paused' : 'On' }}</GhostBadge
          >
        </template>
        <template #footer="{ pagination: page, pageCount, setPageIndex }">
          <span role="status">{{ listStatus }}</span>
          <GhostButton
            v-if="loadFailed"
            size="sm"
            tone="neutral"
            variant="outline"
            data-load-again
            :loading="loading"
            @click="table?.retry()"
            >Try again</GhostButton
          >
          <GhostPagination
            size="sm"
            :model-value="page.pageIndex"
            :page-count="pageCount"
            aria-label="Invoice reminders pages"
            @update:model-value="setPageIndex"
          />
        </template>
      </GhostDataTablePreset>
    </GhostDataTable>

    <div class="billing-recovery__log">
      <h3 :id="`${prefix}-log`">What the server received</h3>
      <ol :aria-labelledby="`${prefix}-log`">
        <li v-for="entry in log.slice(0, 5)" :key="entry.id">
          <span>{{ entry.request }}</span>
          <span>{{ entry.outcome }}</span>
        </li>
      </ol>
    </div>

    <GhostDialog :open="dialogOpen" @update:open="setDialogOpen">
      <InvoiceEmailDialogContent
        v-if="editing"
        v-model:email="draft"
        :invoice="editing"
        :problem="saveProblem"
        :saving="saving"
        :return-focus="editButton"
        @save="saveEmail"
      />
    </GhostDialog>
  </section>
</template>

<style scoped>
.billing-recovery {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: minmax(0, 1fr);
  justify-items: start;
  margin-block-start: calc(2 * var(--ghost-space-inset-lg));
}

.billing-recovery > .ghost-data-table,
.billing-recovery__conditions,
.billing-recovery__log {
  justify-self: stretch;
  min-inline-size: 0;
}

.billing-recovery h2 {
  font-size: 1.25rem;
  font-weight: 650;
}

.billing-recovery header p {
  margin: var(--ghost-space-gap-xs) 0 0;
  color: var(--ghost-text-muted);
  max-inline-size: 60ch;
}

.billing-recovery__conditions,
.billing-recovery :deep([data-part='bulk-actions']),
.billing-recovery :deep([data-part='footer']) {
  font-size: var(--ghost-type-size-sm);
}

.billing-recovery :deep([data-part='footer']) {
  justify-content: space-between;
}

.billing-recovery__conditions {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--ghost-space-gap-md);
}

.billing-recovery__select {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  min-inline-size: min(100%, 16rem);
}

.billing-recovery__switch {
  display: flex;
  align-items: center;
  gap: var(--ghost-space-gap-xs);
  min-block-size: var(--ghost-control-size-md-min);
}

.billing-recovery__email {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ghost-space-gap-sm);
}

.billing-recovery__log h3 {
  font-size: var(--ghost-type-size-sm);
  font-weight: 650;
}

.billing-recovery__log ol {
  margin: var(--ghost-space-gap-xs) 0 0;
  padding: 0;
  list-style: none;
}

.billing-recovery__log li {
  display: flex;
  justify-content: space-between;
  gap: var(--ghost-space-gap-md);
  margin: 0;
  padding-block: var(--ghost-space-gap-xs);
  border-block-start: var(--ghost-border-hairline-width) solid
    var(--ghost-border-default);
  font-size: var(--ghost-type-size-sm);
}

.billing-recovery__log li > :last-child {
  flex: none;
  color: var(--ghost-text-muted);
}
</style>
