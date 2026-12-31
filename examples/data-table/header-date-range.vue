<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import {
  CalendarDate,
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInputGroup,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
  defineDataTableColumns,
  type DataTableColumnFilter,
  type GhostDataTableThemedExposed,
  type GhostDatePickerError,
  type GhostDatePickerValue,
} from '@ghostvue/themes'

interface Invoice {
  id: string
  customer: string
  /** ISO date, so plain string comparison is chronological. */
  issued: string
  /** US dollars. */
  amount: number
}

/**
 * The committed column-filter value. Either bound may be open (`null`), and
 * both are inclusive ISO dates. Clearing both commits `undefined` instead.
 */
interface IssuedRange {
  from: string | null
  to: string | null
}

// Filter values are `unknown` to the table, so the predicate checks the shape
// it was given instead of asserting it.
function isIssuedRange(value: unknown): value is IssuedRange {
  if (typeof value !== 'object' || value === null) return false
  if (!('from' in value) || !('to' in value)) return false
  const bound = (part: unknown) => part === null || typeof part === 'string'
  return bound(value.from) && bound(value.to)
}

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('id', { header: 'Invoice' }),
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('issued', {
    header: 'Issued',
    // Replaces the default text matcher for this column only. Both bounds are
    // inclusive, so a range that starts and ends on one day keeps that day.
    filterFn: (row, _columnId, value) => {
      if (!isIssuedRange(value)) return true
      return (
        (value.from === null || row.issued >= value.from) &&
        (value.to === null || row.issued <= value.to)
      )
    },
  }),
  helper.accessorKey('amount', { header: 'Amount' }),
]

// The complete source rows. The table filters them locally; the app never
// slices or copies them to apply a range.
const invoices: readonly Invoice[] = [
  {
    id: 'INV-2058',
    customer: 'Juniper Health',
    issued: '2026-12-07',
    amount: 645.75,
  },
  {
    id: 'INV-2057',
    customer: 'Orbit Analytics',
    issued: '2026-12-01',
    amount: 4200,
  },
  {
    id: 'INV-2056',
    customer: 'Lumen Works',
    issued: '2026-11-24',
    amount: 1260,
  },
  {
    id: 'INV-2055',
    customer: 'Summit Supply',
    issued: '2026-11-20',
    amount: 2140,
  },
  {
    id: 'INV-2054',
    customer: 'Harbor & Co.',
    issued: '2026-11-14',
    amount: 980.5,
  },
  {
    id: 'INV-2053',
    customer: 'Canopy Digital',
    issued: '2026-11-14',
    amount: 1560,
  },
  {
    id: 'INV-2052',
    customer: 'Fieldwork Labs',
    issued: '2026-11-09',
    amount: 3725,
  },
  {
    id: 'INV-2051',
    customer: 'Northstar Studio',
    issued: '2026-11-03',
    amount: 2480,
  },
]

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
// Issue dates are calendar days, so format them in UTC to avoid a shift.
const issuedDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
function formatDay(iso: string): string {
  return issuedDate.format(new Date(iso))
}

// A fixed "today" keeps the calendar's opening month stable on server and
// client; pass the real date in an app.
const today = new CalendarDate(2026, 12, 8)

// Drafts belong to the controls. Editing them changes nothing until Apply.
const draftFrom = shallowRef<GhostDatePickerValue>(null)
const draftTo = shallowRef<GhostDatePickerValue>(null)
const columnFilters = ref<DataTableColumnFilter[]>([])
const table =
  useTemplateRef<GhostDataTableThemedExposed<Invoice>>('invoiceTable')

function isoDay(value: GhostDatePickerValue): string | null {
  return value instanceof CalendarDate ? value.toString() : null
}

const draftRange = computed((): IssuedRange => ({
  from: isoDay(draftFrom.value),
  to: isoDay(draftTo.value),
}))

// An inverted range would silently match nothing, so Apply stays off and says why.
const rangeInverted = computed(() => {
  const { from, to } = draftRange.value
  return from !== null && to !== null && from > to
})

const appliedRange = computed(() => {
  const value = columnFilters.value.find(
    (filter) => filter.id === 'issued',
  )?.value
  return isIssuedRange(value) ? value : undefined
})

const appliedLabel = computed(() => {
  const { from = null, to = null } = appliedRange.value ?? {}
  if (from !== null && to !== null) {
    return from === to
      ? formatDay(from)
      : `${formatDay(from)} to ${formatDay(to)}`
  }
  if (from !== null) return `on or after ${formatDay(from)}`
  return to === null ? undefined : `on or before ${formatDay(to)}`
})

const open = ref(false)

function pickerDay(iso: string | null | undefined): CalendarDate | null {
  const [year = 0, month = 0, day = 0] = (iso ?? '').split('-').map(Number)
  return year ? new CalendarDate(year, month, day) : null
}

// The popover always opens with the applied range. A draft that was left with
// Escape is gone, as the header still shows what the rows are filtered by.
watch(open, (isOpen) => {
  if (!isOpen) return
  draftFrom.value = pickerDay(appliedRange.value?.from)
  draftTo.value = pickerDay(appliedRange.value?.to)
})

/**
 * The parts of each picker's root slot the actions read. A picker reports
 * typed text it has not committed as `pending`, and text it rejected (such as
 * 2026-02-30) as `errors`; either way its `v-model` still holds the last valid
 * date, so applying it would not match what the field shows.
 */
interface DraftPicker {
  pending: boolean
  errors: readonly GhostDatePickerError[]
}

function hasUnusableText(...pickers: DraftPicker[]): boolean {
  return pickers.some((picker) => picker.errors.length > 0)
}

function commitRange(range: IssuedRange): void {
  const { from, to } = range
  // `undefined` removes the filter, so every original row comes back.
  // `setColumnFilter` writes `columnFilters`. It emits `stateChange` only
  // with `manualFiltering`, so this local example filters in the browser.
  table.value?.setColumnFilter(
    'issued',
    from === null && to === null ? undefined : { from, to },
  )
}

/** Committed state that Apply cannot use: rejected text or an inverted range. */
function applyBlocked(from: DraftPicker, to: DraftPicker): boolean {
  return rangeInverted.value || hasUnusableText(from, to)
}

function applyRange(from: DraftPicker, to: DraftPicker): void {
  // Leaving a field commits valid text or records an error, and Vue re-renders
  // before the click or Enter reaches Apply, so this reads the settled state.
  // Text still pending or rejected here is not what `v-model` holds.
  if (from.pending || to.pending || applyBlocked(from, to)) return
  commitRange(draftRange.value)
  // Focus goes back to the filter button, also when no row matches.
  open.value = false
}

function clearRange(): void {
  commitRange({ from: null, to: null })
  open.value = false
}
</script>

<template>
  <GhostDataTable
    ref="invoiceTable"
    v-model:column-filters="columnFilters"
    class="invoices"
    :data="invoices"
    :columns="columns"
    :get-row-id="(row) => row.id"
    size="sm"
    variant="card"
    aria-label="Invoices with a date filter"
  >
    <GhostDataTablePreset
      :columns="columns"
      :header-controls="['issued']"
      :layout-slots="['footer']"
      :show-global-filter="false"
      contain-horizontal
      scroll-label="Invoices table"
      empty-title="No invoices issued in this range"
      :empty-heading-level="2"
    >
      <template #headerControl="{ label, disabled }">
        <GhostPopover v-model:open="open">
          <!--
            The name starts with the column and ends with the applied range, so
            the heading says which filter it opens and that it is on.
          -->
          <GhostPopoverTrigger
            :as="GhostButton"
            :aria-label="
              appliedLabel
                ? `Filter ${label}, ${appliedLabel}`
                : `Filter ${label}`
            "
            :disabled="disabled"
            :tone="appliedLabel ? 'accent' : 'neutral'"
            :variant="appliedLabel ? 'soft' : 'ghost'"
            icon-only
            size="sm"
          >
            <svg
              data-part="icon"
              aria-hidden="true"
              viewBox="0 0 16 16"
              width="16"
              height="16"
            >
              <path
                d="M2.5 4h11M4.5 8h7M6.5 12h3"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
              />
            </svg>
          </GhostPopoverTrigger>
          <!-- In a portal, so the table's scroll container cannot clip it. -->
          <GhostPopoverContent
            :aria-label="`Filter ${label}`"
            placement="bottom-end"
            portal
          >
            <div class="issued-range">
              <!--
                The pickers are renderless, so nesting adds no markup. It puts
                both pickers' slot state (pending text, errors) in scope for
                Apply; each field still binds to its own picker.
              -->
              <GhostDatePicker
                v-slot="fromPicker"
                v-model="draftFrom"
                :today="today"
              >
                <GhostField>
                  <GhostFieldLabel>Issued from</GhostFieldLabel>
                  <GhostFieldControl v-slot="field">
                    <GhostInputGroup v-slot="control" v-bind="field">
                      <GhostDatePickerInput v-bind="control" />
                      <GhostDatePickerTrigger aria-label="Choose start date" />
                    </GhostInputGroup>
                  </GhostFieldControl>
                </GhostField>
                <GhostDatePickerContent />
                <GhostDatePicker
                  v-slot="toPicker"
                  v-model="draftTo"
                  :today="today"
                >
                  <GhostField>
                    <GhostFieldLabel>Issued to</GhostFieldLabel>
                    <GhostFieldControl v-slot="field">
                      <GhostInputGroup v-slot="control" v-bind="field">
                        <GhostDatePickerInput v-bind="control" />
                        <GhostDatePickerTrigger aria-label="Choose end date" />
                      </GhostInputGroup>
                    </GhostFieldControl>
                  </GhostField>
                  <GhostDatePickerContent />
                  <!--
                    Apply uses aria-disabled, not disabled, so it stays in the
                    Tab order. A field's error clears only when its corrected
                    text is committed on blur, as focus moves to Apply.
                  -->
                  <div class="issued-range__actions">
                    <GhostButton
                      :aria-disabled="
                        applyBlocked(fromPicker, toPicker) ? 'true' : undefined
                      "
                      :aria-describedby="
                        applyBlocked(fromPicker, toPicker)
                          ? 'issued-range-error'
                          : undefined
                      "
                      @click="applyRange(fromPicker, toPicker)"
                    >
                      Apply
                    </GhostButton>
                    <GhostButton
                      tone="neutral"
                      variant="ghost"
                      @click="clearRange"
                    >
                      Clear dates
                    </GhostButton>
                  </div>
                  <span
                    v-if="hasUnusableText(fromPicker, toPicker)"
                    id="issued-range-error"
                    class="issued-range__error"
                  >
                    Enter valid dates as YYYY-MM-DD, or clear them.
                  </span>
                  <span
                    v-else-if="rangeInverted"
                    id="issued-range-error"
                    class="issued-range__error"
                  >
                    Choose a start date on or before the end date.
                  </span>
                </GhostDatePicker>
              </GhostDatePicker>
            </div>
          </GhostPopoverContent>
        </GhostPopover>
      </template>
      <template #issued="{ value }">
        <time :datetime="value">{{ formatDay(value) }}</time>
      </template>
      <template #id="{ value }">
        <span class="invoice-id">{{ value }}</span>
      </template>
      <template #amount="{ value }">
        <span class="invoice-amount">{{ currency.format(value) }}</span>
      </template>
      <template #footer="{ rowCount }">
        <!-- Announces each committed range, not every draft edit. -->
        <span role="status">
          {{ rowCount }} {{ rowCount === 1 ? 'invoice' : 'invoices' }},
          {{ appliedLabel ? `issued ${appliedLabel}` : 'all issue dates' }}
        </span>
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
</template>

<style scoped>
.issued-range {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  /* Never wider than a phone, also when its text is enlarged. */
  inline-size: min(15rem, 100vw - 5rem);
}

.issued-range__error {
  color: var(--ghost-status-danger-fg);
  font-size: var(--ghost-type-size-sm);
}

.issued-range__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--ghost-space-gap-xs);
}

/* Amounts end on one line, under their heading, so sizes compare at a glance. */
.invoice-amount {
  display: block;
  text-align: end;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.invoices :deep(th[data-column-id='amount']) {
  text-align: end;
}

.invoices :deep(th[data-column-id='amount'] > button) {
  justify-content: flex-end;
}

/* An invoice number never breaks at its hyphen. */
.invoice-id {
  white-space: nowrap;
}
</style>
