---
schemaVersion: 1.0.0
component: GhostDataTable
components:
  - GhostDataTable
  - GhostDataTableTable
  - GhostDataTablePreset
  - GhostDataTableColumnResizer
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: '@zprue743 approved the headless spec in PR #272 and the themed addendum in PR #374 (merge 5fd3fd46). On 2026-11-29 @zprue743 approved Q1–Q5 for the 0.3.0 multi-sort addendum in chat, recorded in #585. On 2026-12-01 zprue743 approved the recommended Q1–Q3 options for the header filter-control amendment in chat, with no target release yet. On 2026-12-03 zprue743 approved the empty-state layout slots amendment (`emptyDescription`, `emptyActions`) in PR review. On 2026-12-01 zprue743 decided to keep the preset toolbar slots and the 1-based `pageIndex` as specified (see Naming decisions kept before 1.0). On 2026-12-04 zprue743 approved the query-wide server selection amendment with the proposed option for each of QS1–QS10, recorded in PR #771: https://github.com/zprue743/ghostvue/pull/771; design approval only, no target release yet. On 2026-12-16 zprue743 approved the default expand mark amendment as written, including the `data-part="expand-glyph"` hook and the opt-in `#expandIndicator` preset layout slot; the text merged in PR #754: https://github.com/zprue743/ghostvue/pull/754, and the approval is recorded in PR #882: https://github.com/zprue743/ghostvue/pull/882. Design approval only; not merge approval of any implementation, and no target release is assigned by this approval. On 2026-12-27 zprue743 approved the report and layout amendment with TR1–TR6 as written, which also assigns 0.10.0 to the header filter-control amendment, recorded in PR #1322: https://github.com/zprue743/ghostvue/pull/1322. Design approval only; not merge approval of any implementation. On 2026-12-30 zprue743 approved the row header column amendment, as written in PR #1437: https://github.com/zprue743/ghostvue/pull/1437. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-data-table.manifest.json
  - packages/vue/manifests/ghost-data-table-preset.manifest.json
  - packages/vue/manifests/ghost-data-table-table.manifest.json
  - packages/themes/manifests/ghost-data-table.manifest.json
  - packages/themes/manifests/ghost-data-table-preset.manifest.json
  - packages/themes/manifests/ghost-data-table-table.manifest.json
  - packages/vue/manifests/ghost-data-table-column-resizer.manifest.json
  - packages/themes/manifests/ghost-data-table-column-resizer.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions:
  - question: 'Promote informational 10k-row bench thresholds to verify gates after CI variance is known.'
    blocking: false
    reviewer: zprue743
---

# GhostDataTable specification

**Status:** Approved for [GHO-35](https://linear.app/ghost-vue/issue/GHO-35).
**Option A** (composable + native `GhostTable`; see
[ADR 0014](../adr/0014-datatable-phase-one-architecture.md), accepted) is the
phase-one architecture. **`specStatus: approved`** was recorded with the first
implementation step ([GHO-233](https://linear.app/ghost-vue/issue/GHO-233)); @zprue743
approved in chat on 2026-11-23; recorded in
[PR #272](https://github.com/zprue743/ghostvue/pull/272).

> **Approved themed `0.1.0` addendum (`#316` / `GHO-249`):** Following the
> `2026-11-25` roadmap review, the single-sort themed wrapper in
> `@ghostvue/themes` and companion `GhostDataTablePreset` layout slots in
> `@ghostvue/vue` are specified in the
> [Themed `GhostDataTable` addendum](#themed-ghostdatatable-addendum) below
> (**decoupled from multi-column sort [#317](https://github.com/zprue743/ghostvue/issues/317)**,
> which stays deferred to `0.3.0`). @zprue743 recorded approval in
> [PR #374](https://github.com/zprue743/ghostvue/pull/374).

> **Approved amendment, for 0.10.0, implemented:** an opt-in header control
> beside the label and sort button of both default renderers is specified in
> the [Header filter-control amendment](#header-filter-control-amendment).

> **Approved amendment, no target release yet:** opt-in query-wide server
> selection (every row matching the committed server filters, minus excluded
> ids) is specified in the
> [Query-wide server selection amendment](#query-wide-server-selection-amendment).

> **Approved amendment, no target release yet:** the themed preset's row
> expand button paints a default chevron in place of the `▸` / `▾` glyph, with
> a `data-part="expand-glyph"` hook and an opt-in `#expandIndicator` layout
> slot, as specified in the
> [Default expand mark amendment](#default-expand-mark-amendment).

> **Amendment (approved 2026-12-25, implemented):** selection and expansion
> pruning also covers rows removed from local `data` in place. See [Selection /
> expansion pruning](#v-model-contracts).

> **Amendment** ([approved
> 2026-12-25](https://github.com/zprue743/ghostvue/pull/1108) by @zprue743,
> implemented): a column that mixes numbers, text and other types gets one
> consistent order, as specified in the
> [Mixed-type sort order amendment](#mixed-type-sort-amendment).

> **Amendment** ([approved
> 2026-12-25](https://github.com/zprue743/ghostvue/pull/1108) by @zprue743):
> virtualization in the themed preset, a column layout helper and `Shift` range
> selection, all opt-in, are specified in the
> [Table additions amendment](#table-additions-amendment), which also lists the
> ideas left on hold. All three are implemented.

> **Amendment** ([approved
> 2026-12-27](https://github.com/zprue743/ghostvue/pull/1322) by @zprue743,
> for 0.10.0): column widths and pins, filter choices with counts, nested rows and a total row.
> All are opt-in and implemented. See the
> [Report and layout amendment](#report-layout-amendment).

> **Amendment (approved 2026-12-30 for 0.12.0, implemented):** a column that names its row. See
> [Row header column](#row-header-amendment).

## Purpose and user problems

`GhostDataTable` is the interactive data grid for application admin surfaces:
sortable columns, filters, pagination, row selection, and expandable detail
rows. It targets teams that already own REST or GraphQL row records and want
Vue-idiomatic composition without surrendering data ownership or adopting a
spreadsheet interaction model. **Product goal (@zprue743):** deliver a DataTable that is
**better than PrimeVue** — stricter typing, explicit server contracts, and
superior default behavior — not a behavioral clone with more markup.

Sighted users get familiar table chrome built on `GhostTable` semantics.
Assistive technology encounters a **native table** with sort buttons, checkbox
selection, and stable header/body relationships—not a roving `grid` with
cell-level tabindex.

Immediate consumers: paged admin lists, selectable bulk-action tables, and
expandable row detail patterns that compose `GhostPagination`, `GhostCheckbox`,
`GhostInput` / `GhostSelect` for filters, and `GhostEmptyState` for zero-result
states.

## Non-goals

Phase one explicitly excludes:

- Row virtualization, frozen columns (now [pins](#column-widths-and-pins)), and scroll-synced footers (separate future
  specs; see [Child work decomposition](#child-work-decomposition)). Phase one
  also excluded sticky headers; opt-in CSS `stickyHeader` on themed
  `GhostDataTable` (`0.1.0`) is specified in the
  [Themed `GhostDataTable` addendum](#themed-ghostdatatable-addendum).
- `role="grid"`, `role="treegrid"`, arrow-key cell navigation, and single-Tab-stop
  roving row focus (deferred grid-navigation spec).
- **Multi-column sort in phase one and `0.1.0`** (deferred to `0.3.0` in
  [#317](https://github.com/zprue743/ghostvue/issues/317); single primary sort
  column only. See the approved
  [Multi-column sort specification (GHO-250)](#multi-column-sort-specification-gho-250-proposed-for-0-3-0)).
- **Themed `GhostDataTable` in phase one** (headless examples and docs shipped
  first; `0.1.0` single-sort `@ghostvue/themes` wrapper and preset layout slots
  are specified in the
  [Themed `GhostDataTable` addendum](#themed-ghostdatatable-addendum) for
  [#316](https://github.com/zprue743/ghostvue/issues/316) /
  [#333](https://github.com/zprue743/ghostvue/issues/333)).
- Resolving a query-wide selection to row ids, authorizing a bulk action,
  or running it. The table records an opt-in query selection
  ([amendment](#query-wide-server-selection-amendment)); the server owns
  membership and execution.
- Column resize/reorder drag handles, grouping, pivoting, aggregation, and
  built-in query builders. Since 0.10.0, columns can be resized with
  [a handle](#column-widths-and-pins), an app can show its groups as
  [nested rows](#nested-rows), and a column can have a [total](#total-row). Dragging to reorder
  stays out, and so do grouping by a column and built-in sums.
- Data fetching, caching, SWR, optimistic updates, and error UI (consumer-owned).
- Built-in filter debouncing (consumer-owned).
- Cloning or deep-watching the consumer `data` array; mutating row objects.
- A shared table engine singleton, global registry, or cross-route table state
  store.

## Public API

### Types (exact contracts)

These types are the phase-one public TypeScript contracts. Names live in
`@ghostvue/vue` (exact export paths chosen at implementation).

```ts
/** Stable primary key for selection, expansion, and reactivity-safe maps */
type DataTableRowId = string | number

type DataTableSortDirection = 'asc' | 'desc' | false

interface DataTableColumnSort {
  id: string
  desc: boolean
}

interface DataTableColumnFilter {
  id: string
  value: unknown
}

interface DataTablePaginationState {
  /** 1-based page index (matches GhostPagination) */
  pageIndex: number
  pageSize: number
}

/** Snapshot of every dimension that can trigger a server refetch */
interface DataTableQueryState {
  sorting: DataTableColumnSort[]
  columnFilters: DataTableColumnFilter[]
  globalFilter: unknown
  pagination: DataTablePaginationState
}

interface DataTableColumnDef<TData> {
  id: string
  header?: string
  accessorKey?: keyof TData & string
  accessorFn?: (row: TData, index: number) => unknown
  /** Headless render hook; Vue accepts VNodeChild from setup render functions */
  /** Render hook: invoke as `cell(context)` — not a Vue component (`<component :is>`) */
  cell?: (context: DataTableCellContext<TData>) => import('vue').VNodeChild
  enableSorting?: boolean
  enableColumnFilter?: boolean
  sortUndefined?: 'first' | 'last' | false
  sortFn?: (rowA: TData, rowB: TData, columnId: string) => number
  filterFn?: (row: TData, columnId: string, filterValue: unknown) => boolean
  meta?: Record<string, unknown>
}

interface DataTableCellContext<TData> {
  row: TData
  rowId: DataTableRowId
  rowIndex: number
  column: DataTableColumnDef<TData>
  /** Runtime value is unknown; use accessorKey for typed access in templates */
  getValue: () => unknown
}

type DataTableGetRowId<TData> = (row: TData, index: number) => DataTableRowId

interface DataTableStateChangePayload {
  /** Monotonic id; pair with useGhostDataTableServerRequest */
  requestId: number
  /** What the user last changed */
  trigger: keyof DataTableQueryState
  /** Full query after reset/coalescence rules; sole source for server fetches */
  query: DataTableQueryState
}
```

**`getValue()` typing policy:** `DataTableCellContext.getValue()` stays **`() =>
unknown`** in generic/shared slots (any column). **Column definitions** should use
**`defineDataTableColumns<TData>()`** so `cell` / column slots receive a typed
**`value`** and **`getValue(): TValue`** for that column.

```ts
/** Factory; no runtime state */
function defineDataTableColumns<TData>(): {
  accessorKey: <K extends keyof TData & string>(
    key: K,
    column: Omit<DataTableColumnDef<TData>, 'accessorKey' | 'id' | 'cell'> & {
      id?: string
      cell?: (
        ctx: Omit<DataTableCellContext<TData>, 'getValue'> & {
          value: TData[K]
          getValue: () => TData[K]
        },
      ) => import('vue').VNodeChild
    },
  ) => DataTableColumnDef<TData>
  accessorFn: <TValue>(
    id: string,
    column: Omit<DataTableColumnDef<TData>, 'accessorFn' | 'id' | 'cell'> & {
      accessorFn: (row: TData, index: number) => TValue
      cell?: (
        ctx: Omit<DataTableCellContext<TData>, 'getValue'> & {
          value: TValue
          getValue: () => TValue
        },
      ) => import('vue').VNodeChild
    },
  ) => DataTableColumnDef<TData>
}
```

**Type-test acceptance (required in CI):** for `accessorKey: 'amount'` on
`Invoice`, inside `cell`, `value.toFixed(2)` compiles, `value.toUpperCase()` is a
type error, and renaming `Invoice.amount` breaks the column; the same three checks
for an `accessorFn` column returning `number`.

Default comparators (when local sorting runs): locale-aware strings, numeric
subtract, `Date#getTime`, `sortUndefined` default `'last'`. They have no order
for `NaN` and invalid dates, so `sortUndefined` places those like `null`.

### Default filtering contract (approved)

Applies when the corresponding `manualFiltering` flag is `false` and the composable
runs local filtering. Approved by @zprue743 (PR #265, fourth review).

| Rule                                 | Default                                                                                                                                                                                                                                                                                                  |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Global filter participation**      | A column participates iff it has an accessor (`accessorKey` or `accessorFn`) and `enableColumnFilter !== false` (default **true** when an accessor exists). Columns with `enableColumnFilter: false` are ignored by the global filter.                                                                   |
| **Global filter match**              | When `globalFilter` is a string, a row matches if **any** participating column’s cell value matches (logical **OR**). **Skip** columns whose value is **`null` or `undefined`** (do not coerce with `String`). Otherwise case-insensitive substring on `String(value)` (`'acme'` matches `'ACME Corp'`). |
| **Global filter non-string**         | Non-string `globalFilter` values use **strict equality** (`===`) against each participating column’s cell value (logical **OR** across columns). **Skip** `null` / `undefined` cell values.                                                                                                              |
| **Clear global filter**              | `undefined`, `null`, or `''` (empty string) means no global filter; all rows pass the global stage.                                                                                                                                                                                                      |
| **Column filter clear**              | A `columnFilters` entry is inactive when `value` is `undefined`, `null`, or `''`. Inactive entries do not constrain rows.                                                                                                                                                                                |
| **Column filter default `filterFn`** | When `filterFn` is omitted and the filter value is a non-empty string: case-insensitive substring on `String(cellValue)` unless `cellValue` is **`null` or `undefined`** (row fails the column filter for that value). Non-string filter values: strict equality; skip `null` / `undefined` cells.       |
| **Pipeline order**                   | Global filter stage, then per-column filters (logical **AND** across active column filters).                                                                                                                                                                                                             |

Required tests when implemented: global case-insensitivity; OR across columns;
AND across column filters; clear sentinels; omitted `filterFn` on a column;
column excluded via `enableColumnFilter: false`; row with **missing** `customer`
does not match global `'un'` (null/undefined skip).

### Manual-processing matrix

| `manualPagination` | `manualSorting` | `manualFiltering` | `data` contents | `rowCount`                  | Composable processing                                     |
| ------------------ | --------------- | ----------------- | --------------- | --------------------------- | --------------------------------------------------------- |
| `false`            | `false`         | `false`           | Full local set  | `filtered.length` (derived) | Global sort → global filter → slice page                  |
| `false`            | `*`             | `*`               | Full local set  | derived                     | Sort/filter per manual flags on full set                  |
| `true`             | `false`         | `false`           | One server page | **required** prop           | **Page-local** sort then page-local filter on `data` only |
| `true`             | `true`          | `false`           | One server page | **required**                | Page-local filter only                                    |
| `true`             | `false`         | `true`            | One server page | **required**                | Page-local sort only                                      |
| `true`             | `true`          | `true`            | One server page | **required**                | No reorder/filter; display `data` as-is                   |

**Row lists:** **`getPrePaginationRowModel()`** is sort + filter on the processing
input (before pagination). **`getRowModel()`** is the paginated slice used for **tbody rendering** only when
local pagination applies (server page: typically the processed page slice).
**Select-all scope** (see below): **local** — `getPrePaginationRowModel()`;
**server** — `getRowModel()`. Example (server page + page-local filter): 25 loaded,
3 visible after filter → body shows 3; select-all toggles those 3; ids on other
pages remain in `selectedRowIds`.

**`pageCount` override:** optional. When omitted, `pageCount = max(1, ceil(rowCount / pageSize))`.
**`pageIndex` clamping** (recorded; see [Decisions recorded](#decisions-recorded-zprue743-pr-265-review)):
after any derived `pageCount` change, if `pagination.pageIndex > pageCount`, set
`pageIndex` to `pageCount`. When **`rowCount === 0`** (query-wide empty, including
server total), **`pageCount` is 1** and effective **`pagination.pageIndex` is 1**
(matches [GhostPagination](/specs/pagination)). When **`rowCount > 0`** but
**`getRowModel()`** is empty after page-local processing, **keep `pageIndex`**
(recorded acceptance: server page 4 + filter → 0 visible rows stays on page 4).

### Props and configuration

Headless `GhostDataTable` / `useGhostDataTable` options:

| Option                  | Type                          | Default  | Contract                                                             |
| ----------------------- | ----------------------------- | -------- | -------------------------------------------------------------------- |
| `data`                  | `readonly TData[]`            | required | Consumer-owned rows. Reference change triggers reset rules.          |
| `columns`               | `DataTableColumnDef<TData>[]` | required | Not mutated by the library.                                          |
| `getRowId`              | `DataTableGetRowId<TData>`    | required | **Required in every build**; no production fallback.                 |
| `manualSorting`         | `boolean`                     | `false`  | When `true`, composable does not sort `data` for server-global sort. |
| `manualFiltering`       | `boolean`                     | `false`  | When `true`, composable does not filter for server-global filter.    |
| `manualPagination`      | `boolean`                     | `false`  | When `true`, `data` is one page; **`rowCount` required**.            |
| `rowCount`              | `number`                      | derived  | Required iff `manualPagination`; total matching query on server.     |
| `pageCount`             | `number`                      | derived  | Optional override; otherwise from `rowCount` and `pageSize`.         |
| `enableRowSelection`    | `boolean`                     | `false`  | When `false`, selection APIs are inert.                              |
| `enableRowExpansion`    | `boolean`                     | `false`  | When `false`, expansion APIs are inert.                              |
| `allowMultipleExpanded` | `boolean`                     | `true`   | When `false`, opening one row collapses others.                      |
| `loading`               | `boolean`                     | `false`  | Sets `aria-busy` on the table region.                                |
| `disabled`              | `boolean`                     | `false`  | Disables sort, selection, expansion.                                 |

Named exports (phase one): `GhostDataTable`, `GhostDataTableTable`,
**`GhostDataTablePreset`**, `useGhostDataTable`, `useGhostDataTableServerRequest`,
`defineDataTableColumns`, interaction helpers (`getDataTableSortButtonProps`, …),
and types above. **`enableMultiSort` is not part of phase one.**

### Default rendering convenience (`GhostDataTablePreset`)

**`GhostDataTableTable`** maps columns to a minimal `GhostTable*` body (example
**(a)**). **`GhostDataTablePreset`** is the **batteries-included headless preset**
for the [#269](https://github.com/zprue743/ghostvue/pull/269) invoice surface:
global search field, selection + expansion columns, sort buttons, empty row, and
detail `<tr>` — wired with the interaction prop helpers and a11y rules below.

| Concern               | Contract                                                                                                                                                                                                                                                                     |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Placement**         | Default child of `GhostDataTable` (same slot as manual composition). Mutually exclusive with a custom `#default` render in one tree (consumer picks preset **or** manual).                                                                                                   |
| **Props**             | `emptyTitle?: string` (maps to `GhostEmptyState` **#title**); `searchLabel?: string`; `selectionHeaderLabel?`, `expansionHeaderLabel?`; `showGlobalFilter?: boolean` (default `true` when any column filterable). Passes through `disabled` / `loading` from parent context. |
| **Slots**             | `#${columnId}` typed cell overrides (same as `GhostDataTableTable`); `#detail="{ row, rowId, rowIndex }"`; `#toolbar` before the table; optional `#search` to replace the default search control.                                                                            |
| **Escape hatches**    | **(1)** `GhostDataTableTable` only — sort/page cells, no selection toolbar. **(2)** Manual `#default` slot + `GhostTable*` (example **(b)**). **(3)** `useGhostDataTable` without `GhostDataTable` for non-table layouts.                                                    |
| **Line-count target** | Feature-equivalent to PrimeVue fixture (**sort, filter, paginate, select, expand**) with **`defineDataTableColumns`** must be **≤ 95 non-blank consumer lines** (PrimeVue baseline in FINDINGS.md). Verified on the spec example below (~**44** non-blank lines).            |

Phase one includes **`GhostDataTableTable`** and **`GhostDataTablePreset`** as
unstyled `@ghostvue/vue` exports (not `@ghostvue/themes`). See the
[Themed `GhostDataTable` addendum](#themed-ghostdatatable-addendum) for the
`0.1.0` preset layout-slot additions (`#toolbarStart`, `#toolbarEnd`,
`#bulkActions`, `#footer`) and `@ghostvue/themes` wrappers (`#316` / `#333`).

### Examples (same invoice table)

Two documented paths share `Invoice` rows and `defineDataTableColumns`:

#### (a) Basic — sort, paginate, custom currency cell

Short on-ramp: no manual `<thead>` / `<tbody>` shell. Consumer adds a currency
format only via the `#amount` slot.

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  GhostDataTable,
  GhostDataTableTable,
  GhostPagination,
  defineDataTableColumns,
} from '@ghostvue/vue'

type Invoice = { id: string; customer: string; amount: number }

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('customer', { header: 'Customer', enableSorting: true }),
  helper.accessorKey('amount', { header: 'Amount', enableSorting: true }),
]

const data = ref<Invoice[]>([
  { id: 'inv-1', customer: 'ACME Corp', amount: 1200 },
  { id: 'inv-2', customer: 'Globex', amount: 980.5 },
])

const pagination = ref({ pageIndex: 1, pageSize: 25 })
const sorting = ref<{ id: string; desc: boolean }[]>([])

const pageCount = computed(() =>
  Math.max(1, Math.ceil(data.value.length / pagination.value.pageSize)),
)
</script>

<template>
  <GhostDataTable
    v-model:pagination="pagination"
    v-model:sorting="sorting"
    :data="data"
    :columns="columns"
    :get-row-id="(row) => row.id"
  >
    <GhostDataTableTable :columns="columns">
      <template #amount="{ value }">{{ value.toFixed(2) }} USD</template>
    </GhostDataTableTable>
    <GhostPagination v-model="pagination.pageIndex" :page-count="pageCount" />
  </GhostDataTable>
</template>
```

`:columns="columns"` on `GhostDataTableTable` is what types `value` as a
number in `#amount` ([GHO-241](https://linear.app/ghost-vue/issue/GHO-241)): a
child in the root's default slot cannot see the root's column types. Without
it the renderer still renders every root column and `value` is `unknown`.
Executable copy: `examples/data-table/basic-invoices.vue`.

Without **`GhostDataTableTable`**, this shape is not achievable in a short
example—the renderless default slot would force every consumer to recreate the
table shell (see **(c)** / **(b)**).

#### (a′) Preset — invoice parity under PrimeVue LOC (target)

Same features as the [#269](https://github.com/zprue743/ghostvue/pull/269) Ghost
prototype (search, sort, pagination, selection, expansion, currency column) with
typed columns. **Spec example: ~44 non-blank lines** (target **≤ 95** vs PrimeVue).

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  GhostDataTable,
  GhostDataTablePreset,
  GhostPagination,
  defineDataTableColumns,
} from '@ghostvue/vue'

type Invoice = { id: string; customer: string; amount: number }

const columns = defineDataTableColumns<Invoice>()
const columnDefs = [
  columns.accessorKey('customer', { header: 'Customer', enableSorting: true }),
  columns.accessorKey('amount', { header: 'Amount', enableSorting: true }),
]

const data = ref<Invoice[]>([
  { id: 'inv-1', customer: 'ACME Corp', amount: 1200 },
  { id: 'inv-2', customer: 'Globex', amount: 980.5 },
  { id: 'inv-3', customer: 'Initech', amount: 42 },
])

const globalFilter = ref('')
const selectedRowIds = ref<string[]>([])
const pagination = ref({ pageIndex: 1, pageSize: 25 })

const pageCount = computed(() =>
  Math.max(1, Math.ceil(data.value.length / pagination.value.pageSize)),
)
</script>

<template>
  <GhostDataTable
    ref="table"
    v-model:global-filter="globalFilter"
    v-model:selected-row-ids="selectedRowIds"
    v-model:pagination="pagination"
    :data="data"
    :columns="columnDefs"
    :get-row-id="(row) => row.id"
    :enable-row-selection="true"
    :enable-row-expansion="true"
  >
    <GhostDataTablePreset :columns="columnDefs" empty-title="No invoices">
      <template #amount="{ value }">{{ value.toFixed(2) }} USD</template>
      <template #detail="{ rowId }">Details for {{ rowId }}</template>
    </GhostDataTablePreset>
    <GhostPagination v-model="pagination.pageIndex" :page-count="pageCount" />
  </GhostDataTable>
</template>
```

Implementation must ship **`GhostDataTablePreset`** so this path is real, not
spec-only.

**Shipped ([GHO-246](https://linear.app/ghost-vue/issue/GHO-246)).** As with
`GhostDataTableTable`, pass the same array to the preset's `columns` prop to
type `value` in `#amount` and `row` in `#detail`. Executable copy:
`examples/data-table/preset-invoices.vue` (6 invoices, 5 per page; the pager
binds `pagination`, `pageCount`, and `setPageIndex` from the root's default
slot, per [GhostPagination wiring](#ghostpagination-wiring)). It is **82**
non-blank lines including its layout CSS, and
`tests/integration/data-table-preset-invoices-example.test.ts` fails if it
exceeds 95. Implementation notes:

- Additive props for localized control names: `selectAllLabel`
  (`'Select all rows'`), `rowSelectionLabel(rowId)` (`Select row …`), and
  `rowExpansionLabel(rowId)` (`Show details for …`). `emptyHeadingLevel`
  (default `3`) sets the `GhostEmptyState` title level so the empty state
  fits the page outline (axe `heading-order`).
- The selection `<th>` is named by `aria-label` (it holds only the select-all
  checkbox); the expansion `<th>` holds visually hidden text, so axe
  `empty-table-header` passes. Expand buttons show an `aria-hidden` glyph and
  are named by `aria-label` on the button.
- The default search is a labelled `GhostInput type="search"` that commits
  through the root's `setGlobalFilter` (server filtering resets to page 1
  with one `stateChange`). Use `#search` to debounce. The field is disabled
  while the root is `disabled`.
- `detail`, `toolbar`, and `search` are reserved slot names; do not use them
  as column ids. Attributes on the preset land on `GhostTable`.
- Tests: `GhostDataTablePreset.test.ts` (unit), the example and SSR hydration
  tests, `type-tests/GhostDataTablePresetConsumer.vue`, and a Playwright test
  in `tests/e2e/ghost-data-table.spec.ts` that runs sort, select, expand,
  page, and empty filter from the keyboard with **zero axe violations** on the
  table, search field, and co-located pager.

#### (b) Full composition — approval and accessibility fixture

Manual `GhostTable*` composition for selection, expansion, filters, and custom
headers. This is the **gate for freezing** interaction bindings and the
**approval fixture**. Manual script without reload:

1. Focus the **Amount** sort button; press `Space` or `Enter` to sort.
2. `Space` on row **inv-2** checkbox to toggle selection (inv-2 starts selected).
3. `Space` on inv-2 **expand** button (`getRowExpandButtonProps`) to **collapse**
   the open detail row; `Space` again on the same button to **reopen** it.
4. Type a global filter that matches **no** rows; **header row stays mounted**;
   body shows `GhostEmptyState` with visible **#title** text `No invoices`.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import {
  GhostDataTable,
  GhostTable,
  GhostTableBody,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
  GhostCheckbox,
  GhostEmptyState,
  type DataTableColumnDef,
  type DataTableRowId,
} from '@ghostvue/vue'

type Invoice = {
  id: string
  customer: string
  amount: number
}

const columns: DataTableColumnDef<Invoice>[] = [
  {
    id: 'customer',
    header: 'Customer',
    accessorKey: 'customer',
    enableSorting: true,
  },
  {
    id: 'amount',
    header: 'Amount',
    accessorKey: 'amount',
    enableSorting: true,
    cell: ({ row }) => `${row.amount.toFixed(2)} USD (${row.customer})`,
  },
]

const data = ref<Invoice[]>([
  { id: 'inv-1', customer: 'ACME Corp', amount: 1200 },
  { id: 'inv-2', customer: 'Globex', amount: 980.5 },
  { id: 'inv-3', customer: 'Initech', amount: 42 },
])

const globalFilter = ref('')
const selectedRowIds = ref<DataTableRowId[]>(['inv-2'])
const expandedRowIds = ref<DataTableRowId[]>(['inv-2'])
</script>

<template>
  <GhostDataTable
    ref="table"
    v-model:global-filter="globalFilter"
    v-model:selected-row-ids="selectedRowIds"
    v-model:expanded-row-ids="expandedRowIds"
    :data="data"
    :columns="columns"
    :get-row-id="(row) => row.id"
    :enable-row-selection="true"
    :enable-row-expansion="true"
  >
    <template
      #default="{
        tableRootProps,
        headers,
        getHeaderCellProps,
        getRowProps,
        rows,
        getBodyCellContext,
        getSortButtonProps,
        getRowSelectionCheckboxProps,
        getHeaderSelectionCheckboxProps,
        getRowExpandButtonProps,
        headerSelectionState,
        toggleAllRowsSelected,
      }"
    >
      <label>
        Search
        <input v-model="globalFilter" type="search" />
      </label>
      <GhostTable v-bind="tableRootProps">
        <GhostTableHead>
          <GhostTableRow>
            <GhostTableHeaderCell scope="col" aria-label="Selection">
              <GhostCheckbox
                v-bind="
                  getHeaderSelectionCheckboxProps({
                    label: 'Select all invoices matching filters',
                  })
                "
                :model-value="headerSelectionState.allSelected"
                :indeterminate="headerSelectionState.someSelected"
                @update:model-value="toggleAllRowsSelected"
              />
            </GhostTableHeaderCell>
            <GhostTableHeaderCell scope="col">Details</GhostTableHeaderCell>
            <GhostTableHeaderCell
              v-for="header in headers"
              :key="header.id"
              v-bind="getHeaderCellProps(header.id)"
            >
              <button
                v-if="header.canSort"
                v-bind="
                  getSortButtonProps(header.id, {
                    label: `${header.column.header} sort`,
                  })
                "
                @click="header.toggleSort"
              >
                {{ header.column.header }}
              </button>
              <template v-else>{{ header.column.header }}</template>
            </GhostTableHeaderCell>
          </GhostTableRow>
        </GhostTableHead>
        <GhostTableBody>
          <GhostTableRow v-if="rows.length === 0">
            <GhostTableCell :colspan="headers.length + 2">
              <GhostEmptyState>
                <template #title>No invoices</template>
              </GhostEmptyState>
            </GhostTableCell>
          </GhostTableRow>
          <template v-for="row in rows" :key="row.rowId">
            <GhostTableRow v-bind="getRowProps(row.rowId)">
              <GhostTableCell>
                <GhostCheckbox
                  v-bind="
                    getRowSelectionCheckboxProps(row.rowId, {
                      label: `Select invoice ${row.rowId}`,
                    })
                  "
                  :model-value="row.isSelected"
                  @update:model-value="row.toggleSelected"
                />
              </GhostTableCell>
              <GhostTableCell>
                <button
                  v-bind="
                    getRowExpandButtonProps(row.rowId, {
                      label: `Show details for ${row.rowId}`,
                    })
                  "
                  @click="row.toggleExpanded"
                >
                  Details
                </button>
              </GhostTableCell>
              <GhostTableCell v-for="cell in row.cells" :key="cell.column.id">
                <template v-if="cell.column.cell">
                  {{
                    cell.column.cell(
                      getBodyCellContext(row.rowId, cell.column.id),
                    )
                  }}
                </template>
                <template v-else>
                  {{ getBodyCellContext(row.rowId, cell.column.id).getValue() }}
                </template>
              </GhostTableCell>
            </GhostTableRow>
            <GhostTableRow v-if="row.isExpanded" v-bind="row.detailRowProps">
              <GhostTableCell :colspan="headers.length + 2">
                Details for {{ row.rowId }}
              </GhostTableCell>
            </GhostTableRow>
          </template>
        </GhostTableBody>
      </GhostTable>
    </template>
  </GhostDataTable>
</template>
```

`headers` is **independent of body rows** so the head remains when
`getRowModel()` is empty. Gate the sort button on **`header.canSort`**, not
`column.enableSorting`: sorting defaults on for any column with an accessor or
`sortFn`, so `enableSorting` is often omitted
([GHO-242](https://linear.app/ghost-vue/issue/GHO-242)). Row **inv-2** is selected and expanded in the initial
fixture. Writable `ref` v-models accept composable updates. Column `cell` hooks are
**functions** — call `cell.column.cell(context)`; when the hook returns a VNode,
`GhostDataTableTable` normalizes rendering (manual composition may use a small
`DataTableCell` helper).

### Renderless root slot bindings

| Binding                                         | Host                                   | Contract                                                                                                                                                                 |
| ----------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tableRootProps`                                | `GhostTable` root wrapper or `<table>` | `aria-busy` when `loading`; `data-ghost-data-table`; optional `aria-labelledby` / `aria-label` from consumer                                                             |
| `getHeaderCellProps(columnId)`                  | `GhostTableHeaderCell`                 | `scope: 'col'`; `aria-sort` on the sorted column only: `ascending` or `descending`; omitted when unsorted (phase-one single sort); `data-sort` for styling               |
| `getRowProps(rowId)`                            | `GhostTableRow` (data row)             | `data-selected="true"` when selected; `data-expanded="true"` when expanded (boolean data attributes, independent)                                                        |
| `headers`                                       | —                                      | Column header models (`column`, `toggleSort`, …) independent of body row count                                                                                           |
| `detailRowProps`                                | expansion `<tr>` via `GhostTableRow`   | Keeps `GhostTableRow` `data-part="row"`; adds **`data-detail-row="true"`** (consumer merge must not overwrite `data-part`; see below)                                    |
| `rows`                                          | —                                      | Rows from `getRowModel()` with `cells`, selection helpers, etc.                                                                                                          |
| `headerSelectionState`                          | header `GhostCheckbox`                 | `{ allSelected, someSelected }` over the **select-all target** (local: `getPrePaginationRowModel()` ids; server: `getRowModel()` ids)                                    |
| `toggleAllRowsSelected`                         | header checkbox                        | Toggles every id in that same target set (not the current page only when local)                                                                                          |
| `getSortButtonProps(columnId, options?)`        | sort `button` in `<th>`                | `type="button"`; **`aria-label`** on the **button**; does **not** set `aria-sort` (parent `<th>` via `getHeaderCellProps`)                                               |
| `getRowSelectionCheckboxProps(rowId, options?)` | row `GhostCheckbox`                    | **`aria-label`** merged onto the **focusable checkbox control** (not wrapper-only)                                                                                       |
| `getHeaderSelectionCheckboxProps(options?)`     | header `GhostCheckbox`                 | **`aria-label`** on the header checkbox input; pair with `headerSelectionState`. Icon-only `<th>` also needs a **column name** (`aria-label` on `<th>` or visible text). |
| `getRowExpandButtonProps(rowId, options?)`      | expand `button`                        | **`aria-label`** and **`aria-expanded`** on the **button**; `aria-controls` → detail row id; **Space** toggles when focused                                              |
| `pagination`, `pageCount`, `rowCount`           | `GhostPagination`                      | Effective (clamped) pagination, pager page count, and query-wide row count ([Pagination](#pagination))                                                                   |
| `setPageIndex(pageIndex)`                       | `GhostPagination` `update:modelValue`  | Commits a page: clamps, writes the `pagination` v-model, one `stateChange` with `manualPagination`                                                                       |

Sort direction on headers is **single-column** in phase one (at most one entry in
`sorting`).

**Standalone interaction helpers** ([GHO-236](https://linear.app/ghost-vue/issue/GHO-236)):
the slot getters above delegate to exported pure functions that take a
`useGhostDataTable` return as their first argument, for layouts without the
root: `getDataTableHeaderCellProps(table, columnId)`,
`getDataTableSortButtonProps(table, columnId, options?)`,
`getDataTableRowSelectionCheckboxProps(table, rowId, options?)`,
`getDataTableHeaderSelectionCheckboxProps(table, options?)`, and
`getDataTableRowExpandButtonProps(table, rowId, options?)` (options add `id`
and `detailRowId`; the root fills both). They return attributes only, never
listeners. The root's expand button props carry a generated **`id`**; it is the
focus-restore target for [focus on collapse](#keyboard-interaction), so keep it
when spreading. Focus restore belongs to the root; standalone layouts own their
own focus handling.

**`GhostDataTableTable` slots:** for each column `id`, optional
`#${columnId}="{ row, rowId, rowIndex, value, getValue, column }"` with
**`value` typed** when the column came from `defineDataTableColumns` and the
same array is passed to the renderer's optional `columns` prop. `columns` also
picks and orders the rendered columns by `id` (ids the root lacks are skipped);
it defaults to every root column. A slot wins over the column `cell` hook,
which wins over the plain value. Header text falls back to the column `id`, so
no `<th>` is empty. Sortable columns (`canSort`) get a native sort button named
by the header text; `aria-sort` stays on the `<th>`. The renderer reads the
same bindings as the default slot (provided by the root), and attributes such
as `class` or `contain-horizontal` fall through to `GhostTable`.

### v-model contracts

| State          | Prop             | Emit                    | Uncontrolled initial                                     |
| -------------- | ---------------- | ----------------------- | -------------------------------------------------------- |
| Sorting        | `sorting`        | `update:sorting`        | `defaultSorting` (`DataTableColumnSort[]`, max length 1) |
| Column filters | `columnFilters`  | `update:columnFilters`  | `defaultColumnFilters`                                   |
| Global filter  | `globalFilter`   | `update:globalFilter`   | `defaultGlobalFilter`                                    |
| Pagination     | `pagination`     | `update:pagination`     | `defaultPagination`                                      |
| Row selection  | `selectedRowIds` | `update:selectedRowIds` | `defaultSelectedRowIds`                                  |
| Expansion      | `expandedRowIds` | `update:expandedRowIds` | `defaultExpandedRowIds`                                  |

All use `useControllableState`.

**Reset rules** (applied before any `stateChange` emit):

| Event                        | Sorting | Filters | Pagination reset                                                                                                                                                                                                                             |
| ---------------------------- | ------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `globalFilter` change        | kept    | updated | **`manualFiltering: true`:** **page → 1** (server refetch). **`manualFiltering: false`:** keep `pageIndex`, then **clamp** (full-local and page-local). **Recorded (@zprue743):** page-local on server page stays on page 4 without refetch. |
| `columnFilters` change       | kept    | updated | Same as `globalFilter`.                                                                                                                                                                                                                      |
| `pagination.pageSize` change | kept    | kept    | **page → 1**                                                                                                                                                                                                                                 |
| `data` reference change      | kept    | kept    | **`manualPagination: false`:** keep index, **clamp** (no unconditional reset). **`manualPagination: true`:** keep index when only the page slice was replaced.                                                                               |
| `sorting` change             | updated | kept    | kept (then clamp if `pageCount` shrinks)                                                                                                                                                                                                     |

**Selection / expansion** on filter/pagination events: **kept** (pruning rules below).

**Pagination reset acceptance:**

| Setup                                                                      | Action on page 4            | Expected pagination | `stateChange` / server requests       |
| -------------------------------------------------------------------------- | --------------------------- | ------------------- | ------------------------------------- |
| `manualPagination: true`, **`manualFiltering: false`** (page-local filter) | Change global/column filter | **Stay on page 4**  | **Zero** (no server refetch)          |
| `manualPagination: true`, **`manualFiltering: true`** (server filter)      | Change filter               | **page → 1**        | **Exactly one** fetch with new filter |

**Comparison note (PrimeVue):** Prime’s paginator commonly **resets the page on
filter**. GhostVue **`manualPagination` + `!manualFiltering`** keeps **page 4**
with zero requests when filtering page-locally — deliberate ([PR #269](https://github.com/zprue743/ghostvue/pull/269) parity harness).

**Selection / expansion pruning:**

Automatic pruning runs **only** when the input is the **full collection** the
table owns end-to-end: **`manualPagination: false` and `manualFiltering:
false`**. When `data` changes, drop ids that no longer appear among its **source
rows** (keyed by `getRowId`). That covers a new array and an in-place change to
a reactive one, such as `splice` or an edit that changes a row's id. Pruning
runs once after the change has flushed: each affected `update:*` event fires at
most once, and a change that removes no selected or expanded id emits nothing.
Emptying the array in place prunes every id, as replacing it with `[]` does. An
array changed without Vue's reactivity (for example inside a `shallowRef`) is
pruned at its next reference change. **Do not prune** because a row is hidden by
filter, pagination slice, or a transient server response.

| Mode                                                                                     | Prune on filter hiding a row?     | Prune when server `data` omits a selected id?                                                                |
| ---------------------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Local full (`manualPagination` + `manualFiltering` both `false`)                         | No (hidden ≠ removed from source) | N/A                                                                                                          |
| **Server filter, local pagination** (`manualFiltering: true`, `manualPagination: false`) | No                                | **No** — preserve ids across filtered responses until consumer replaces full source or user clears selection |
| **Server page** (`manualPagination: true`)                                               | No                                | **No** — ids stay when changing pages or filtered page payloads                                              |

Required tests:

- Local: select A, filter hides A, refresh `data` with same entities, clear filter → A still selected.
- **Server filter + local pagination:** select A → server response excludes A → clear filter → A still selected.

### Events, callbacks, slots, and exposed methods

- **`stateChange`** — `DataTableStateChangePayload`. Fired **once per user
  action** after coalesced updates (e.g. **server** filter on page 4 → one emit
  with `query.pagination.pageIndex === 1` and new filter; **page-local** filter on
  page 4 → **no** `stateChange`). Server consumers should
  fetch from `payload.query` only, not from separate v-model handlers.
- **Filter + pagination coalescing:** When **`manualFiltering: true`** resets
  `pageIndex` to **1**, emit **exactly one** `stateChange` whose `query` carries
  **both** the new filter **and** `pagination.pageIndex === 1`, with
  `trigger: 'globalFilter' | 'columnFilters'`. **Do not** emit a second
  `stateChange` (or pagination-only server fetch) for the automatic page reset in
  the same user action.
- **`update:*`** — still emitted for each affected v-model (same tick ordering as
  combinatorial updates; tests assert single fetch).
- Default slot — bindings in table above.
- `header`, `cell`, `expandedRow` slots — optional overrides.
- Exposed: `toggleAllRowsSelected`, `toggleRowSelected`, `toggleRowExpanded`,
  `resetRowSelection`, **`retry()`** (re-emits `stateChange` with the current
  `query` and a **fresh composable-minted `requestId`**; consumers must not
  invent ids), etc.

`useGhostDataTableServerRequest` — `{ begin(requestId), isLatest(requestId) }`
([combobox async pattern](/specs/combobox#useghostcomboboxasyncsearch)),
exported from `@ghostvue/vue` with its return type
`UseGhostDataTableServerRequestReturn`
([GHO-239](https://linear.app/ghost-vue/issue/GHO-239)). It holds a plain
number (no reactivity or lifecycle); create one per table instance. `begin`
records the id as given, because ids are monotonic only within one
`useGhostDataTable` call and restart at 1 when the table remounts.

### Select-all behavior

Header checkbox and **`headerSelectionState`** use the **same row-id set** as
**`toggleAllRowsSelected`**.

| Mode                              | Select-all target                | Effect                                                                                                                 |
| --------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Local (`manualPagination: false`) | **`getPrePaginationRowModel()`** | All rows matching current filters/sort **across pages** (not only the current page).                                   |
| Server (`manualPagination: true`) | **`getRowModel()`**              | Visible subset of the loaded page after page-local processing (e.g. 3 of 25). Cross-page ids stay in `selectedRowIds`. |

Header mixed state uses **`indeterminate`** on `GhostCheckbox`
([checkbox-spec](/specs/checkbox)).

**Acceptance (local):** 100 rows, page size 25, filter matches **40** →
select-all adds **40** ids (including rows not on the current page); navigating
pages does not drop them.

**Acceptance (server + page-local filter):** load 25 rows, filter to 3 visible,
select-all selects exactly those 3; clear filter; prior cross-page selections
unchanged.

**Comparison note (PrimeVue, [PR #269](https://github.com/zprue743/ghostvue/pull/269)):**
[PrimeVue DataTable](https://primevue.dev/datatable/) header select-all is **page-scoped**
by default. GhostVue’s **local** rule — all ids in
**`getPrePaginationRowModel()`** across pages — is **intentional** and matches @zprue743’s
recorded decision, not Prime’s default.

### Derived models

| Model                        | Definition                                                                                                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getPrePaginationRowModel()` | After sort + filter on the processing input (`data` or full local set per matrix); **before** pagination slice.                                                                            |
| `getRowModel()`              | Rows rendered in the body (`rows` in the default slot) — after matrix processing **and** pagination slice when local pagination applies. Select-all uses this set only in **server** mode. |
| `getPaginationRowModel()`    | **Alias of `getRowModel()`** in phase one (same reference; no second row list).                                                                                                            |
| `getSelectedRowModel()`      | Objects for ids in `selectedRowIds` that appear in the current `getRowModel()` (for display only; full id list may be larger on server).                                                   |

## State model

### Sorting

- Phase one: **at most one** `DataTableColumnSort` entry.
- Tri-state: none → asc → desc → none.
- `aria-sort` only on the sorted column's `<th>`.

### Filtering

- Follow [Default filtering contract](#default-filtering-contract-approved) when local filtering runs.
- Debouncing: **consumer-owned** (composable updates on every bound filter change).
- Empty `getRowModel()`: head + filters remain; body shows empty state row.
- **Page after a filter change** ([GHO-237](https://linear.app/ghost-vue/issue/GHO-237)):

  | Mode                                                | `pageIndex` after the filter change                                  | `stateChange`                                                                                      |
  | --------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
  | `manualFiltering: true` (server filter)             | **1**, written in the same action                                    | **One**, `trigger` `globalFilter` / `columnFilters`, `query.pagination.pageIndex: 1`; no follow-up |
  | Full local (`manualPagination` and filtering false) | Kept; clamped to the last valid page when the filtered count shrinks | None                                                                                               |
  | Page-local (`manualPagination: true` only)          | Kept, even when the visible slice is empty                           | None                                                                                               |

  Widening a filter never restores an earlier page. Server filtering never
  prunes selection or expansion, so ids selected on any page survive a
  filter → clear cycle.

#### Toolbar composition and consumer-owned debouncing

The composable applies every filter write immediately; with
`manualFiltering: true` every committed value is one `stateChange` (one fetch).
Debounce **before** committing, and commit clears immediately. Commit user
edits through the table's actions (`setGlobalFilter`, `setColumnFilter`,
`setColumnFilters` on the template ref): they apply the page-reset rule above
and emit `stateChange`. A parent writing the bound v-model ref directly is a
state restore, like [URL hydration](#server-state-url-back-and-retry): the rows
re-filter but no page reset or `stateChange` happens. Until
`docs/components/data-table.md` ships
([GHO-247](https://linear.app/ghost-vue/issue/GHO-247)), this is the reference
composition; `packages/vue/src/GhostDataTable.toolbar-filter.test.ts` mounts the
same structure.

```vue
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import {
  GhostButton,
  GhostDataTable,
  GhostInput,
  GhostToolbar,
  type DataTableColumnFilter,
  type GhostDataTableExposed,
} from '@ghostvue/vue'

const table = useTemplateRef<GhostDataTableExposed<Invoice>>('table')
const search = ref('') // what the field shows, updated on every keystroke
const globalFilter = ref('') // what the table filters by (v-model mirror)
const columnFilters = ref<DataTableColumnFilter[]>([])

let timer: ReturnType<typeof setTimeout> | undefined
function onSearch(value: string): void {
  search.value = value
  clearTimeout(timer)
  timer = setTimeout(() => table.value?.setGlobalFilter(value), 250)
}
onBeforeUnmount(() => {
  clearTimeout(timer)
})

const paidOnly = computed(() =>
  columnFilters.value.some((f) => f.id === 'status' && f.value === 'paid'),
)
function togglePaid(): void {
  table.value?.setColumnFilter('status', paidOnly.value ? '' : 'paid')
}
function clearFilters(): void {
  clearTimeout(timer) // a pending keystroke must not re-apply the old text
  search.value = ''
  table.value?.setGlobalFilter('')
  table.value?.setColumnFilters([])
}
</script>

<template>
  <div class="invoice-filters">
    <label>
      Search invoices
      <GhostInput
        :model-value="search"
        type="search"
        @update:model-value="onSearch"
      />
    </label>
    <GhostToolbar label="Invoice filters">
      <GhostButton :aria-pressed="paidOnly" @click="togglePaid"
        >Paid only</GhostButton
      >
      <GhostButton @click="clearFilters">Clear filters</GhostButton>
    </GhostToolbar>
  </div>
  <GhostDataTable
    ref="table"
    v-model:global-filter="globalFilter"
    v-model:column-filters="columnFilters"
    :data="invoices"
    :columns="columns"
    :get-row-id="(row) => row.id"
    aria-label="Invoices"
  >
    <!-- GhostTable composition as in example (b) -->
  </GhostDataTable>
</template>
```

- **Search field beside, not inside, `GhostToolbar`.** Roving arrow keys are
  ignored in text fields (the caret owns them), so a field inside
  `role="toolbar"` is an arrow-key dead end inside the toolbar's single `Tab`
  stop. Keep the labelled field its own `Tab` stop and put buttons and
  toggles in the toolbar.
- **Server mode:** add `manual-filtering` (and `manual-pagination` /
  `row-count` as needed) and fetch from `@state-change`; each debounced commit
  produces one request for page 1. Unchanged writes are no-ops, so **Clear
  filters** emits one request per dimension it actually clears. Stale
  responses are rejected by `requestId` (see [Async behavior](#async-behavior)),
  so debouncing reduces traffic but is not the race guard.
- The library ships **no** debounce option: delay, leading/trailing edge,
  `Enter`-to-search, and IME handling stay app decisions (@zprue743, PR #265).

### Pagination

- Shared **1-based** `pageIndex` with `GhostPagination`.
- Whenever **`pageIndex > pageCount`**, **clamp** to `pageCount` (@zprue743 approved).
- **`rowCount === 0`:** **`pageCount` 1**, **`pageIndex` 1** (query-wide empty).
- **`rowCount > 0`** with empty **`getRowModel()`:** keep **`pageIndex`** (page-local
  filter on a server page does not coerce page 1).
- **Which `rowCount`** ([GHO-238](https://linear.app/ghost-vue/issue/GHO-238)):
  with `manualPagination` it is the `rowCount` prop (the server total for the
  query), never the loaded page length; otherwise the filtered local row count.
- **When the clamp runs:** whenever the derived `pageCount` changes (filter
  shrink, local `data` reference change, server `rowCount` or `pageCount`
  change). The clamp writes the `pagination` v-model once. With
  `manualPagination` it also emits **exactly one** `stateChange`
  (`trigger: 'pagination'`, clamped `query.pagination`) so the consumer fetches
  the page it now shows; the parent's v-model echo emits nothing more. A
  `pagination` value restored out of range (URL hydration, first render) is
  clamped on read only: no write and no `stateChange`.

#### GhostPagination wiring

Co-locate `GhostPagination` in the root's default slot and bind it to the root,
not to `data.length`. Only the root knows the filtered count, the server
`rowCount`, the `pageCount` override, and the empty → page 1 rule, and only
`setPageIndex` emits the server `stateChange`:

```vue
<GhostDataTable v-model:pagination="pagination" aria-label="Invoices" ...>
  <template #default="{ pagination: page, pageCount, setPageIndex, ...table }">
    <GhostTable v-bind="table.tableRootProps"><!-- rows --></GhostTable>
    <GhostPagination
      :model-value="page.pageIndex"
      :page-count="pageCount"
      aria-label="Invoice pages"
      @update:model-value="setPageIndex"
    />
  </template>
</GhostDataTable>
```

- Give the pager its own name (`aria-label`) when the page has more than one
  `navigation` landmark.
- `v-model="pagination.pageIndex"` (examples (a) and (a′)) mutates the bound
  object in place. It is fine for local tables with no filter, but it bypasses
  `setPageIndex`, so a server table emits no `stateChange` for the click.
- Executable reference: `examples/data-table/paginated-invoices.vue` (local
  search clamps the page; zero matches show page 1 of 1). The Playwright spec
  `tests/e2e/ghost-data-table-pagination.spec.ts` runs axe on it with the pager
  on several pages and empty (zero violations).

### Selection

Cross-page server selection is **explicit** (user toggles rows on each visited page).
Required acceptance test:

1. Server mode, page 1: select row A.
2. Navigate to page 2: select row B.
3. Navigate back to page 1: row A still selected; page 2 visit retained B.

### Expansion

- Same **no server prune** rule as selection.
- Detail `<tr>` immediately after data `<tr>`.

### Loading, empty, disabled, read-only, and error states

| State      | Behavior                                                                                                                                                                                                                                                                                       |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `loading`  | `aria-busy="true"` via `tableRootProps`                                                                                                                                                                                                                                                        |
| Empty body | `GhostEmptyState` when **`getRowModel()`** has no rows. **`rowCount === 0`:** `pageCount` 1, `pageIndex` 1. **`rowCount > 0`** with an empty visible slice (page-local filter on server page 4): **keep `pageIndex`**, zero `stateChange` (aligned with recorded pagination reset acceptance). |
| `disabled` | No emits from controls                                                                                                                                                                                                                                                                         |

### Async behavior

1. User action → coalesced v-models + **one** `stateChange`.
2. Consumer: `loading = true`; `begin(payload.requestId)`.
3. Apply `data` / `rowCount` / `error` only if `isLatest(requestId)`.
4. **`finally` blocks** from stale requests must not clear `loading`, rows, totals,
   or error state for a newer in-flight or completed request (tie-break with
   `requestId`, not wall-clock alone).

```ts
const request = useGhostDataTableServerRequest()

async function onStateChange({
  requestId,
  query,
}: DataTableStateChangePayload) {
  request.begin(requestId) // synchronously, before any await
  loading.value = true
  try {
    const page = await fetchInvoices(query)
    if (!request.isLatest(requestId)) return
    data.value = page.rows
    rowCount.value = page.total
    error.value = undefined
  } catch (cause) {
    if (request.isLatest(requestId)) error.value = cause
  } finally {
    if (request.isLatest(requestId)) loading.value = false
  }
}
```

Unit race tests for this loop (deferred responses resolved out of order, stale
failure and stale `finally`, `retry()` superseding a pending request, and the
filter-on-page-4 acceptance below) live in
`packages/vue/src/use-ghost-data-table.server-request.test.ts`.

**Required acceptance tests:**

- With **`manualFiltering: true`** and server pagination on page 4, changing a
  filter produces **exactly one** fetch for **page 1** with the new filter (stale
  page-4 response rejected).
- With **`manualFiltering: false`** (page-local) on page 4, changing a filter
  keeps **page 4** and emits **no** `stateChange`.

### Server state, URL, Back, and Retry

Consumer-owned fetching; the composable owns **query state** and **request
identity** only. Pattern aligned with
[PrimeVue stateful tables](https://primevue.dev/datatable/#stateful).

| Concern                             | Contract                                                                                                                                                                                                                          |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **URL hydration**                   | Applying `sorting` / `columnFilters` / `globalFilter` / `pagination` from a route or `history.state` on mount **does not emit `stateChange`** (no echo loop). Consumer may fetch once explicitly when the route is first entered. |
| **One request per committed query** | Each user-driven commit that changes the effective server `query` emits **one** `stateChange` → **one** consumer fetch. Retries are explicit consumer actions, not automatic duplicate emits.                                     |
| **Browser Back**                    | While a fetch is pending, Back restores prior query props; composable bumps `requestId`; stale responses must not apply; **only the latest `requestId` may mutate** `data`, `rowCount`, `loading`, or error UI.                   |
| **Retry**                           | Call exposed **`retry()`** on the table/composable: re-emits **`stateChange`** with the **same** `query` and a **new internal `requestId`** (consumers cannot mint ids). Failed state stays visible until a successful response.  |

**Executable example:** `examples/data-table/server-invoices-router.vue` — query
string encoding sort, status filter, and page, read and written through a small
router-style URL adapter (`window.history` by default; with Vue Router, read
`route.query` and write with `router.push`). The workspace has no router
dependency, so the example does not add one. It demonstrates open filtered
URL → change sort → **Back** during pending request → **Retry** after error.
Applying URL state is silent; the example fetches the restored query once through
`retry()`, so Back mints a newer `requestId` and the pending response cannot
apply. Tests: `tests/integration/data-table-server-invoices-router-example.test.ts`
(single fetch per action, no hydration `stateChange`, both stale orders after
Back, retry, server filter on page 4 → page 1 + one request) and
`tests/e2e/ghost-data-table-server-router.spec.ts` (real browser Back).
`manualFiltering` is table-wide, so the page-local filter case (page 4 → stay)
is covered by the unit race tests rather than this server-filtered example.

**Required tests:** URL restore silent; sort+Back race; retry does not double-fetch;
stale `finally` does not clear newest spinner; page-local vs server filter pagination.

## Consumer data

- **`getRowId` is required** in all builds (development and production).
- Prefer `accessorKey` / `accessorFn`; optional `cell` hook for custom VNodes.
- Column `meta` is opaque to the composable.

### Row identity

Stable `getRowId` across reorder, filter, and server page swaps. Server page
changes must not clear ids merely because rows left the slice.

## Accessibility contract

### Semantics

- Native `<table>` via `GhostTable`.
- Sort control: `button type="button"` in header; `aria-sort` on `<th>`.
- Selection: `GhostCheckbox` per row and header; labels via `aria-label`.

### Keyboard interaction

| Key               | Context         | Behavior                                                                       |
| ----------------- | --------------- | ------------------------------------------------------------------------------ |
| `Space`           | `GhostCheckbox` | Toggle checked ([checkbox-spec](/specs/checkbox)); **`Enter` does not toggle** |
| `Enter` / `Space` | Sort `button`   | Activate sort                                                                  |
| `Enter` / `Space` | Expand `button` | Toggle expansion                                                               |
| `Tab`             | Table           | Between focusable controls                                                     |

Phase one: **single-column sort** only (no multi-sort chord).

**Customization survival** ([PrimeVue accessibility notes](https://primevue.dev/datatable/#accessibility)):
required browser test with a **custom sort header** (non-default label/icon): after
`Enter`, focus remains on the sort **button**, parent `<th>` reflects new
`aria-sort`. Expansion and selection use the typed prop helpers above so custom
labels stay localized without dropping ARIA. **`aria-label`**, **`aria-expanded`**, and
checkbox naming must land on the **focusable** control (native `input` / `button`),
not wrapper-only — icon-only header cells need an accessible column name
(prototype [axe findings](https://github.com/zprue743/ghostvue/pull/269)).

**Focus when detail row collapses:** if focus lies inside a detail row that
collapses (toggle, filter, or `allowMultipleExpanded`), move focus to that row’s
**expansion button** (the control from `getRowExpandButtonProps`). Required test
with Playwright `toBeFocused()`.

### Assistive technology

- Mixed select-all: DOM `indeterminate` on header checkbox (see checkbox spec).
- Optional live region for async refetch: consumer-owned.

## Rendering and customization

- `GhostTable` `data-part` hooks unchanged.
- Header sort styling: `data-sort="asc" | "desc"`.
- **Selected row:** `data-selected="true"` on `GhostTableRow` (not `data-state`).
- **Expanded data row:** `data-expanded="true"` on data `<tr>`.
- **Detail row:** `GhostTableRow` keeps `data-part="row"` from
  `mergeGhostTablePartAttrs` (consumer attrs cannot replace `data-part`);
  `detailRowProps` adds **`data-detail-row="true"`** for styling
  (`.ghost-table-row[data-detail-row]`). Do not set `data-part="detail"` alone.
- Selected and expanded may both be true on the data row.

## Environment behavior

### SSR and hydration

Deterministic markup for a given props snapshot; checkbox `indeterminate` via
post-mount effect per checkbox spec.

### Mobile and touch

`GhostTable.containHorizontal` for overflow.

## Performance

- Local 10k-row processing with **paginated DOM** (O(pageSize) rows).
- Benchmark file: `tests/bench/data-table-processing.bench.ts`. Run it with
  `pnpm bench:data-table` (not part of `pnpm verify`). It times the sort and
  filter stages, the composable pipeline, and a mounted 25-row page at 1k, 5k,
  and 10k rows.
- Proposed p95 &lt; 25ms and heap delta &lt; 5MB: **informational until CI
  variance is understood**; not a gate in phase one.

**Deterministic regression checks (required in unit/integration tests):**

| Scenario                            | Assertion                                                                  |
| ----------------------------------- | -------------------------------------------------------------------------- |
| Page change after local sort        | Comparator / `sortFn` **not invoked again** (zero additional sort passes). |
| Toggle selection on one visible row | **Zero** sort or filter callback invocations.                              |

These counters live in `packages/vue/src/use-ghost-data-table.counters.test.ts`
(whole sort and filter passes, including the default comparator) and
`packages/vue/src/use-ghost-data-table.test.ts` (consumer `sortFn`, `filterFn`,
and accessor callbacks).

**Proposed later task (not this PR):** production-browser comparison on
identical 10k `Invoice` rows, same three columns and page size, GhostVue vs
PrimeVue `DataTable`, measuring **input-to-paint** for sort, filter, and
row selection. Methodology and one set of results are in the
[data table benchmark comparison](../contributing/data-table-benchmark-comparison.md);
**no PrimeVue dependency** in the GhostVue repo.

## Composition

Reuses `GhostTable*`, `GhostPagination`, `GhostCheckbox`, `GhostEmptyState`,
`useControllableState`. Phase one shipped headless only; `0.1.0` themed
wrappers in `@ghostvue/themes` compose over these exact headless primitives per
the [Themed `GhostDataTable` addendum](#themed-ghostdatatable-addendum).

## Test plan

- **Unit:** manual-processing matrix, empty `rowCount` pagination, coalesced
  `stateChange`, page-local vs global sort semantics.
- **Unit:** **`manualFiltering: true`** filter on server page 4 → **one**
  `stateChange` only (`trigger` filter + `pageIndex: 1` in `query`); **no**
  follow-up pagination `stateChange` in the same action.
- **Unit:** default filter contract (case, clear, OR/AND, omitted `filterFn`, null
  cell skip).
- **Unit:** server filter + local pagination selection survives filter cycle.
- **Acceptance:** local select-all over pre-pagination set (100 rows, page 25, 40
  matches filter).
- **Unit:** server select-all uses `getRowModel()` only (3-of-25 page-local filter).
- **Unit:** local pruning uses source `data` rows, not filtered view (select A,
  filter out A, refresh `data`, clear filter).
- **Unit:** in-place pruning. After `splice` removes a selected, expanded row,
  both id lists drop it and each update event fires once; `push`, a sort in
  place, an edit that keeps the row's id, and a removal and re-insertion in the
  same tick emit nothing. With `manualPagination` or `manualFiltering`, nothing
  is pruned.
- **Acceptance:** cross-page selection test (pages 1 → 2 → 1).
- **Playwright (approval fixture b):** sort Amount; `Space` on inv-2 checkbox;
  `Space` on inv-2 **expand** button (collapse then reopen); filter to zero;
  `getByRole('heading', { name: 'No invoices' })` visible; headers mounted.
- **Acceptance:** filter on page 4 → single page-1 fetch; stale page-4 response ignored.
- **Acceptance:** server router example (URL hydrate, Back while pending, Retry).
- **Unit:** `useGhostDataTableServerRequest` races; stale `finally` cannot clear loading.
- **Unit:** performance regressions (page after sort, selection without sort/filter).
- **Vue:** basic (a) + full (b) examples hydrate; `GhostDataTableTable` slot types.
- **Browser:** custom sort header + `Enter`; focus restore on detail collapse.
- **Acceptance (implementation gate):** reference fixture (**(b)** and the
  preset (a′), `data-table/preset-invoices`) — **zero axe violations** on the table scope (`@axe-core/playwright`),
  including labeled icon-only header/selection cells, sort buttons, expansion
  controls, search input, and co-located `GhostPagination` (no empty `<th>`, no
  wrapper-only `aria-*` without focusable names).
- **Type:** `defineDataTableColumns` acceptance trio (`toFixed`, `toUpperCase` error, rename break).
- **Type:** generic slot contexts still expose `getValue(): unknown`.

## Documentation plan

- `docs/components/data-table.md` with **(a) basic** and **(b) full** paths first.
- `examples/data-table/basic-invoices.vue`, `preset-invoices.vue`, `full-invoices.vue`,
  `server-invoices-router.vue`.
- Link ADR 0014 and prerequisites.

## Compatibility and release impact

- Phase one exported from `@ghostvue/vue` only; the `0.1.0` themed addendum
  ([#316](https://github.com/zprue743/ghostvue/issues/316) →
  [#333](https://github.com/zprue743/ghostvue/issues/333)) adds
  opt-in layout slots to `@ghostvue/vue` `GhostDataTablePreset` and themed
  exports in `@ghostvue/themes` without breaking phase-one consumers.
- Changesets for `@ghostvue/vue` and `@ghostvue/themes` ship with Wave 2
  implementation (`#333`); docs-only spec revisions (`#316`) have no runtime
  impact.

## Themed GhostDataTable addendum

**Status** Approved by @zprue743 in [PR #374](https://github.com/zprue743/ghostvue/pull/374).
Wave 2 implementation is tracked in [#333](https://github.com/zprue743/ghostvue/issues/333).

### Architectural decisions (`2026-11-25` roadmap review, @zprue743)

1. **Single-sort scope for `0.1.0` (decoupled from `#317`):** Themed
   `GhostDataTable` ships in `0.1.0` on **today's phase-one single-sort headless
   contract** (`aria-sort="ascending" | "descending"` plus
   `data-sort="asc" | "desc"` on the active `<th>` only, paired with
   `getSortButtonProps(columnId)` on the native `<button type="button">`).
   Multi-column sort ([#317](https://github.com/zprue743/ghostvue/issues/317))
   remains deferred to `0.3.0` on its independent spec track and no longer
   blocks `#316` or `#333`; any multi-sort priority badge in `0.3.0` will layer
   additively inside the sort header button without breaking `0.1.0` selectors
   or DOM contracts.
2. **Composable themed architecture
   ([ADR 0003](../adr/0003-public-component-api-conventions.md) &
   [ADR 0004](../adr/0004-headless-styled-layering.md)):**
   - **Headless preset layout slots (`@ghostvue/vue`):** `GhostDataTablePreset`
     gains camelCase layout slots `#toolbarStart`, `#toolbarEnd`,
     `#bulkActions`, and `#footer` alongside `#search`, `#toolbar`,
     `#<columnId>`, and `#detail`, with per-preset opt-in via `layoutSlots`
     in `packages/vue/src/ghost-data-table-preset.ts`. `@ghostvue/vue` owns all
     layout structure, state wiring, and focus restoration; it never imports
     `@ghostvue/themes`.
   - **Themed wrappers (`@ghostvue/themes`):** Exports themed `GhostDataTable`
     (`size?: 'sm' | 'md'`, `variant?: 'plain' | 'card'`,
     `stickyHeader?: boolean`), `GhostDataTableTable`, and
     `GhostDataTablePreset` (plus convenience re-exports of
     `defineDataTableColumns`, `useGhostDataTable`,
     `useGhostDataTableServerRequest`, the five `getDataTable*Props` helpers,
     and public DataTable types) backed by
     `packages/themes/src/ghost-data-table.css` inside `@layer ghostvue-theme`.
     Per ADR 0004, visual customization uses ordinary props, slots, `class` /
     `style` fallthrough, `data-*` hooks, and `--ghost-*` semantic tokens —
     never `pt` passthrough style maps.

### Headless `GhostDataTablePreset` layout slots (`@ghostvue/vue`)

#### Exact TypeScript contracts (`packages/vue/src/ghost-data-table-preset.ts`)

```ts
/** Props passed to `#bulkActions` while at least one row id is selected. */
export interface GhostDataTablePresetBulkActionsSlotProps {
  /**
   * Authoritative selected row ids from the parent `GhostDataTable` (includes
   * preserved cross-page selections when `manualPagination` is `true`).
   */
  selectedRowIds: readonly DataTableRowId[]
  /** `selectedRowIds.length`. Always `>= 1` while `#bulkActions` renders. */
  selectedCount: number
  /**
   * Clears every selected row id through the root's `resetRowSelection()`.
   * Inert (no-op) while the parent `GhostDataTable` is `disabled` or
   * `enableRowSelection` is `false`.
   */
  clearSelection: () => void
}

/** Props passed to `#footer`, mirroring the root's pagination slot bindings. */
export interface GhostDataTablePresetFooterSlotProps {
  /** Effective pagination (`pageIndex` 1-based, clamped to `[1, pageCount]`). */
  pagination: DataTablePaginationState
  /** Effective page count (`1` when `rowCount === 0`). */
  pageCount: number
  /**
   * Query-wide row count (server `rowCount` when `manualPagination` is `true`;
   * filtered local count otherwise).
   */
  rowCount: number
  /**
   * Commits a page change through the root: clamps, writes `v-model:pagination`,
   * and emits one `stateChange` when `manualPagination` is `true`.
   */
  setPageIndex: (pageIndex: number) => void
}

/** Select the new regions that this preset owns on this instance. */
interface GhostDataTablePresetLayoutSlots {
  toolbarStart?: () => unknown
  toolbarEnd?: () => unknown
  bulkActions?: (props: GhostDataTablePresetBulkActionsSlotProps) => unknown
  footer?: (props: GhostDataTablePresetFooterSlotProps) => unknown
  /** Empty-state description while no rows render (amendment below). */
  emptyDescription?: () => unknown
  /** Empty-state actions while no rows render (amendment below). */
  emptyActions?: () => unknown
}

type LayoutSlotName = keyof GhostDataTablePresetLayoutSlots

// Addition to GhostDataTablePresetProps<TColumns, TLayout = never>:
// layoutSlots?: readonly TLayout[]
// Infer TLayout from this prop alone. Omission and [] opt into no regions.
export type GhostDataTablePresetSlots<
  TColumns extends readonly DataTableTableColumnRef[],
  TLayout extends LayoutSlotName = never,
> = Omit<GhostDataTableTableSlots<TColumns>, NoInfer<TLayout>> &
  Pick<GhostDataTablePresetLayoutSlots, NoInfer<TLayout>> & {
    /** Content of an expanded row's detail `<tr>` (one cell spanning the row). */
    detail?: (
      props: GhostDataTablePresetDetailSlotProps<
        DataTableColumnRow<TColumns[number]>
      >,
    ) => unknown
    /** Unopinionated region rendered before the header bar and table. */
    toolbar?: () => unknown
    /** Replaces the default search field (for example to debounce input). */
    search?: (props: GhostDataTablePresetSearchSlotProps) => unknown
  }
```

**Root context and slot ownership**

- `GhostDataTableContext` (`packages/vue/src/ghost-data-table-table.ts`) adds
  `selectedRowIds: () => readonly DataTableRowId[]` and
  `resetRowSelection: () => void` from the root `useGhostDataTable` instance;
  `#footer` reads `pagination`, `pageCount`, `rowCount`, and `setPageIndex`
  through the existing `withBindings` bridge so manual `#default` and preset
  `#footer` can never drift.
- By default the preset owns only `detail`, `toolbar`, and `search`. Each
  of the layout names remains available to the existing cell renderer. For
  example, a column named `footer` calls `#footer="{ value }"` once per row,
  including after a reorder, an empty result, or an asynchronous column insert.
- To supply layout content, opt into its names on the preset, e.g.
  `:layout-slots="['toolbarEnd', 'bulkActions']"`. These two names belong
  to layout on this instance, leaving `#footer` available for cells. An
  enabled name is reserved even while its region is hidden or its slot is
  absent. For a column with that same id, use its `cell` hook or ordinary
  value fallback. A slot function is invoked in exactly one role.
- Resolve ownership from the opt-in list before testing slot presence for
  chrome and before cell lookup. Row count, column visibility, order, and
  selection never change that decision. Both presets expose the same prop
  and slot types.

#### Preset DOM order and conditional regions

`GhostDataTablePreset` renders only the chrome regions that have active content,
in strict top-to-bottom DOM order. Below, `layout` contains only the slots
selected by `layoutSlots` and supplied by the consumer:

1. **Legacy pre-header slot (`#toolbar`):** rendered as-is before the header bar
   when `$slots.toolbar` is present, preserving exact phase-one markup order for
   existing consumers.
2. **Header bar (`<div data-part="header" class="ghost-data-table-header">`):**
   rendered iff `searchVisible || layout.toolbarStart || layout.toolbarEnd`.
   - `<div v-if="layout.toolbarStart" data-part="toolbar-start">` wrapping
     `<slot name="toolbarStart" />`.
   - `<div v-if="searchVisible" data-part="search">` wrapping
     `<slot name="search" v-bind="searchSlotProps">` (default labelled
     `GhostInput type="search"`). Keeping `[data-part="search"]` as a sibling of
     `[data-part="toolbar-start"]` and `[data-part="toolbar-end"]` preserves the
     phase-one accessibility invariant: the search input remains its own `Tab`
     stop outside any consumer `GhostToolbar` (`role="toolbar"`).
   - `<div v-if="layout.toolbarEnd" data-part="toolbar-end">` wrapping
     `<slot name="toolbarEnd" />`.
3. **Bulk-actions bar (`<div data-part="bulk-actions" class="ghost-data-table-bulk-actions">`):**
   rendered iff `rowSelectionEnabled && selectedCount > 0 && layout.bulkActions`,
   wrapping `<slot name="bulkActions" v-bind="bulkActionsSlotProps" />`. No
   `role="alert"` or `aria-live` is placed on this container (row and header
   checkboxes already announce checked state changes).
4. **Table (`<GhostTable v-bind="tableProps">`):** fallthrough attributes
   (`class`, `style`, `contain-horizontal`, `scroll-label`, `aria-label`) on
   `GhostDataTablePreset` continue to forward onto `GhostTable` exactly as in
   phase one. Sortable headers in both `GhostDataTableTable` and
   `GhostDataTablePreset` expose the native button via `data-part="sort-button"`.
   The headless button renders its header label and retains its focus and
   interaction bindings. Its accessible name is the same in either package.
   Row expand buttons in `GhostDataTablePreset` add `data-part="expand-button"`.
5. **Footer bar (`<div data-part="footer" class="ghost-data-table-footer">`):**
   rendered iff `layout.footer` is present, wrapping
   `<slot name="footer" v-bind="footerSlotProps" />`.

#### Empty-state layout slots (amendment, approved) {#preset-empty-state-layout-slots}

> [!IMPORTANT]
> **Approved amendment.** This subsection adds `emptyDescription` and
> `emptyActions` to the layout slots above. The maintainer @zprue743 approved
> it in PR review on 2026-12-03.

Apps need to put a description and recovery actions, such as **Clear
filters**, in the preset's empty row, not only the `emptyTitle` string. Column
ids are slot names on the preset, so a bare `#empty` slot would collide with a
column named `empty`. The two names follow the layout-slot rule instead:

- `emptyDescription?: () => unknown` and `emptyActions?: () => unknown` join
  `GhostDataTablePresetLayoutSlots` and take no slot props. They are
  available only when listed in `layoutSlots`. Without the opt-in, a column
  with id `emptyDescription` or `emptyActions` keeps its typed cell slot, and
  the empty row renders exactly as before.
- While `rows.length === 0`, the single body row keeps its one
  `<td colspan>` spanning every rendered column, holding one
  `GhostEmptyState`. Its **#title** is still `emptyTitle` at
  `emptyHeadingLevel`, so the row has exactly one heading. An enabled,
  supplied `emptyDescription` renders into the empty state's **#description**
  (`data-part="description"`) and `emptyActions` into **#actions**
  (`data-part="actions"`). An enabled name without a slot leaves that part
  unmounted.
- The slots are invoked only while the empty row renders. Focus inside them
  follows DOM order after the header controls. When an action brings rows
  back, the empty row and its content unmount; the consumer moves focus to a
  control that stays mounted (the docs example focuses the search field).
- GhostEmptyState itself is unchanged. The themed preset forwards both slots
  unchanged and styles them through the existing themed empty-state parts.

### Themed wrappers and exports (`@ghostvue/themes`)

#### Public exports

`@ghostvue/themes` exports:

| Export                                           | Source                                           | Contract                                                                                                           |
| ------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `GhostDataTable`                                 | `packages/themes/src/ghost-data-table.ts`        | Generic `<TData>` themed root wrapper adding `size`, `variant`, and `stickyHeader` over headless `GhostDataTable`. |
| `GhostDataTableTable`                            | `packages/themes/src/ghost-data-table-table.ts`  | Generic `<TColumns>` themed table mapper preserving typed `#<columnId>` slots.                                     |
| `GhostDataTablePreset`                           | `packages/themes/src/ghost-data-table-preset.ts` | Generic `<TColumns>` themed preset preserving typed `#<columnId>`, `#detail`, and all camelCase layout slots.      |
| `defineDataTableColumns`                         | re-export from `@ghostvue/vue`                   | Single-import convenience for typed column definitions.                                                            |
| `useGhostDataTable`                              | re-export from `@ghostvue/vue`                   | Headless state composable for custom layouts alongside themed parts.                                               |
| `useGhostDataTableServerRequest`                 | re-export from `@ghostvue/vue`                   | Monotonic `requestId` guard for async server tables.                                                               |
| `getDataTable*Props` (all 5 interaction helpers) | re-export from `@ghostvue/vue`                   | Attribute helpers for manual `GhostTable*` composition inside themed `GhostDataTable`.                             |
| `GhostDataTableSize`, `GhostDataTableVariant`, … | `packages/themes` + `@ghostvue/vue` type exports | Visual prop unions, `GhostDataTableThemedProps<TData>`, `GhostDataTableThemedExposed<TData>`, and `DataTable*`.    |

#### Themed `GhostDataTable` props and host contract

```ts
export type GhostDataTableSize = 'sm' | 'md'
export type GhostDataTableVariant = 'plain' | 'card'

export interface GhostDataTableThemedProps<
  TData,
> extends GhostDataTableProps<TData> {
  /**
   * Cell padding, typography, and embedded control density. Default `'md'`
   * omits `data-size` so CSS treats an absent hook as `'md'`.
   * @default 'md'
   */
  size?: GhostDataTableSize
  /**
   * Outer surface treatment. `'plain'` omits `data-variant` (flush rules only);
   * `'card'` sets `data-variant="card"` for an elevated bordered container.
   * @default 'plain'
   */
  variant?: GhostDataTableVariant
  /**
   * Pins column headers (`thead th`) to the block start of the nearest scroll
   * container (`data-sticky-header` when `true`, omitted when `false`).
   * @default false
   */
  stickyHeader?: boolean
}

export interface GhostDataTableThemedExposed<
  TData,
> extends GhostDataTableExposed<TData> {
  /** Outer `.ghost-data-table` wrapper element after mount. */
  readonly element: HTMLElement | null
}
```

**Wrapper invariants:**

- **Real host element for visual hooks:** Headless `GhostDataTable` is
  renderless (`<slot v-bind="slotProps" />`), whereas themed `GhostDataTable`
  renders a single outer
  `<div class="ghost-data-table ghost-themed-scope" data-part="root" data-themed>`
  around the headless root. Including `.ghost-themed-scope` on the host
  automatically themes every nested Ghost primitive rendered inside the table
  (`GhostTable`, `GhostCheckbox`, `GhostInput`, `GhostEmptyState`, and a
  co-located `GhostPagination`) without requiring `@ghostvue/vue` to import
  `@ghostvue/themes`.
- **`ariaLabel` / `ariaLabelledby` routing (axe `aria-prohibited-attr` guard):**
  `ariaLabel` and `ariaLabelledby` are declared props forwarded exclusively to
  the inner headless `GhostDataTable` (landing on the native `<table>` via
  `tableRootProps`). They must **never** be duplicated onto the outer generic
  `<div class="ghost-data-table">`, which has no ARIA role.
- **Attribute merge and generics:** Consumer `class`, `style`, and other
  non-prop attributes merge onto `.ghost-data-table` without overwriting
  `ghost-data-table`, `ghost-themed-scope`, `data-part="root"`, or
  `data-themed`. Generic `defineComponent` signatures in
  `packages/themes/src/ghost-data-table*.ts` must preserve `<TData>` on
  `GhostDataTable` and `<TColumns extends readonly DataTableTableColumnRef[]>`
  on `GhostDataTableTable` and `GhostDataTablePreset` under `tsc` declaration
  emit and `vue-tsc`.
- **Standalone themed child wrappers:** Themed `GhostDataTableTable` and themed
  `GhostDataTablePreset` also wrap or mark their output with
  `.ghost-themed-scope` (`display: contents` when wrapping) and `data-themed=""`
  so they render themed even when placed inside a headless `GhostDataTable` from
  `@ghostvue/vue`.

#### Worked themed example

```vue
<script setup lang="ts">
import { ref } from 'vue'
import {
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  GhostPagination,
  defineDataTableColumns,
  type DataTableRowId,
} from '@ghostvue/themes'

interface Invoice {
  id: string
  customer: string
  amount: number
}

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('amount', { header: 'Amount' }),
]

const invoices = ref<Invoice[]>([
  { id: 'inv-1', customer: 'ACME Corp', amount: 1200 },
  { id: 'inv-2', customer: 'Globex', amount: 980.5 },
])
const globalFilter = ref('')
const selectedRowIds = ref<DataTableRowId[]>([])
const pagination = ref({ pageIndex: 1, pageSize: 10 })
</script>

<template>
  <GhostDataTable
    v-model:global-filter="globalFilter"
    v-model:selected-row-ids="selectedRowIds"
    v-model:pagination="pagination"
    :data="invoices"
    :columns="columns"
    :get-row-id="(row) => row.id"
    enable-row-selection
    enable-row-expansion
    variant="card"
    size="sm"
    sticky-header
    aria-label="Invoices"
  >
    <GhostDataTablePreset
      :columns="columns"
      :layout-slots="['toolbarEnd', 'bulkActions', 'footer']"
      empty-title="No matching invoices"
      search-label="Search invoices"
    >
      <template #toolbarEnd>
        <GhostButton size="sm" variant="outline" tone="neutral">
          Export CSV
        </GhostButton>
      </template>
      <template #bulkActions="{ selectedCount, clearSelection }">
        <span>{{ selectedCount }} selected</span>
        <GhostButton
          size="sm"
          variant="ghost"
          tone="neutral"
          @click="clearSelection"
        >
          Clear selection
        </GhostButton>
      </template>
      <template #amount="{ value }">{{ value.toFixed(2) }} USD</template>
      <template #detail="{ row }">Invoice {{ row.id }} line items</template>
      <template
        #footer="{ pagination: page, pageCount, rowCount, setPageIndex }"
      >
        <span>{{ rowCount }} total</span>
        <GhostPagination
          size="sm"
          :model-value="page.pageIndex"
          :page-count="pageCount"
          aria-label="Invoice pages"
          @update:model-value="setPageIndex"
        />
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
</template>
```

### Styling hooks and CSS architecture (`packages/themes/src/ghost-data-table.css`)

#### Complete `data-*` and ARIA styling-hook map

| Surface                 | Selector / attribute                                           | Condition / values                                                              |
| ----------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Themed root container   | `.ghost-data-table[data-themed]`, `data-part="root"`           | Always on themed `GhostDataTable`; carries `.ghost-themed-scope`                |
| Root density            | `data-size="sm"`                                               | Set when `size === 'sm'`; omitted for default `'md'`                            |
| Root surface variant    | `data-variant="card"`                                          | Set when `variant === 'card'`; omitted for default `'plain'`                    |
| Root sticky header      | `data-sticky-header=""`                                        | Set when `stickyHeader === true`; omitted when `false`                          |
| Root disabled state     | `data-state="disabled"`                                        | Set on themed root when `disabled === true`; omitted otherwise                  |
| Preset header bar       | `.ghost-data-table-header`, `data-part="header"`               | Rendered for visible search or a supplied, enabled toolbar slot                 |
| Preset header slots     | `data-part="toolbar-start"`, `"search"`, `"toolbar-end"`       | Direct children of `[data-part="header"]` when respective slot/search on        |
| Preset bulk-actions bar | `.ghost-data-table-bulk-actions`, `data-part="bulk-actions"`   | Rendered for enabled `bulkActions` with a slot and a nonempty enabled selection |
| Preset footer bar       | `.ghost-data-table-footer`, `data-part="footer"`               | Rendered when `footer` is enabled and supplied                                  |
| Table root              | `table.ghost-table[data-ghost-data-table]`, `data-part="root"` | Native `<table>` (`aria-busy="true"` while `loading`, omitted otherwise)        |
| Column header cell      | `th.ghost-table-header-cell`, `data-part="header-cell"`        | `scope="col"`; `aria-sort` + `data-sort="asc" \| "desc"` on sorted column       |
| Sort button             | `button[data-part="sort-button"]`                              | Sortable `<th>` control in `GhostDataTableTable` / `GhostDataTablePreset`       |
| Default sort indicator  | Themed sort button `::after`                                   | Decorative CSS mark painted by `@ghostvue/themes`                               |
| Expand button           | `button[data-part="expand-button"]`                            | Row disclosure toggle (`aria-expanded="true" \| "false"`)                       |
| Selected data row       | `tr.ghost-table-row[data-selected="true"]`                     | Boolean hook on selected body row (omitted when unselected)                     |
| Expanded data row       | `tr.ghost-table-row[data-expanded="true"]`                     | Boolean hook on expanded body row (independent of `data-selected`)              |
| Detail row              | `tr.ghost-table-row[data-detail-row="true"]`                   | Expansion detail `<tr>` (`data-part="row"` retained)                            |

#### Cascade layer, opt-in scoping, and child-combinator isolation

- **Zero specificity inside `@layer ghostvue-theme`:** Every rule in
  `packages/themes/src/ghost-data-table.css` sits inside `@layer ghostvue-theme`
  wrapped in `:where(...)` (keeping pseudo-elements such as `::after` outside
  `:where(...)` so LightningCSS preserves them). Consumer classes and scoped
  styles win without `!important`.
- **Headless isolation:** Rules must key off `.ghost-data-table[data-themed]`,
  `.ghost-data-table-preset[data-themed]`,
  `.ghost-table[data-ghost-data-table][data-themed]`, or `.ghost-theme
.ghost-data-table` — **never** bare `[data-ghost-data-table]` — because
  `@ghostvue/themes` CSS loads globally on docs and playground pages that also
  render unstyled headless DataTable examples.
- **Child-combinator part targeting:** Table section, row, cell, and header
  button selectors must step through direct child combinators (`> .ghost-table`,
  `> :is(.ghost-table-scroll-container) > .ghost-table`,
  `> .ghost-table-head > .ghost-table-row > .ghost-table-header-cell`,
  `> .ghost-table-body > .ghost-table-row > :is(.ghost-table-cell,
.ghost-table-header-cell)`). A nested `GhostTable` rendered inside an expanded
  `#detail` panel or custom cell must not inherit outer `data-selected`,
  `data-sticky-header`, `data-size="sm"`, or sort-header rules.
- **Variant and density token mapping:**
  - `variant="plain"` (default): vertical flex/grid stack (`gap:
var(--ghost-space-gap-md)`), flush borders from `ghost-table.css`.
  - `variant="card"` (`[data-variant='card']`): `--ghost-elevation-1-bg`,
    `var(--ghost-border-hairline-width) solid var(--ghost-elevation-1-border)`,
    `border-radius: var(--ghost-radius-lg)`,
    `box-shadow: var(--ghost-elevation-1-shadow),
var(--ghost-elevation-1-highlight)`. `[data-part="header"]`,
    `[data-part="bulk-actions"]`, and `[data-part="footer"]` use inset padding
    (`--ghost-space-inset-sm` / `--ghost-space-inset-md`) and hairline block
    dividers (`--ghost-border-default`) flush with the table edges.
  - `size="sm"` (`[data-size='sm']`): table font-size `--ghost-type-size-sm`,
    header/body cell padding `--ghost-space-inset-xs` block and
    `--ghost-space-inset-sm` inline, and `--ghost-control-size-sm-*` sizing on
    sort/expand controls and default preset search input (preserving
    `--ghost-control-touch-min` on coarse pointers).
  - `stickyHeader` (`[data-sticky-header]`): sets `position: sticky;
inset-block-start: 0; z-index: 1` on column header cells (`thead >
.ghost-table-row > .ghost-table-header-cell`) with opaque
    `--ghost-surface-muted-bg` (`Canvas` in `forced-colors: active`) and an
    inset block-end hairline `box-shadow` (`inset 0 calc(-1 *
var(--ghost-border-hairline-width)) 0 var(--ghost-border-default)`) so header
    dividers stay visible over scrolled rows under `border-collapse: collapse`.

#### Single-sort header button indicator (`0.1.0`)

- **Interactive target:** `.ghost-table-header-cell > button` (covering both
  `[data-part="sort-button"]` in `GhostDataTableTable` / `GhostDataTablePreset`
  and manual `<button v-bind="getSortButtonProps(id)">` compositions) fills the
  header cell inline axis (`display: inline-flex`, `align-items: center`,
  `gap: var(--ghost-space-gap-xs)`) with the label and the mark packed
  together at the start. The button overhangs the cell's content box by its
  own inline padding (`inline-size: calc(100% + 2 *
var(--ghost-space-inset-xs))`, `margin-inline: calc(-1 *
var(--ghost-space-inset-xs))`), so the label starts on the same edge as the
  column's cell text. It inherits semibold header typography, resets
  native button chrome (`appearance: none; border: 0; background: transparent`),
  and applies a hover state layer (`color-mix(in oklch, var(--ghost-surface-fg)
calc(100% * var(--ghost-state-layer-hover)), transparent)`) when
  `:not(:disabled)`.
- **Focus ring:** `:focus-visible` draws
  `outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color)`
  with `outline-offset: calc(-1 * var(--ghost-focus-ring-width))` inside the
  button box so adjacent `<th>` borders, `overflow-x: auto` scroll containers,
  and `stickyHeader: true` never clip the indicator.
- **Default artwork belongs to `@ghostvue/themes`** ([ADR 0013](../adr/0013-icon-strategy.md)).
  In the themed table scope, paint a decorative mark on the sort button's
  `::after` with empty CSS content and `currentColor`. Use the parent
  `th[data-sort]` to distinguish the unsorted bidirectional mark from the
  ascending and descending chevrons. Size it with `--ghost-action-icon-size`.
  The unsorted mark uses `--ghost-text-subtle` and strengthens on hover or
  focus. Sorted headers use `--ghost-surface-fg` text, a `--ghost-text-primary`
  mark, and an accent bottom border. In forced colors keep the direction
  visible in `ButtonText` (`GrayText` when disabled) and draw the focus outline
  in `Highlight`. The header's `aria-sort` communicates direction to assistive
  technology. The CSS adds no text to the button's accessible name.
- Apply the default only to a sort control with the `data-part="sort-button"`
  hook. Manual compositions can opt in on their button. A consumer-supplied
  decorative child marked `data-part="sort-indicator"` suppresses the default
  on that button. Bare headless renderers supply the hook and label only.
  Loading the stylesheet outside a themed scope leaves them unadorned.

#### Row selection wash and `forced-colors` `SelectedItem` mapping

- **Standard light and dark mode wash:**
  - Applied to direct cells of selected data rows
    (`> .ghost-table-body > .ghost-table-row[data-selected='true'] >
:is(.ghost-table-cell, .ghost-table-header-cell)`):
    `background-color: color-mix(in oklch, var(--ghost-action-primary-bg)
calc(100% * var(--ghost-state-mix-soft)), var(--ghost-surface-bg))` with
    `color: var(--ghost-surface-fg)`. Pairing `--ghost-surface-fg` against the
    soft primary mix preserves WCAG 2 AA (`>= 4.5:1`) text contrast across
    `default`, `calm`, `vibrant`, and `mono` in both light and dark modes.
  - **Hover layering:** Unselected body rows (`:not([data-selected='true']):not([data-detail-row])`)
    apply `--ghost-surface-subtle-bg` on `:hover` (when the table is not
    disabled). Selected rows deepen slightly on `:hover` by combining
    `--ghost-state-mix-soft` with `--ghost-state-layer-hover` so pointer
    tracking remains visible across selected runs.
  - **Non-color distinction:** Selection is never conveyed by row tint alone:
    the checked `GhostCheckbox` provides explicit state and shape, and the first
    cell (`:first-child`) carries an inset inline-start accent bar
    (`box-shadow: inset var(--ghost-focus-ring-width) 0 0
var(--ghost-border-primary)` in LTR; mirrored in RTL via logical
    `border-inline-start` or `dir`-aware inset shadow without shifting cell
    width).
  - **Bulk-actions bar & detail rows:** `[data-part="bulk-actions"]` uses the
    same soft primary surface tint (`--ghost-surface-muted-bg` / soft primary
    mix with `--ghost-surface-fg` text). Detail rows
    (`tr.ghost-table-row[data-detail-row='true'] > .ghost-table-cell`) use
    `--ghost-surface-subtle-bg` so expanded content reads as an inset panel
    distinct from selected data rows.
- **`@media (forced-colors: active)` (`SelectedItem` / `SelectedItemText`):**
  - Windows Contrast Themes strip `color-mix(...)` washes back to `Canvas`. To
    preserve row-level selection visibility across wide tables, direct cells of
    selected data rows (`> .ghost-table-body >
.ghost-table-row[data-selected='true'] > :is(.ghost-table-cell,
.ghost-table-header-cell)`) map explicitly to CSS Color 4 system selection
    colors:
    - `background-color: SelectedItem;`
    - `color: SelectedItemText;`
    - `border-block-end-color: CanvasText;`
    - `forced-color-adjust: none;` on the selected cell surface so the user
      agent does not backplate cell text with `Canvas`.
  - **Nested interactive controls inside `SelectedItem` rows:** Interactive
    descendants inside selected cells (`button`, `input`, `select`, `textarea`,
    `a[href]`, `[tabindex]:not([tabindex='-1'])`) restore system control
    painting (`forced-color-adjust: auto`, or explicit `ButtonFace` /
    `ButtonText` on themed buttons/checkboxes and `LinkText` on links), and
    `:focus-visible` outlines drawn directly against a `SelectedItem` cell
    background use `outline-color: SelectedItemText` so keyboard focus never
    disappears into the selected row fill.

#### `[aria-busy="true"]` loading behavior

- **Semantic contract:** Passing `:loading="true"` to `GhostDataTable` sets
  `aria-busy="true"` on `<table data-ghost-data-table>` via `tableRootProps`
  (omitted when `loading` is `false`).
- **In-place visual feedback without focus loss:**
  - While `table[data-ghost-data-table][aria-busy='true']` is present, mounted
    `<thead>` and `<tbody>` rows stay in the DOM at their current geometry (zero
    height collapse or column reflow).
  - Keep body text, backgrounds, and enabled controls at their resting contrast
    throughout loading. Keep the body at full opacity in every theme and mode.
    Show progress with a block-end accent hairline on the header. It may animate
    under `prefers-reduced-motion: no-preference`. Keep it static under
    `prefers-reduced-motion: reduce` and use `Highlight` in forced colors.
- **Interaction invariant during `loading`:** `aria-busy="true"` **must not**
  set `disabled`, `inert`, or `pointer-events: none` on sort buttons, search
  inputs, checkboxes, expand buttons, or pagination controls unless `:disabled="true"`
  is also passed. Keeping controls focusable and operable while a fetch is in
  flight prevents focus from dropping to `<body>` after a keyboard sort/filter
  commit and preserves superseding queries guarded by
  `useGhostDataTableServerRequest()` (including Browser **Back** and
  `retry()`).
- **Initial empty load & live announcements:** For first-load empty tables
  (`data.length === 0 && loading`), consumers may render `GhostSkeleton` rows in
  manual compositions (per [`GhostSkeleton`](/specs/skeleton)), while
  `GhostDataTablePreset` keeps `<thead>` mounted with `aria-busy="true"` on
  `<table>`. Async completion announcements remain a consumer-owned polite live
  region (`role="status"`), never `aria-live` on `<table>` or `<tbody>`.

### Keyboard, focus parity, RTL, touch, and motion

- **Exact keyboard parity with headless `@ghostvue/vue`:** Native `<table>`
  semantics only (no `role="grid"` or arrow-key cell roving). `Tab` /
  `Shift+Tab` traverses in DOM order: `#toolbarStart` → `#search` (independent
  `Tab` stop) → `#toolbarEnd` → `#bulkActions` (when `selectedCount > 0`) →
  named horizontal scroll container (only when `containHorizontal` is `true`) →
  header select-all `GhostCheckbox` → sortable header `<button>`s → body row
  checkboxes, expand `<button>`s, cell controls, and expanded `#detail` controls
  → `#footer` (`GhostPagination`). `Space` toggles checkboxes (`Enter` does not);
  `Enter` and `Space` activate sort and expand buttons.
- **Focus restoration invariants (both required in browser tests):**
  1. **Detail row collapse:** When an expanded row collapses while
     `document.activeElement` is inside its `#detail` row, focus moves to that
     row's expand `<button>` (`useDataTableDetailRowFocus`).
  2. **Bulk-actions dismissal:** When `[data-part="bulk-actions"]` unmounts
     because `selectedCount` transitions from `> 0` to `0` (for example, the
     user activates a "Clear selection" button wired to `clearSelection()`) while
     `document.activeElement` is inside `[data-part="bulk-actions"]`,
     `GhostDataTablePreset` moves focus on `nextTick` to the table's header
     select-all checkbox input (when mounted and not disabled) so focus is never
     stranded on `document.body`.
- **RTL, touch targets, and reduced motion:**
  - `ghost-data-table.css` uses CSS logical properties (`inline-size`,
    `block-size`, `padding-inline`, `padding-block`, `border-block-end`,
    `border-inline-start`, `inset-block-start`, `text-align: start`) so
    `dir="rtl"` mirrors layout, sort-button alignment, and selection indicators
    with zero physical `left` / `right` overrides.
  - Sort buttons, expand buttons, checkboxes, and default preset inputs respect
    `--ghost-control-touch-min` (`2.75rem` on coarse pointers via semantic
    control tokens).
  - Transitions use `--ghost-action-duration` / `--ghost-motion-fade-duration`
    and disable non-essential motion under `@media (prefers-reduced-motion:
reduce)`.

### Wave 2 (`#333`) acceptance tests and component-gate checklist

Wave 2 implementation ([#333](https://github.com/zprue743/ghostvue/issues/333))
must satisfy every check below alongside existing phase-one tests:

1. **Headless `GhostDataTablePreset` unit & type tests (`@ghostvue/vue`):**
   - Enable each layout slot being exercised through `layoutSlots`.
     `#toolbarStart` and `#toolbarEnd` render inside `[data-part="header"]`
     before and after `[data-part="search"]`; `[data-part="header"]` omits when
     search is hidden and both toolbar slots are absent; default search stays
     outside any `role="toolbar"`.
   - `#bulkActions` stays unmounted when `selectedCount === 0` or
     `enableRowSelection === false`, mounts when `selectedCount > 0`, receives
     `{ selectedRowIds, selectedCount, clearSelection }` (including cross-page
     ids when `manualPagination: true`), `clearSelection()` clears selection (and
     is a no-op when `disabled: true`), and activating `clearSelection()` while
     focused inside `[data-part="bulk-actions"]` moves focus to the header
     select-all checkbox.
   - `#footer` receives `{ pagination, pageCount, rowCount, setPageIndex }` and
     `setPageIndex` commits through the root (`v-model:pagination` + single
     `stateChange` when `manualPagination: true`).
   - In both presets, parameterize compatibility cases over `toolbarStart`,
     `toolbarEnd`, `bulkActions`, `footer`, `emptyDescription`, and
     `emptyActions`. With the prop omitted, a slot
     matching a column id receives only its original typed cell context.
     Verify a legacy numeric `#footer="{ value }"` can call `value.toFixed(2)`
     and renders once per row. Start with no columns, insert the column,
     reorder it, then remove it. No layout region mounts or invokes that slot.
   - With only `bulkActions` enabled, keep the colliding `footer` cell slot
     while showing and dismissing the selection bar. With `footer` explicitly
     enabled, check its typed pagination props and one footer invocation per
     render. A column named `footer` uses its `cell` hook or value fallback.
     Use positive and negative `vue-tsc` fixtures for the two slot signatures.
2. **Themed wrapper unit, SSR, export, and generic type tests
   (`@ghostvue/themes`):**
   - `GhostDataTable` renders `.ghost-data-table.ghost-themed-scope[data-part="root"][data-themed]`;
     defaults (`size="md"`, `variant="plain"`, `stickyHeader=false`,
     `disabled=false`) omit `data-size`, `data-variant`, `data-sticky-header`,
     and `data-state`; non-defaults set `data-size="sm"`, `data-variant="card"`,
     `data-sticky-header=""`, and `data-state="disabled"`.
   - `ariaLabel` and `ariaLabelledby` render on the native `<table>` only (never
     on `.ghost-data-table`).
   - Consumer `class` and `style` merge cleanly on `GhostDataTable`,
     `GhostDataTableTable`, and `GhostDataTablePreset`; all six `v-model`s,
     `stateChange`, and all 16 `GhostDataTableExposed<TData>` methods plus
     `element` work through a template ref.
   - `@ghostvue/themes` re-exports `GhostDataTable`, `GhostDataTableTable`,
     `GhostDataTablePreset`, `defineDataTableColumns`, `useGhostDataTable`,
     `useGhostDataTableServerRequest`, the five `getDataTable*Props` helpers,
     and public types (`pnpm published-exports` and `pnpm exports:check` green).
   - Generic `vue-tsc` type tests for `@ghostvue/themes` verify
     `defineDataTableColumns<Invoice>()` column cell slot typing
     (`value.toFixed(2)` valid, `@vue-expect-error` on `value.toUpperCase()`),
     typed `#detail="{ row }"`, `#bulkActions`, and `#footer`.
   - `expectSsrHydration` passes with zero warnings on themed `GhostDataTable` +
     `GhostDataTablePreset` with sort, selection, expansion, `#toolbarStart`,
     `#toolbarEnd`, `#bulkActions`, and `#footer`.
   - Headless isolation check: mounting `@ghostvue/vue` `GhostDataTable` on a
     page where `@ghostvue/themes` CSS is loaded applies no `[data-themed]`
     hook or themed wrapper element. For both headless renderers verify a
     sortable header has the button hook and accessible label with no default
     artwork. In the themed equivalents check all three visual sort states,
     identical accessible names, and suppression of the CSS mark when a manual
     sort button supplies its own decorative indicator.
3. **Browser (`Playwright`), accessibility (`@axe-core/playwright`), and
   `forced-colors` tests:**
   - Keyboard and real focus (`toBeFocused()`): full `Tab` traversal across
     `#toolbarStart`, `#search`, `#toolbarEnd`, `#bulkActions`, select-all
     checkbox, sort buttons, row checkboxes, expand buttons, and `#footer`
     `GhostPagination`; `Enter` and `Space` cycle single-sort (`none → asc →
desc → none`) while focus stays on the sort `<button>` and `aria-sort` /
     `data-sort` update on `<th>`; `Space` toggles row selection (`data-selected="true"`);
     collapsing an open `#detail` row from inside restores focus (`toBeFocused()`)
     to the row expand button; activating `clearSelection` inside `#bulkActions`
     restores focus (`toBeFocused()`) to the header select-all checkbox.
   - `[aria-busy="true"]` loading parity: toggling `:loading="true"` sets
     `aria-busy="true"` on `<table>`, keeps rows and headers mounted without
     dropping `toBeFocused()` from an active sort button or search input, and
     still permits superseding query actions. In each preset theme, light and
     dark, measure busy-state body text and enabled control text against their
     composited backgrounds (at least 4.5:1 for normal text). Include a selected
     row and a focused control. Require at least 3:1 against adjacent colors
     for the visual cues identifying enabled controls and their focus. Verify
     the body stays at full opacity and the header cue respects reduced motion.
   - Forced-colors verification (`page.emulateMedia({ forcedColors: 'active' })`):
     selected row cells (`tr[data-selected="true"] > td`) resolve computed
     `backgroundColor` and `color` to `SelectedItem` and `SelectedItemText`
     (distinct from unselected rows), and a focused control inside a selected
     row retains a contrasting visible outline.
   - RTL verification (`dir="rtl"`): logical layout and sort/selection chrome
     mirror without horizontal overflow or clipped focus rings.
   - Zero `@axe-core/playwright` violations across `plain` and `card` variants,
     `sm` and `md` sizes, `stickyHeader`, selected + expanded rows,
     `aria-busy="true"`, and empty states in light and dark modes.
   - Linux container visual baselines updated via `pnpm test:visual:docker`.
4. **Manifests, registries, docs, and release metadata (`#333`):**
   - Update `docs/components/data-table-spec.md` frontmatter (`packages` adds
     `'@ghostvue/themes'`, `manifests` adds
     `packages/themes/manifests/ghost-data-table*.manifest.json`, and
     `approval.evidence` records @zprue743's `#316` approval).
   - Run `pnpm manifests:write` and `pnpm registries:write`; add themed examples
     in `examples/data-table/` and `packages/vue/registry/data-table.registry.json`;
     document themed usage and preset slots in `docs/components/data-table.md`;
     update only the DataTable row in `docs/roadmap.md`; include minor
     Changesets for `@ghostvue/vue` and `@ghostvue/themes`.

## Decisions recorded (@zprue743, PR #265 review)

| Topic                   | Decision                                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Architecture            | Option A: composable + native `GhostTable`                                                                                |
| `getRowId`              | Required in every build                                                                                                   |
| Filter debouncing       | Consumer-owned                                                                                                            |
| Themed `GhostDataTable` | **Not** in phase one; headless examples first                                                                             |
| Benchmark thresholds    | Informational until repeated CI runs show variance                                                                        |
| Server `stateChange`    | One emit per user action with full `query`                                                                                |
| Local select-all        | `getPrePaginationRowModel()` (all filtered rows, not current page only)                                                   |
| Server selection        | No prune on page change; select-all = `getRowModel()` visible subset                                                      |
| Filtering defaults      | Case-insensitive OR global / AND column; clear `''`/`null`/`undefined`; skip `null`/`undefined` cell values in text match |
| Filter pagination reset | page → 1 only when `manualFiltering: true`; page-local filter keeps page                                                  |
| Selection pruning       | Auto-prune only when both `manualPagination` and `manualFiltering` are `false` (source `data` change)                     |
| Full-local filter clamp | Keep `pageIndex`, then clamp to last valid page when filtered count shrinks (@zprue743, post-rebase)                      |
| `pageIndex` clamping    | After `pageCount` changes, clamp when `pageIndex > pageCount`; `rowCount === 0` → page 1                                  |
| Local `data` refresh    | Clamp `pageIndex` on `data` reference change; do not reset to page 1 unconditionally                                      |
| Server **Retry**        | Expose **`retry()`** — one `stateChange` with same `query`, new internal `requestId`                                      |
| Server clamp fetch      | When server `pageCount` forces `pageIndex` down, **one** `stateChange` with clamped pagination                            |
| Preset LOC              | `GhostDataTablePreset` keeps invoice-parity apps **≤ 95** non-blank consumer lines with typed columns                     |
| Reference axe           | **Zero** violations on reference fixture table scope (implementation acceptance)                                          |

### Naming decisions kept before 1.0 (zprue743, 2026-12-01)

App-builder feedback on 0.2.0 flagged two names that work as specified but
surprised a first-time user. Both are **kept as specified**, with no rename and
no deprecation path. The DataTable page explains each where a reader first
meets it.

| Topic                  | Decision                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Preset toolbar slots   | **Kept.** `#toolbar` stays always on; `#toolbarStart` and `#toolbarEnd` stay opt-in through `layoutSlots` so a column id can never collide with a layout region. A single toolbar API with namespaced column slots (`#cell:status`) was considered and not adopted. The [preset layout slots](./data-table.md#preset-layout-slots) section explains the opt-in before the first toolbar example. |
| `pageIndex` is 1-based | **Kept.** `pagination.pageIndex` stays 1-based to match `GhostPagination`, and is not renamed to `page` or `pageNumber`. The guide states "1-based" where `pageIndex` first appears and in the `pagination` and `defaultPagination` prop descriptions.                                                                                                                                           |

## Open architectural questions

The benchmark thresholds remain informational until CI variance supports promoting them to gates in `pnpm verify`.

## Side-by-side results (PrimeVue prototype)

**Gate status:** Exercise **completed** (throwaway prototype,
[PR #269](https://github.com/zprue743/ghostvue/pull/269),
[`prototypes/datatable-primevue/FINDINGS.md`](https://github.com/zprue743/ghostvue/blob/cursor/gho-35-primevue-prototype/prototypes/datatable-primevue/FINDINGS.md)).
This evidence did **not** auto-approve the spec; @zprue743 approved in chat on
2026-11-23 (recorded in [PR #272](https://github.com/zprue743/ghostvue/pull/272))
to promote it to **`specStatus: approved`**.

| Dimension            | Finding                                                                                                                                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Consumer LOC         | Manual headless **(b)** was **171** vs Prime **95**; **`GhostDataTablePreset` (a′) targets ≤ 95** with **~44** lines in the spec example — **better than Prime on LOC** when using the preset path        |
| Typing               | **Ghost exceeds Prime:** `defineDataTableColumns` catches `amount.toFixed` / rejects `toUpperCase`; Prime `field` strings do not catch renamed keys at compile time                                       |
| Behavior             | **Ghost exceeds Prime:** coalesced `stateChange`, page-local page 4, local `getPrePaginationRowModel()` select-all — intentional, not Prime defaults (page-scoped select-all, paginator reset on filter). |
| a11y                 | Keyboard approval script passes; implementation must hit **zero axe** on the reference fixture (stricter than prototype stub run).                                                                        |
| Perf (informational) | Stub harness ~15–62ms sort/filter at 1k–10k rows; directional only, not CI gates                                                                                                                          |

Prototype uses **local stubs**, not shipped `@ghostvue/vue`; numbers validate spec
intent, not production bundle performance.

## Child work decomposition

| Child issue                                                                                                          | Scope                                                                                 | Complexity |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------- |
| **Done:** GhostVue vs PrimeVue prototype ([PR #269](https://github.com/zprue743/ghostvue/pull/269))                  | Evidence folded into spec; prototype PR closed unmerged                               | —          |
| DataTable core types and local processing pipeline                                                                   | `useGhostDataTable`, manual matrix, row models                                        | High       |
| `defineDataTableColumns` + column type tests                                                                         | Typed `value` / `getValue`, CI type tests                                             | Medium     |
| `GhostDataTableTable` default renderer                                                                               | Basic example (a), `#columnId` slots                                                  | Medium     |
| **`GhostDataTablePreset`** (invoice parity, ≤95 LOC)                                                                 | Example (a′), wired a11y + interaction helpers                                        | Medium     |
| GhostDataTable headless root and GhostTable composition                                                              | Slot bindings, example (b), SSR                                                       | Medium     |
| Interaction prop helpers                                                                                             | Sort / select / expand bindings + focus-on-collapse                                   | Medium     |
| Server router example + Back/Retry tests                                                                             | `server-invoices-router.vue`, race tests                                              | High       |
| Column sorting UI and header a11y                                                                                    | Single-column sort, `aria-sort`                                                       | Medium     |
| Filtering model and toolbar composition docs                                                                         | Conditional page reset vs `manualFiltering`                                           | Low        |
| Pagination integration                                                                                               | `rowCount`, empty → page 1, `GhostPagination`                                         | Low        |
| Row selection (local + server)                                                                                       | Select-all rules, no server prune, cross-page tests                                   | High       |
| Row expansion rows                                                                                                   | Detail `<tr>`, server no-prune                                                        | Medium     |
| Server mode and async guard                                                                                          | Coalesced `stateChange`, full `query`, stale guard tests                              | Medium     |
| Performance benchmark harness                                                                                        | Vitest bench, sort/page regression counters                                           | Low        |
| **Deferred:** PrimeVue 10k browser comparison                                                                        | `docs/contributing/data-table-benchmark-comparison.md`                                | Medium     |
| Headless docs and executable examples                                                                                | `data-table.md`, `examples/data-table/`                                               | Medium     |
| **Spec (`0.1.0`):** Themed GhostDataTable addendum ([#316](https://github.com/zprue743/ghostvue/issues/316))         | Single-sort themed contract + preset layout slots (gates `#333`)                      | Medium     |
| **Wave 2 (`0.1.0`):** Themed GhostDataTable implementation ([#333](https://github.com/zprue743/ghostvue/issues/333)) | `@ghostvue/vue` preset slots + `@ghostvue/themes` wrappers & CSS                      | High       |
| **Approved:** Multi-column sort spec ([#317](https://github.com/zprue743/ghostvue/issues/317), GHO-250)              | Approved `0.3.0` addendum specifies opt-in multi-column sorting via `enableMultiSort` | Medium     |
| **Approved:** [Header filter-control amendment](#header-filter-control-amendment)                                    | Opt-in `headerControls` and `#headerControl` on both renderers                        | Medium     |
| **Deferred:** Virtualization spec                                                                                    | Scroll + a11y                                                                         | High       |
| **Approved:** [Query-wide server selection amendment](#query-wide-server-selection-amendment)                        | Opt-in `selection` v-model: filter query plus excluded ids, no id download            | High       |
| **Approved:** [Default expand mark amendment](#default-expand-mark-amendment)                                        | Painted themed expand chevron, `expand-glyph` hook, opt-in `#expandIndicator` slot    | Low        |
| **Approved:** Flat grid keyboard spec (GHO-252)                                                                      | [Data grid spec](/specs/data-grid) (approved); treegrid deferred                      | High       |

Parent **GHO-35** records specification approval at **`specStatus: approved`**
(@zprue743 approved in chat on 2026-11-23; recorded in
[PR #272](https://github.com/zprue743/ghostvue/pull/272)).

## Multi-column sort specification (GHO-250, approved for 0.3.0) {#multi-column-sort-specification-gho-250-proposed-for-0-3-0}

> [!IMPORTANT]
> **Approved for 0.3.0.** On 2026-11-29, @zprue743 approved all five decisions below
> and deferred the per-column override. [PR #367](https://github.com/zprue743/ghostvue/pull/367)
> introduced the proposal for [#317](https://github.com/zprue743/ghostvue/issues/317).
> The default remains phase-one single-column sorting.

### Purpose and scope

Real admin and financial tables frequently sort by a primary grouping key and a
secondary tie-breaker (for example, `status` ascending, then `amount`
descending). Phase one intentionally capped `sorting: DataTableColumnSort[]` at
one entry (`slice(0, 1)`) while keeping the public array shape so multi-column
sorting can be enabled additively behind `enableMultiSort`.

This addendum defines the `0.3.0` behavioral, API, keyboard, pointer, and
assistive-technology contract when `enableMultiSort` is `true`, preserving
100% backwards compatibility when `enableMultiSort` is omitted or `false`.

**Non-goals for `0.3.0` multi-sort:**

- Spreadsheet `role="grid"` navigation or arrow-key cell traversal (still native
  `<table>` + `Tab` order per [ADR 0014](../adr/0014-datatable-phase-one-architecture.md)).
- Built-in multi-sort toolbar UI, drag-to-reorder sort pills, or opinionated
  popover sort builders (consumers can compose those via `setSorting`,
  `toggleSorting`, and `clearSorting`).
- Breaking changes to `DataTableColumnSort` or `DataTableQueryState`.

### Public API additions

All additions to `@ghostvue/vue` are additive and backwards-compatible with the
phase-one contracts in `packages/vue/src/ghost-data-table.ts`.

#### Options and props

Additions to `UseGhostDataTableBaseOptions<TData>` and `GhostDataTableProps<TData>`:

| Option / Prop          | Type                                              | Default                     | Contract                                                                                                                                                      |
| ---------------------- | ------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enableMultiSort`      | `boolean`                                         | `false`                     | Opts the table into multi-column sorting. When `false`, behavior is identical to phase one (`sorting` capped to 1 entry; no priority badges or descriptions). |
| `maxMultiSortColCount` | `number \| undefined`                             | `undefined`                 | Optional cap (`>= 1`, integer) on simultaneous sorted columns when `enableMultiSort` is `true`. `undefined` allows sorting by any number of sortable columns. |
| `isMultiSortEvent`     | `(event: MouseEvent \| KeyboardEvent) => boolean` | `(event) => event.shiftKey` | Predicate evaluated when a header sort control activates with an event. Ignored when `enableMultiSort` is `false`.                                            |

- **Invalid `maxMultiSortColCount`:** Values `< 1` or non-finite values normalize
  to `1` (minimum meaningful bound; values with fractional parts use
  `Math.floor`). When `maxMultiSortColCount === 1` and `enableMultiSort: true`,
  at most one column may be active at a time.
- **No `Shift`-locking requirement:** Consumers wanting additive multi-sort on
  every click (for example, touch-first or screen-reader-heavy tables without
  modifier keys) can pass `:is-multi-sort-event="() => true"`.

#### Localized accessibility strings (preset & default renderer)

Additions to `GhostDataTableTableProps` and `GhostDataTablePresetProps` (with
defaults matching GhostVue's existing callback convention in
`GhostDataTablePresetProps`):

```ts
interface DataTableSortDescriptionContext {
  columnId: string
  label: string
  direction: 'asc' | 'desc'
  /** 1-based priority rank (1 = primary sort) */
  priority: number
  /** Total active sorted columns */
  total: number
}

interface DataTableSortAnnouncementEntry {
  columnId: string
  label: string
  direction: 'asc' | 'desc'
  /** 1-based priority rank */
  priority: number
}
```

| Prop                    | Type                                                             | Default                                                                                                                                |
| ----------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `sortDescriptionLabel`  | `(ctx: DataTableSortDescriptionContext) => string`               | `({ direction, priority, total }) => \`Sorted ${direction === 'asc' ? 'ascending' : 'descending'}, priority ${priority} of ${total}\`` |
| `sortAnnouncementLabel` | `(entries: readonly DataTableSortAnnouncementEntry[]) => string` | Empty: `'Sorting cleared.'`; non-empty: `'Sorted by Customer ascending (1), then Amount descending (2).'`                              |

#### Composable, slot, and exposed actions

Additions to `UseGhostDataTableReturn<TData>`, `GhostDataTableSlotProps<TData>`,
and `GhostDataTableExposed<TData>`:

| Symbol                                   | Surface                                   | Signature / Type                                          | Contract                                                                                                                                                                          |
| ---------------------------------------- | ----------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getSortIndex(columnId)`                 | Composable, slot props                    | `(columnId: string) => number`                            | Returns **0-based** priority index in `sorting` (`0` = primary, `1` = secondary), or `-1` when unsorted.                                                                          |
| `getSortDirection(columnId)`             | Composable (existing)                     | `(columnId: string) => DataTableSortDirection`            | Extended from `sorting[0]` only to search **all** entries in `sorting` (`'asc' \| 'desc' \| false`).                                                                              |
| `toggleSorting(columnId, multi?)`        | Composable, exposed                       | `(columnId: string, multi?: boolean) => void`             | Existing 1-arg calls stay single-column (`multi = false`). When `enableMultiSort` is `true` and `multi === true`, modifies `columnId` in place/appends.                           |
| `clearSorting()`                         | Composable, slot props, exposed           | `() => void`                                              | Sets `sorting` to `[]` (no-op if already empty). Emits one `stateChange` when `manualSorting` is `true`.                                                                          |
| `header.sortIndex`                       | `DataTableHeader<TData>`                  | `number`                                                  | `0`-based index in `sorting`, or `-1` when unsorted.                                                                                                                              |
| `header.sortPriority`                    | `DataTableHeader<TData>`                  | `number \| undefined`                                     | `1`-based rank (`sortIndex + 1`) when sorted; `undefined` when unsorted.                                                                                                          |
| `header.toggleSort(event?)`              | `DataTableHeader<TData>`                  | `(event?: MouseEvent \| KeyboardEvent) => void`           | Backwards-compatible with `@click="header.toggleSort"` (Vue forwards `$event`) and 0-arg `header.toggleSort()`. Calls `isMultiSortEvent(event)` when `enableMultiSort` is `true`. |
| `getHeaderCellProps(columnId)`           | Slot props, `getDataTableHeaderCellProps` | `DataTableHeaderCellProps`                                | See [Secondary `aria-sort` and AT contract](#secondary-aria-sort-and-at-contract).                                                                                                |
| `getSortButtonProps(columnId, options?)` | Slot props, `getDataTableSortButtonProps` | `(columnId, options?: DataTableSortButtonOptions) => ...` | Extends `DataTableControlLabelOptions` with optional `describedById?: string` (merged with existing/consumer `aria-describedby`, never dropped).                                  |
| `sortAnnouncement`                       | Slot props                                | `string`                                                  | Reactive polite live-region message updated only on user-driven sort actions (empty string on initial SSR/mount and silent URL hydration).                                        |

`DataTableInteractionState` (read by `getDataTableHeaderCellProps` and
`getDataTableSortButtonProps`) gains `enableMultiSort: ComputedRef<boolean>` and
`getSortIndex: (columnId: string) => number` (while keeping `getDataTable*`
pure attribute getters without listeners).

### State model and sorting rules

#### Priority order and normalization

1. **Order = priority:** `sorting[0]` is primary (priority `1`), `sorting[1]` is
   secondary (priority `2`), and so on.
2. **Deduplication:** At most one `DataTableColumnSort` per `column.id`.
   `setSorting(next)` deduplicates by `id` keeping the **first** (highest
   priority) occurrence.
3. **Capacity:**
   - When `enableMultiSort` is `false`: `setSorting(next)` slices to `next.slice(0, 1)`
     (phase-one contract unchanged).
   - When `enableMultiSort` is `true` and `maxMultiSortColCount` is set: `setSorting(next)`
     slices to `next.slice(0, max)`.
4. **Inert when disabled or non-sortable:** `toggleSorting(columnId, multi)` is
   a no-op when `disabled.value` is `true` or `!canSort(columnId)` (same as
   phase one).

#### Multi-sort transition rules

Let `C` be a sortable column (`canSort(C) === true`) and `enableMultiSort === true`:

| Action                         | Current state of `C` in `sorting`  | Next `sorting` state                                                                                                                             |
| ------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Multi** (`multi === true`)   | Unsorted (`index === -1`)          | If under `maxMultiSortColCount`: append `{ id: C, desc: false }` at the end (priority `sorting.length + 1`). At the cap, keep the current sorts. |
| **Multi** (`multi === true`)   | Sorted `asc` at `index`            | Replace entry at `index` in place with `{ id: C, desc: true }` (priority rank unchanged).                                                        |
| **Multi** (`multi === true`)   | Sorted `desc` at `index`           | Remove entry at `index`; all entries with `j > index` shift up by 1 (`priority` decreases by 1).                                                 |
| **Single** (`multi === false`) | Unsorted (`index === -1`)          | Replace entire `sorting` with `[{ id: C, desc: false }]`.                                                                                        |
| **Single** (`multi === false`) | Sole sort (`length === 1`)         | Phase-one cycle: `asc` → `desc` → `[]`.                                                                                                          |
| **Single** (`multi === false`) | Primary (`index === 0`, `len > 1`) | Collapse to single-column sort and advance direction: `asc` → `[{ id: C, desc: true }]`; `desc` → `[]`.                                          |
| **Single** (`multi === false`) | Secondary (`index > 0`, `len > 1`) | Collapse to single-column sort starting ascending: `[{ id: C, desc: false }]`.                                                                   |

#### Local multi-column pipeline (`sortDataTableRows`)

When `manualSorting` is `false`:

- `sortDataTableRows` from `@ghostvue/core/table` accepts the columns,
  `sorting: readonly DataTableColumnSort[]` and the text comparator.
- **Single-column fast path:** When `sorting.length === 1`, execute the existing
  phase-one single-column decorate-and-sort path with zero extra allocations.
- **Multi-column decorate-once:** For `sorting.length > 1`, resolve the active
  sortable columns (`isDataTableColumnSortable(col)`). Decorate each row **once** with
  its extracted values for those active columns (`O(n * k)` accessor calls,
  never `O(n log n * k)`).
- **Comparator chain:** Compare column `0`, then `1`, ..., then `k - 1` until a
  non-zero result is found:
  - Per-column `sortUndefined` (`'first' | 'last' | false`, default `'last'`)
    applies at that column's comparison tier (`'first'` and `'last'` stay
    absolute and do not invert with `desc`, matching phase one).
  - Per-column `sortFn` or the default comparator runs next, multiplied by
    `entry.desc ? -1 : 1`.
  - If all active columns compare equal (`0`), ES2019+ stable `Array.prototype.sort`
    preserves `coreRows` input order.
- **Immutability & memoization:** Consumer row objects and `data` remain
  untouched; filtering, pagination, selection, and expansion still never re-run
  `sortDataTableRows`.

#### Server mode, `stateChange`, and URL serialization

- **Zero payload breaking changes:** `DataTableQueryState.sorting` is already
  `DataTableColumnSort[]`. With `manualSorting: true`, any `toggleSorting`,
  `setSorting`, or `clearSorting` change emits **one** `stateChange` with
  `trigger: 'sorting'` and the full ordered `query.sorting` array.
- **Pagination reset rule:** Unchanged from phase one — sorting never resets
  `pagination.pageIndex` (the `pageCount` clamp still applies if `pageCount`
  shrinks).
- **Recommended URL format (additive to `server-invoices-router.vue`):** Encode
  comma-separated `id:dir` pairs in priority order, e.g.
  `?sort=customer:asc,amount:desc`, which remains backwards-compatible with
  single-column `?sort=amount:desc`. Hydrating `sorting` on mount or Browser Back
  remains silent (no `stateChange` echo loop).

### Keyboard and pointer interaction contract

The table below uses the default `isMultiSortEvent` predicate. With
`:is-multi-sort-event="() => true"`, plain activation uses the multi-sort rules.

| Input                      | Context      | Behavior (`enableMultiSort: false`) | Behavior (`enableMultiSort: true`)                                                         |
| -------------------------- | ------------ | ----------------------------------- | ------------------------------------------------------------------------------------------ |
| `Click` (no modifier)      | Sort button  | Phase-one single-column cycle       | Single-column cycle / collapse to single sort on this column                               |
| `Enter` / `Space` (no mod) | Sort button  | Phase-one single-column cycle       | Single-column cycle / collapse to single sort on this column                               |
| `Shift+Click`              | Sort button  | Phase-one single-column cycle       | Multi-sort add / cycle in place / remove (or custom via `isMultiSortEvent`)                |
| `Shift+Enter`              | Sort button  | Phase-one single-column cycle       | Multi-sort add / cycle in place / remove                                                   |
| `Shift+Space`              | Sort button  | Phase-one single-column cycle       | Multi-sort add / cycle in place / remove (see `Shift+Space` `keyup` guard below)           |
| `Tab` / `Shift+Tab`        | Table header | Native focus order                  | Native focus order (no roving grid tabindex)                                               |
| `Escape`                   | Sort button  | No-op                               | **No-op** (never clears sorts; `Escape` is reserved for dismissable overlays per ADR 0011) |

#### `Shift+Space` activation and focus stability

- **Focus stays on the button:** Activating any sort button (plain or
  `Shift`-modified) keeps focus on that `<button>` (`toBeFocused()`), never
  resetting focus to `<body>` or the table wrapper when DOM rows reorder.
- **`Shift+Space` `keyup` vs `keydown` hazard:** Native `<button>` elements fire
  `click` on `Enter` `keydown`, but fire `click` on `Space` **`keyup`**. If a
  keyboard user presses `Shift+Space` and releases `Shift` a few milliseconds
  before releasing `Space`, the browser's synthesized `click` event carries
  `shiftKey === false`.
  - **Requirement for `GhostDataTableTable` and `GhostDataTablePreset`:** Track
    whether `Shift` (or `isMultiSortEvent`) was active on `Space` `keydown` on
    that sort button and combine it with the resulting `click` event before
    calling `header.toggleSort`, resetting the pending flag on `blur` or `click`.
  - **Preventing page scroll on `Shift+Space`:** Native `<button>` suppresses
    `Space` scrolling, and `Space` with `Shift` on a focused `<button>` must
    likewise never scroll the viewport.
- **Screen-reader & touch parity without `Shift`:** Screen readers in browse /
  virtual-cursor mode (NVDA, JAWS, VoiceOver `VO+Space`) and touch screen
  readers often synthesize a bare `click` without `Shift`, and mobile touch has
  no `Shift` key. Consumers requiring multi-sort without modifier keys should
  either:
  1. Set `:is-multi-sort-event="() => true"` (additive click mode paired with a
     consumer "Clear sorting" button calling `clearSorting()`), or
  2. Compose a sort menu / priority controls using `toggleSorting(columnId, true)`
     and `setSorting(...)`.

### Secondary `aria-sort` and AT contract

#### WAI-ARIA 1.2 `aria-sort` constraint

Per [WAI-ARIA 1.2 `aria-sort`](https://www.w3.org/TR/wai-aria-1.2/#aria-sort)
and the ARIA Authoring Practices Guide (APG) Sortable Table pattern:

1. `aria-sort` accepts `'ascending' | 'descending' | 'other' | 'none'`.
2. `aria-sort` is designed for **one sorted column at a time**; it has no syntax
   to express secondary rank (`priority 2 of 3`), and applying `aria-sort` to
   multiple `<th>` elements causes assistive technologies to announce multiple
   columns as equally sorted without hierarchy (or ignore secondary headers).
3. `aria-sort="other"` is **not** used for secondary columns: WAI-ARIA defines
   `"other"` for non-alphanumeric custom algorithms, so announcing `"sorted other"`
   for an ascending secondary column actively misleads screen-reader users.

#### Header and button attribute contract

When `enableMultiSort` is `true`:

1. **Primary sorted column (`sorting[0]`, `sortPriority === 1`):**
   - `<th>` (`getHeaderCellProps`): `scope="col"`,
     `aria-sort="ascending" | "descending"`, `data-sort="asc" | "desc"`,
     `data-sort-priority="1"`.
2. **Secondary+ sorted columns (`sorting[1..k-1]`, `sortPriority >= 2`):**
   - `<th>` (`getHeaderCellProps`): `scope="col"`, **`aria-sort` omitted**, `data-sort="asc" | "desc"`,
     `data-sort-priority="2" | "3" | ...`.
3. **Unsorted columns:**
   - `<th>` (`getHeaderCellProps`): `scope="col"`, `aria-sort` omitted,
     `data-sort` omitted, `data-sort-priority` omitted.
4. **Sort `<button>` (`getSortButtonProps`) — accessible name vs description:**
   - **Never put raw rank digits into the button's accessible name** (do not let
     a visual `2` badge concatenate as `"Amount 2"`). Keep the visual badge
     `aria-hidden="true"`.
   - **Never place a `GhostVisuallyHidden` status span directly inside `<th>` as
     text content:** doing so alters the `<th>` accessible name, breaks
     `getByRole('columnheader', { name: 'Amount' })`, and forces screen readers to
     re-read `"Sorted descending, priority 2 of 2"` on every `<td>` cell in that
     column.
   - Instead, keep the button's accessible name clean (`"Amount"` or custom
     `options.label`) and attach `aria-describedby` pointing to a visually hidden
     description node rendered **outside `<table>`** (for example, an indexed
     `GhostVisuallyHidden` container rendered by `GhostDataTableTable` /
     `GhostDataTablePreset`, or consumer-wired via `describedById` in manual
     composition):
     - Primary when multi-sorted (`total > 1`): `"Sorted ascending, priority 1 of 2"`.
     - Secondary+: `"Sorted descending, priority 2 of 2"`.
     - Single-sorted (`total === 1`): `aria-sort` on `<th>` already conveys
       direction; description is optional (or omitted so single-sort matches
       phase one cleanly).
   - If the consumer already passed `aria-describedby`, merge ids space-separated
     rather than overwriting.
5. **Polite live-region announcement (`aria-live="polite"`):**
   - Because secondary columns omit `aria-sort`, activating `Shift+Enter` on a
     secondary column would otherwise produce no `aria-sort` mutation announcement.
   - `GhostDataTableTable` and `GhostDataTablePreset` render a
     `GhostVisuallyHidden` node with `aria-live="polite"` and `aria-atomic="true"`
     bound to `sortAnnouncement` (outside `<table>`), announcing user-driven
     changes when `enableMultiSort` is `true` — e.g.
     `"Sorted by Customer ascending (1), then Amount descending (2)."` or
     `"Sorting cleared."`.
   - **No mount/hydration spam:** Initial `defaultSorting` and silent URL
     hydration (`sorting` prop sync) must **not** populate the live region. Only
     user-initiated transitions (`toggleSorting`, `clearSorting`, or `setSorting`
     triggered by user actions) update `sortAnnouncement`.
   - **Renderless root invariant:** `GhostDataTable` itself remains renderless
     (emits zero DOM elements per ADR 0014) and exposes `sortAnnouncement` in
     `GhostDataTableSlotProps` for manual `#default` compositions.

### Rendering, theming, and CSS hooks

- **Headless DOM invariants:** `GhostTable*` `data-part` attributes are
  unchanged. Every sorted `<th>` receives `data-sort="asc" | "desc"` and (when
  `enableMultiSort` is `true`) `data-sort-priority="<1-based-rank>"`.
- **Additive layering with `@ghostvue/themes` (`#316`):** The `0.1.0` themed
  `GhostDataTable` wrapper ships on the single-sort `data-sort` contract. In
  `0.3.0`, themed styles can target `th[data-sort-priority]::after` or the
  priority badge slot using `content: attr(data-sort-priority)` / CSS tokens
  without breaking any `0.1.0` single-sort selectors.
- **Decorative indicators:** Any arrow glyph or priority pill rendered inside
  `GhostDataTableTable` / `GhostDataTablePreset` carries `aria-hidden="true"` and
  stays separated from visible text so screen readers do not concatenate glyphs
  into the button name.

### Environment, SSR, and performance

- **SSR & hydration:** `sorting` state, `aria-sort` on `sorting[0]`,
  `data-sort`, `data-sort-priority`, and deterministic `useGhostId`-based
  `aria-describedby` ids match identically between SSR and client hydration.
  `sortAnnouncement` starts empty (`""`) on SSR and initial mount so hydration
  never mismatches or fires spurious announcements.
- **Mobile & touch:** Touch users without a hardware keyboard rely on either
  `:is-multi-sort-event="() => true"` or consumer-composed sort controls;
  `GhostTable.containHorizontal` behavior is unchanged.
- **Performance (10k rows):**
  - When `sorting.length === 1`, phase-one `sortRows` fast path keeps zero
    overhead vs `0.1.0`.
  - When `sorting.length > 1`, decorate-once evaluates accessors `O(n * k)`
    times total across `k` sorted columns instead of inside the comparator.
  - Required regression counter test (matching `use-ghost-data-table.counters.test.ts`):
    2-column sort over 1,000 rows calls each active column's accessor once per
    row (`<= n` calls per sorted column), and paging or toggling row selection
    triggers **zero** comparator/accessor re-evaluations.

### Test plan (required for `0.3.0` implementation gate)

- **Unit (`use-ghost-data-table.test.ts` / `table-model.test.ts`):**
  - Multi-column sort ordering (2 and 3 columns, mixed `asc`/`desc`, tie-breaking,
    stable fallback on total ties, per-column `sortUndefined` `'first' | 'last' | false`,
    custom `sortFn`).
  - `enableMultiSort: false` regression: `setSorting` still truncates to 1,
    `toggleSorting(id, true)` stays single-sort, `data-sort-priority` omitted.
  - Transition matrix: append, in-place `asc -> desc -> remove`, priority
    promotion when priority 1 is removed, unmodified click collapsing `>1` sorts,
    `maxMultiSortColCount` enforcement, `clearSorting()`, deduplication in `setSorting`.
  - Server mode: single `stateChange` per multi-sort toggle with ordered `query.sorting`,
    no page reset, URL hydration silent (no `stateChange` and no `sortAnnouncement`).
  - Counter test (`use-ghost-data-table.counters.test.ts`): multi-column
    decorate-once accessor count and zero re-sort on page/selection change.
- **Interaction helpers & Vue (`data-table-interaction.test.ts`, `GhostDataTableTable.test.ts`, `GhostDataTablePreset.test.ts`, SSR):**
  - Primary `<th>` carries `aria-sort` and `data-sort-priority="1"`; secondary
    `<th>` omits `aria-sort` and carries `data-sort` + `data-sort-priority="2"`.
  - Sort button keeps clean accessible name (excludes decorative badge), exposes
    merged `aria-describedby` pointing outside `<table>`, and `<th>` accessible
    name stays clean (`Amount`, not `"Amount Sorted descending..."`).
  - `sortAnnouncement` live region stays empty on SSR/mount and updates on user
    sort changes.
  - SSR hydration test with `defaultSorting` of length 2 produces zero
    hydration mismatches.
- **Playwright keyboard, focus & axe (`tests/e2e/ghost-data-table.spec.ts`):**
  - `Shift+Click`, `Shift+Enter`, and `Shift+Space` (including releasing `Shift`
    before `Space` `keyup`) add secondary sort, cycle secondary `asc -> desc -> remove`,
    and preserve `toBeFocused()` on the activated sort button.
  - With the default predicate, plain `Enter` / `Space` on an ascending primary
    leaves it descending alone. On a descending primary it clears all sorts.
    On a secondary or unsorted column it starts that column alone, ascending.
    `Escape` keeps the current sorts.
  - `:is-multi-sort-event="() => true"` + `clearSorting()` flow works without
    modifier keys.
  - Zero `@axe-core/playwright` violations across `thead`, `tbody`, and
    visually hidden live/description nodes with 0, 1, 2, and 3 active sorted
    columns.
- **Manual AT verification (before `stable`):**
  - Record NVDA + Firefox and VoiceOver + Safari evidence per
    [assistive-technology-review.md](../standards/assistive-technology-review.md),
    verifying primary `aria-sort`, secondary `aria-describedby` priority/direction
    readout, clean `<td>` column-header announcements, and polite live-region
    announcements.
- **Bench (`tests/bench/data-table-processing.bench.ts`):**
  - Add 2-column and 3-column 10k-row `sortRows` cases to verify single-column
    fast path has zero regression and multi-column sort stays well within budget.

### Approved multi-sort decisions (0.3.0)

1. **Q1 — Accessible sort priority.** Only the primary header carries
   `aria-sort`. In a multi-column sort, describe each active button's direction
   and rank using `aria-describedby`, and announce user-driven changes through
   the polite live region.
2. **Q2 — Plain activation with multiple sorts.** With the default predicate,
   activating the primary column advances ascending to descending alone, or
   descending to an empty sort list, clearing all columns. Activating a
   secondary or unsorted column starts that column alone, ascending.
3. **Q3 — Adding a column at the cap.** Ignore the addition and preserve every
   active direction and rank. Active columns can still cycle or be removed.
4. **Q4 — Modifier-free operation.** Document a working example with
   `:is-multi-sort-event="() => true"` and a visible app-provided **Clear sorting**
   button calling `clearSorting()`. This supports ordinary touch and
   assistive-technology activation. The preset needs no dedicated mode prop or
   built-in reset control.
5. **Q5 — Table-level opt-in.** With `enableMultiSort` enabled on the table,
   every sortable column can participate. Defer the per-column
   `DataTableColumnDef.enableMultiSort` override beyond 0.3.0.

## Header filter-control amendment (approved) {#header-filter-control-amendment}

> [!IMPORTANT]
> **Approved for 0.10.0 and implemented in
> [PR #1329](https://github.com/zprue743/ghostvue/pull/1329).** On 2026-12-01, zprue743 approved the
> recommended option for each
> [contract decision](#header-filter-control-contract-decision). On 2026-12-27
> @zprue743 assigned it to 0.10.0 with the
> [Report and layout amendment](#report-layout-amendment). The contract and its test plan are below. A
> public table context and exported matcher or comparator functions stay out of scope.
> NVDA and VoiceOver have not been checked by hand yet.

### Why a header control

The runnable [date range filter example](/components/data-table#date-range-filter)
(`data-table/toolbar-date-range`) puts **Issued from**, **Issued to**,
**Apply**, and **Clear dates** in the preset's opted-in `#toolbarEnd`. That
layout works for one filter on a narrow table. The interaction it cannot serve
starts at the column itself:

1. The user scans the **Issued** column and wants to narrow it. From the
   **Issued** heading they open that column's filter, choose a range, and apply
   it without leaving the column.
2. The heading then shows that **Issued** is filtered, so a user reading the
   headers can tell which columns constrain the rows.
3. The user moves to **Amount** and sorts it. The filter and the sort are
   independent: neither control changes the other's state.

A toolbar breaks down on this task when several columns each carry a filter
(the toolbar becomes a form whose fields the user has to map back to columns),
and when `containHorizontal` scrolls the column far away from the toolbar.

Today a consumer cannot add that control through either default renderer.
`GhostDataTableTable` and `GhostDataTablePreset` own each `<th>`: they render
the header label, or the sort button that contains it, and nothing else. The
only route is to drop the renderer for a manual `#default` composition.

**Compatibility constraint.** Every slot name on `GhostDataTableTable`, and every
preset name not yet claimed by `detail`, `toolbar`, `search`, or an opted-in
layout slot, is a cell slot for the column with that id. A new named slot
collides with existing tables. For example, a consumer with a column named
`columnHeaderEnd` can already use `#columnHeaderEnd` to render its cells. The
[preset layout slots](#headless-ghostdatatablepreset-layout-slots-ghostvue-vue)
resolved the same collision with an explicit opt-in, and this amendment follows
that precedent.

**Non-goals.**

- Built-in filter UI: no filter menu, popover, operator picker, or filter row
  ships with either renderer. The consumer supplies the control.
- Filter state or commands in the header slot props (see
  [Q3](#header-filter-control-contract-decision)). The consumer already owns
  `v-model:column-filters` and the root's `setColumnFilter` action.
- A per-column renderer hook in `defineDataTableColumns`, a public table
  context, and exported matcher or comparator functions.
- Changes to unlisted columns, to `aria-sort`, or to sort activation.

### Public API additions {#header-filter-control-public-api}

Both `GhostDataTableTable` and `GhostDataTablePreset`, headless and themed,
gain one prop and one opted-in scoped slot.

| Prop             | Type                                                                               | Default     | Contract                                                                                                                             |
| ---------------- | ---------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `headerControls` | `readonly TColumns[number]['id'][]` (any `string` without a typed `columns` array) | `undefined` | Column ids whose header renders `#headerControl`. Omitted or `[]` keeps today's behavior, including `#headerControl` as a cell slot. |

```ts
/** Props of the opted-in `#headerControl` slot, called once per listed column. */
export interface GhostDataTableHeaderControlSlotProps<
  TColumnId extends string = string,
> {
  /** The listed column this header belongs to. */
  columnId: TColumnId
  /**
   * The header label the sort button shows (never empty; falls back to the
   * column id). Use it to name the control, for example `Filter ${label}`.
   */
  label: string
  /** `true` while the parent `GhostDataTable` is disabled. */
  disabled: boolean
}

// Additions to GhostDataTableTableProps<TColumns, THeader = never> and
// GhostDataTablePresetProps<TColumns, TLayout = never, THeader = never>:
// headerControls?: readonly THeader[]
// THeader extends TColumns[number]['id'] and is inferred from this prop alone.

type GhostDataTableHeaderControlSlots<TColumnId extends string> = {
  headerControl?: (
    props: GhostDataTableHeaderControlSlotProps<TColumnId>,
  ) => unknown
}

// With no listed ids, the slot map is exactly today's. Once ids are listed,
// `headerControl` leaves the cell slots and takes the header signature.
export type GhostDataTableTableSlots<
  TColumns extends readonly DataTableTableColumnRef[],
  THeader extends string = never,
> = [THeader] extends [never]
  ? DataTableCellSlots<TColumns>
  : Omit<DataTableCellSlots<TColumns>, 'headerControl'> &
      GhostDataTableHeaderControlSlots<NoInfer<THeader>>
```

`DataTableCellSlots<TColumns>` stands for today's `GhostDataTableTableSlots`
mapping. `GhostDataTablePresetSlots` applies the same switch before it removes
opted-in layout names.

**Ownership rules (both renderers)**

- **Opt-in.** With `headerControls` omitted or `[]`, the renderer is unchanged.
  A column whose id is `headerControl` keeps calling `#headerControl` once per
  row with its cell props.
- **Reservation.** A non-empty `headerControls` reserves the name
  `headerControl` for headers on that instance, even when none of its listed
  columns currently render or the slot is absent. A column with the id
  `headerControl` then renders through its `cell` hook or value fallback. A
  slot function is invoked in exactly one role.
- **Resolution order.** Resolve ownership from `headerControls` before testing
  slot presence and before cell lookup. Row count, column order and
  visibility, selection, sorting, and filters never change the decision.
- **Matching.** A listed id the renderer does not render is ignored, matching
  how the `columns` prop skips unknown ids. Listing an id twice renders one
  control. The slot is called once per listed, rendered column, in column
  order, and never for an unlisted column.
- **Independence from `layoutSlots`.** On the preset, `layoutSlots` and
  `headerControls` are separate lists. Neither affects the other's names.

### Header DOM and accessibility contract

For a listed column, the renderer emits:

```html
<th
  scope="col"
  aria-sort="ascending"
  data-sort="asc"
  aria-label="Issued"
  data-header-control=""
>
  <button type="button" data-part="sort-button">Issued</button>
  <span data-part="header-control"><!-- #headerControl output --></span>
</th>
```

- **Unlisted columns are unchanged.** Their `<th>` markup matches today's
  byte for byte, so existing selectors, snapshots, and visual baselines hold.
- **`aria-sort` stays on the `<th>`.** `scope`, `aria-sort`, `data-sort`, and
  `data-sort-priority` remain on the header cell exactly as the single-sort and
  multi-sort contracts define them. Nothing moves to the wrapper or the
  control.
- **The control is never inside the sort button.** It is the sort button's
  next sibling, wrapped in `[data-part="header-control"]`. A non-sortable
  column renders the label text followed by the same wrapper. The wrapper also
  keeps the consumer's own `<button>` from matching the themed
  `th > button` sort-button rules.
- **The `<th>` keeps a clean name.** A column header's accessible name comes
  from its content, so a control inside the `<th>` joins the name. In a
  Chromium accessibility tree check run while drafting this amendment, a
  `<th>` holding a sort button "Issued" and a control named "Filter Issued"
  was exposed as the column header **"Issued Filter Issued"**. With
  `aria-label="Issued"` on the `<th>`, it was exposed as **"Issued"**. Screen
  readers repeat the column header name when moving between cells in that
  column, so the renderer sets `aria-label` to the header label only on
  listed columns (see [Q2](#header-filter-control-contract-decision)).
- **The control names itself.** The consumer gives the control an accessible
  name that includes the column label, for example `Filter Issued`, built from
  the slot's `label` so localized headers stay in sync. When a filter is
  active, the control says so through its name or `aria-describedby`, for
  example "Filter Issued, Nov 14 to Nov 24, 2026". A popover trigger keeps the
  `GhostPopoverTrigger` semantics (`aria-haspopup="dialog"`, `aria-expanded`).
- **Overlays leave the cell.** Popover or dialog content that the control
  opens renders through `portal` (`GhostPopoverContent :portal="true"`), so
  `containHorizontal` overflow and a sticky header cannot clip it and its
  content never sits inside the `<th>`.

**Keyboard**

| Input                         | Context            | Behavior                                                                                                    |
| ----------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------- |
| `Tab` / `Shift+Tab`           | Header row         | Native order: sort button, then the control's focusable elements, then the next column. No roving tabindex. |
| `Enter` / `Space`             | Header control     | The control's own action (for example, opening its popover). Never reaches sort activation.                 |
| `Shift+Enter` / `Shift+Space` | Header control     | Same as without `Shift`. Never adds a sort, with or without `enableMultiSort`.                              |
| `Escape`                      | Open control popup | Closes the popup and returns focus to its trigger (ADR 0011). Never clears a sort or a filter.              |

- **Prefer one trigger per header.** A single trigger that opens a popover
  keeps the header row to two `Tab` stops per listed column. Inline fields in
  a `<th>` are allowed but lengthen the header's `Tab` sequence.
- **Focus survives filtering.** The header row stays mounted when a filter
  leaves zero rows and while `loading` sets `aria-busy`, so focus returns to the
  trigger after the popup closes.
- **Disabled tables.** While the parent is disabled, the slot receives
  `disabled: true` and the control disables or marks itself `aria-disabled`,
  matching the disabled sort buttons.

### State model

- The control commits through the existing root actions (`setColumnFilter`,
  `setColumnFilters`) on the template ref, exactly as the toolbar composition
  does. The [page-after-filter rules](#filtering) and
  [consumer-owned debouncing](#toolbar-composition-and-consumer-owned-debouncing)
  apply unchanged.
- Activating the control never changes `sorting`. It calls no `toggleSort`, emits
  no `update:sorting`, and leaves multi-sort priorities and the
  `sortAnnouncement` live region untouched. With `manualFiltering`, applying a
  filter emits one `stateChange` with `trigger: 'columnFilters'` whose
  `query.sorting` equals the sort before the commit.
- Opening, editing, or closing the control without a commit runs zero sort or
  filter passes.

### Rendering and themes

- **Hooks:** `th[data-header-control]` on listed header cells and
  `[data-part="header-control"]` on the wrapper. No new hook on unlisted
  columns.
- **Themed layout:** the themed sort button fills its header cell today.
  On `th[data-header-control]`, the themed CSS sizes the sort button to its
  content and places the wrapper at the inline end with
  `--ghost-space-gap-xs`, using child-combinator selectors only. The wrapper
  aligns to the control-size tokens so a trigger meets the same
  `control.size.*` touch target as other controls. Logical properties mirror
  the layout in RTL.
- **Themed wrappers:** the `@ghostvue/themes` `GhostDataTableTable` and
  `GhostDataTablePreset` declare and forward `headerControls` like
  `layoutSlots`, and keep the headless slot types. Slot invocation stays in the
  headless renderers.
- **Manual `#default` composition** already owns each `<th>`. It follows the same
  rules: keep `aria-sort` on the `<th>`, put the control beside (not inside)
  the sort button, and set the `<th>` `aria-label` to the column label. No new
  helper is added.

### Environment and performance

- **SSR and hydration:** ownership comes from the `headerControls` prop, the
  `aria-label` comes from the header label, and the renderer generates no
  new ids, so server and client markup match.
- **Mobile and touch:** the trigger is a separate target from the sort button,
  so a tap on the filter never sorts. `containHorizontal` behavior is
  unchanged.
- **Performance:** unlisted columns do no extra work. Each listed column calls
  the slot once per header render. No processing pass runs until a commit.

### Implementation acceptance cases

These cases gate the implementation, not this amendment. Each runs against
`GhostDataTableTable` and `GhostDataTablePreset`, headless and themed, unless
it says otherwise. The collision cases extend the existing preset slot-ownership
suite in `tests/integration/ghost-data-table-themed.test.ts`.

1. **Legacy cell slot keeps its value.** A column with id `headerControl` and a
   `#headerControl` template, without `headerControls`, receives each row's
   cell value (`10`, `20`) through asynchronous column insertion, reorder, and
   removal. No `[data-part="header-control"]` or `th[data-header-control]`
   renders. The same case passes with a column named `columnHeaderEnd`.
2. **Opt-in reserves the name.** With `:header-controls="['total']"` and a
   column whose id is `headerControl`, the slot is called once with
   `{ columnId: 'total', label: 'Total', disabled: false }` and never with
   cell props. The `headerControl` column renders its `cell` hook output or its
   value.
3. **Unlisted and unknown ids.** Unlisted headers keep today's markup. A listed
   id that is not rendered produces no control and no error. A duplicated id
   renders one control.
4. **Filter activation leaves single sort alone.** With `Amount` sorted
   ascending, open the **Issued** control with a click, `Enter`, and `Space`,
   apply a range, and close it. `sorting` is unchanged, `update:sorting` is
   not emitted, `aria-sort="ascending"` stays on the Amount `<th>`, and focus
   returns to the trigger.
5. **Filter activation leaves multi-sort priority alone.** With
   `enableMultiSort` and `[customer asc, amount desc]`, activate the controls
   on **Issued** (unsorted) and **Amount** (priority 2), including with
   `Shift+Enter` and `Shift+Space`. The sort array, `data-sort-priority`
   values, `aria-describedby` rank text, and the `sortAnnouncement` live region
   are unchanged.
6. **Server mode.** With `manualFiltering`, applying the range emits one
   `stateChange` with `trigger: 'columnFilters'`, `pageIndex: 1`, and the
   prior `query.sorting`. No sorting `stateChange` follows.
7. **`aria-sort` stays on the header.** On a listed, sorted column,
   `aria-sort` is on the element with role `columnheader`, not on the wrapper,
   the sort button, or the control.
   `getByRole('columnheader', { name: 'Issued', exact: true })` and
   `getByRole('button', { name: 'Issued', exact: true })` both resolve.
8. **Keyboard reachability (Playwright).** `Tab` moves from the Issued sort
   button to its trigger and on to the next column's sort button; `Shift+Tab`
   reverses. `Escape` in the open popover closes it and `toBeFocused()` holds
   on the trigger. Applying a range that matches no rows keeps the header
   mounted and focus on the trigger.
9. **Disabled table.** The slot receives `disabled: true`, and the reference
   control cannot open.
10. **Axe and SSR.** Zero `@axe-core/playwright` violations on the table scope
    with the popover open and closed. SSR hydration with `headerControls` and an
    active sort produces zero mismatches.
11. **Types.** `headerControls` accepts only ids from a typed `columns` array.
    `#headerControl` has the header signature only when ids are listed, and the
    legacy cell signature otherwise.
12. **Manual AT before `stable`.** Record NVDA with Firefox and VoiceOver with
    Safari per
    [assistive-technology-review.md](../standards/assistive-technology-review.md):
    cells in a listed column announce the clean column name, and the trigger
    announces its name, active filter, and expanded state.

### Documentation plan

- Add `examples/data-table/header-date-range.vue`, the same invoices and range
  rules as `toolbar-date-range`, with a popover trigger in the **Issued**
  header. Keep the toolbar example unchanged.
- Add a "Filter from a column header" section to `docs/components/data-table.md`
  covering `headerControls`, the collision rule, naming the trigger, and the
  manual-composition rules above.

### Compatibility

- Additive. With `headerControls` omitted or `[]`, markup, slot routing, and
  types are unchanged, including tables with a column named `headerControl`.
- A Changeset for `@ghostvue/vue` and `@ghostvue/themes` ships with the
  implementation. The spec revisions are docs-only.

### Approved header filter-control decisions {#header-filter-control-contract-decision}

zprue743 approved these on 2026-12-01.

1. **Q1 — API shape.** Use a `headerControls` id list plus one
   `#headerControl` slot, opted in per instance with the same reservation
   rule as `layoutSlots`. Not chosen: one slot per column (such as
   `#header:issued`), which adds many names that each still need an opt-in,
   and a render hook on the column definition, which replaces templates with
   render functions and puts header chrome in column definitions.
2. **Q2 — Header cell name.** The renderer sets `aria-label` on each listed
   `<th>` to the header label, so cells in that column keep announcing the
   clean column name. Not chosen: `aria-labelledby`, which needs an id per
   listed header, and leaving the name to each consumer.
3. **Q3 — Slot props.** The slot receives `{ columnId, label, disabled }`
   only. Filter state stays with the consumer's `v-model:column-filters` and
   template-ref actions, and no table context becomes public. Not chosen:
   passing the column's filter value and a bound setter.
4. **Q4 — Release.** 0.10.0, assigned on 2026-12-27 with the
   [Report and layout amendment](#report-layout-decisions).

## Default expand mark amendment (approved) {#default-expand-mark-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-16.** The amendment text merged in
> [PR #754](https://github.com/zprue743/ghostvue/pull/754) is accepted as
> written, including the `data-part="expand-glyph"` hook and the opt-in
> `#expandIndicator` preset layout slot, and the approval is recorded in
> [PR #882](https://github.com/zprue743/ghostvue/pull/882). This
> amendment replaces the text glyph on the themed preset's row expand button
> with a CSS-painted mark, under [ADR 0013](../adr/0013-icon-strategy.md)
> rules 2 and 3. Rule 6 makes a new default mark a contract change, which
> this approval covers. This is design approval only: it assigns no
> implementation release and is not merge approval of any implementation.
> The mark is implemented.
> The [accordion disclosure mark](/specs/accordion#default-disclosure-mark-amendment)
> was approved alongside it and uses the same technique.

### Why a painted mark

Consumer feedback: next to the painted sort chevrons, the expand button's
`▸` / `▾` looks unfinished. It is a font glyph inside
`GhostDataTablePreset.vue`, so its size, weight, and baseline depend on the
font in use. It also ignores `--ghost-action-icon-size` and does not match
the sort mark in the same table. The
[single-sort header indicator](#single-sort-header-button-indicator-0-1-0)
already sets the pattern for a themed mark in this component. This amendment
applies the same pattern to the expand button.

### Contract

- **Where it applies.** A `button[data-part="expand-button"]` in a direct
  body cell of a themed table, which is the selector the existing
  expand-button rule in `ghost-data-table.css` already uses. That covers the
  themed `GhostDataTablePreset` and manual compositions under themed
  `GhostDataTable` that put `data-part="expand-button"` on their own button.
  The rule uses child combinators, so a nested table in a `#detail` row is not
  matched. Bare headless renderers are unchanged.
- **Headless glyph.** Headless `GhostDataTablePreset` keeps rendering the
  `aria-hidden` `▸` / `▾` span. Removing it would change headless output (ADR
  0013, Existing exceptions). The span gains one styling hook,
  `data-part="expand-glyph"`, and its text and `aria-hidden` do not change.
  The themed rule hides `> [data-part='expand-glyph']` with `display: none`
  and paints the mark. The hook is needed because the themed preset passes
  slots through and cannot change the inner button content, and selecting a
  bare `span` would make internal DOM structure the styling contract.
- **How it is painted.** The button's `::after` with `content: ''`, an
  `--ghost-action-icon-size` square (`1.1em`), `background: currentColor`, and
  the same `clip-path` chevron as the descending sort mark. It uses no SVG, no
  new token, and no per-component color. The button's existing
  `display: inline-grid; place-items: center` centers it, and the
  `--ghost-control-size-sm-min` and `--ghost-control-touch-min` target sizes
  do not change.
- **State.** The button has no `data-state`. The existing themed rule already
  reads `aria-expanded`, and the mark does the same, because
  `getRowExpandButtonProps` always sets it. `aria-expanded="false"` points
  the mark to the inline end (rotated -90°, or 90° under `:dir(rtl)`), the
  same direction as `▸`. `aria-expanded="true"` points it down (0°), like `▾`.
  `data-expanded` on the row is not used, so manual compositions that bind
  only the button props still work.
- **Motion.** The 90° turn transitions `rotate` with
  `--ghost-motion-duration-fast` and `--ghost-motion-easing-standard` only
  under `@media (prefers-reduced-motion: no-preference)`. With reduced motion
  the mark changes at once, as the motion rules in
  [Keyboard, focus parity, RTL, touch, and motion](#keyboard-focus-parity-rtl-touch-and-motion)
  require.
- **Forced colors.** As for the sort mark, the `::after` sets
  `forced-color-adjust: none` under `@media (forced-colors: active)` and
  paints in `ButtonText`, or `GrayText` when the button is `:disabled`. In a
  selected row, the cell's `forced-color-adjust: auto` reset already returns
  the button to `ButtonFace`, so `ButtonText` stays visible against it.

### Replacing or removing the mark

- **Manual compositions.** A decorative direct child of the expand button
  marked `data-part="expand-indicator"` turns the default off for that button:
  `:not(:has(> [data-part='expand-indicator']))`. This works like
  `data-part="sort-indicator"`. The consumer marks it `aria-hidden="true"`
  (and `focusable="false"` on SVG). A manual composition that does not want
  the default mark can leave `data-part="expand-button"` off its button.
- **Preset.** ADR 0013 rule 2 requires every themed default to be
  replaceable by consumer content through a slot or `data-part` opt-in, and
  CSS alone can only restyle or remove a pseudo-element. So this amendment
  adds one preset layout slot, `#expandIndicator`, with slot props
  `{ expanded: boolean }`. Like the other layout slots it is reserved per
  instance through `layoutSlots`, so a column with id `expandIndicator` keeps
  its cell slot unless the instance opts in. When the slot is enabled and
  supplied, the preset renders the consumer content inside
  `<span data-part="expand-indicator" aria-hidden="true">` in place of the
  `expand-glyph` span. That span is a direct child of the button, so the
  replacement rule above turns the painted mark off in the themed preset with
  no extra CSS, and in a headless preset the consumer artwork simply replaces
  the glyph. The wrapper is `aria-hidden`, so the button's accessible name
  still comes only from `aria-label`. Without the opt-in, output is exactly as
  described under Headless glyph.
- **Styling only.** The rule has zero specificity in `@layer ghostvue-theme`,
  so a consumer rule can also restyle or remove the `::after`
  (`content: none`) without `!important`. Removing the mark this way does not
  bring back the hidden glyph.

### Accessibility

- The button's accessible name does not change. It comes from `aria-label`
  (`rowExpansionLabel(rowId)`, default `Show details for <rowId>`), set by
  `getRowExpandButtonProps`. Today the glyph span is already `aria-hidden` and
  `aria-label` overrides content, so the glyph is not announced. The painted
  mark has no text (`content: ''`), so this stays true.
- `aria-expanded` and `aria-controls` still carry the state and relationship.
  The mark is never the only cue (ADR 0013 rule 5). Keyboard, focus, and focus
  return on collapse (`useDataTableDetailRowFocus`) do not change.
- The mark uses the button's text color (`--ghost-surface-fg`, or
  `--ghost-action-disabled-fg` when disabled), so the enabled mark meets the
  3:1 non-text contrast minimum in every theme and mode.

### Implementation acceptance cases {#default-expand-mark-acceptance-cases}

1. **Headless hook (unit).** `GhostDataTablePreset` renders the glyph span
   with `data-part="expand-glyph"`, `aria-hidden="true"`, and the same `▸` /
   `▾` text as before.
2. **Painted (browser).** In the themed preset, the glyph span is not
   displayed. The button's `::after` has computed `content` `""`, a size equal
   to the resolved `--ghost-action-icon-size`, and a background equal to the
   button's `color`. A headless preset on the same page still shows the glyph
   and has no painted `::after`.
3. **State and RTL (browser).** `Enter`, `Space`, and click flip the mark's
   computed `rotate` in step with `aria-expanded`. Under `dir="rtl"` the
   collapsed mark points the other way, and the expanded mark points down.
4. **Reduced motion (browser).** With `reducedMotion: 'reduce'` emulated, the
   mark's transition duration is `0s`.
5. **Forced colors (browser).** With `forcedColors: 'active'` emulated, the
   mark is painted in `ButtonText` in an unselected and a selected row, and in
   `GrayText` when the table is disabled.
6. **Replacement (browser).** In a manual composition, a direct child with
   `data-part="expand-indicator"` turns the default off, and a button without
   `data-part="expand-button"` gets no mark.
7. **Preset slot (unit and browser).** With `layoutSlots` including
   `expandIndicator` and the slot supplied, the button contains one
   `aria-hidden` `data-part="expand-indicator"` span with the consumer
   content and no `expand-glyph` span, the slot receives `expanded` in step
   with `aria-expanded`, and the themed button paints no `::after` mark.
   Without the opt-in, a column with id `expandIndicator` still receives its
   cell slot and the button output matches case 1.
8. **Slot types (`vue-tsc`).** Positive and negative type fixtures, in the
   same style as the existing preset slot type tests, cover the generic
   `GhostDataTablePresetSlots<TColumns, TLayout>` contract on both the
   headless preset and the themed wrapper: `#expandIndicator` is accepted
   with `{ expanded: boolean }` only when `layoutSlots` includes it; without
   the opt-in a column with id `expandIndicator` keeps its cell-slot
   signature and the layout signature is rejected; and `expanded` is typed
   `boolean` through the themed pass-through.
9. **Name and axe (browser).** The expand button's accessible name equals
   `rowExpansionLabel(rowId)` before and after toggling. The existing
   keyboard and axe run in `tests/e2e/ghost-data-table.spec.ts` still passes.
10. **Baselines.** The data table `examples-visual` baselines with expandable
    rows are updated with `pnpm test:visual:docker`.

### Documentation plan

- `docs/components/data-table.md` [Styling hooks](./data-table.md#styling)
  lists the painted expand mark, `data-part="expand-glyph"`, and the
  `expand-indicator` opt-out, with a manual-composition example.
- The [preset layout slots](./data-table.md#preset-layout-slots) section adds
  `#expandIndicator` with its `{ expanded }` props and a short example that
  supplies replacement artwork.
- The themed manifests' styling hooks list the expand-button `::after`
  default.
- A `@ghostvue/themes` Changeset for the mark and a `@ghostvue/vue` minor
  Changeset for the added attribute and the opt-in slot.

### Compatibility

- `@ghostvue/themes` changes how it renders (minor Changeset). The themed
  preset shows the painted chevron instead of the glyph. A manual composition
  that already marks its expand button `data-part="expand-button"` gains the
  mark next to its own content. It can add `data-part="expand-indicator"` to
  its artwork or drop the hook. The Changeset says this.
- `@ghostvue/vue` gains one attribute on an existing `aria-hidden` span and
  one opt-in layout slot, `#expandIndicator` (minor Changeset). Without the
  opt-in, the span's text, the accessible name, and DOM order do not change,
  and a column with id `expandIndicator` keeps its cell slot.

## Query-wide server selection amendment {#query-wide-server-selection-amendment}

> [!IMPORTANT]
> **Approved 2026-12-04, no target release yet.** The maintainer approved
> the proposed option for each of the [decisions below](#query-selection-decisions)
> in [PR #771](https://github.com/zprue743/ghostvue/pull/771), and the
> [non-goals](#non-goals) now carry the narrower text. This amendment defines
> what an operator selects when they choose every row that matches a server
> filter and then exclude rows across pages, without downloading the
> matching ids. It delivers the contract, a worked trace, and acceptance
> cases; runtime changes wait for a target release.

### Why query-wide selection {#query-selection-why}

Server tables already keep explicit selections across pages (see
[Selection](#selection); the cross-page and no-prune rules have regression
coverage from [PR #299](https://github.com/zprue743/ghostvue/pull/299)). That
works when the operator ticks rows one page at a time. It does not work for
"mark every unpaid invoice as sent, except these two": with 2,300 matches and
25 rows per page, the operator would visit 92 pages, and an application that
wants every id would have to download all 2,300 of them before it could act.

Query-wide selection describes the set instead of listing it: **the server
filters that define membership, plus the ids the operator excluded**. The
server resolves that description when it runs the bulk action. The table
never sees, stores, or fetches the full id list.

### Scope and responsibilities {#query-selection-scope}

| Concern                                                   | Owner                                                                                   |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Recording the selection (query, exclusions, counts)       | Table (`useGhostDataTable`)                                                             |
| Checked state, counts, and announcements                  | Table and default renderers                                                             |
| Opt-in and clear controls                                 | Consumer markup in `#bulkActions`, using the slot props below                           |
| Sending the selection to the server                       | Application                                                                             |
| Resolving membership, authorizing, and running the action | Server. The table never resolves a query to ids and never authorizes or runs an action. |
| Showing a rejected or partial action                      | Application (error UI is consumer-owned, as in the [Non-goals](#non-goals))             |

**Applies only to server-filtered, server-paged tables:**
`manualPagination: true` and `manualFiltering: true`. Local tables already
select every filtered row across pages
([Select-all behavior](#select-all-behavior)). A server page with a
page-local filter (`manualFiltering: false`) has no server query that matches
what the operator sees, so query selection is unavailable there. When
`enableQuerySelection` is set without both flags, the composable warns in
development and the opt-in stays inert.

**Replacement for the non-goal** (applied on approval, 2026-12-04):

> - Resolving a query-wide selection to row ids, authorizing a bulk action,
>   or running it. The table records an opt-in query selection
>   ([amendment](#query-wide-server-selection-amendment)); the server owns
>   membership and execution.

### Public API additions {#query-selection-public-api}

```ts
/**
 * Filters that define query-selection membership. Sorting and pagination
 * are left out because they do not change which rows match. A deep, frozen
 * snapshot taken by `selectAllMatching()`; it never shares references with
 * the committed filters.
 */
interface DataTableSelectionQuery {
  /**
   * Active entries of the committed `columnFilters`, in order. Values hold
   * only primitives, frozen arrays, and frozen plain objects: each `Date` is
   * stored as its ISO 8601 string (`toISOString()`).
   */
  columnFilters: readonly DataTableColumnFilter[]
  /**
   * The committed `globalFilter`, with `undefined` and `''` normalized to
   * `null` so the snapshot round-trips through JSON unchanged.
   */
  globalFilter: unknown
}

/** Explicit ids: today's `selectedRowIds` contract. */
interface DataTableIdSelection {
  mode: 'ids'
  ids: readonly DataTableRowId[]
}

/** Every row matching `query` on the server, minus `excludedIds`. */
interface DataTableQuerySelection {
  mode: 'query'
  query: DataTableSelectionQuery
  /** Rows the operator unchecked after opting in, in the order they were excluded. */
  excludedIds: readonly DataTableRowId[]
  /** `rowCount` when the operator opted in. Never updated afterwards. */
  matchCount: number
  /** `rowCountExact` when the operator opted in. */
  matchCountExact: boolean
  /**
   * Opaque app token passed to `selectAllMatching()`, such as a request or
   * audit correlation id. It must not change which rows the action touches.
   */
  queryKey?: string
}

type DataTableSelection = DataTableIdSelection | DataTableQuerySelection
```

Applications branch on `selection.mode`. An `ids` selection is a complete
list. A `query` selection is a description that only the server can expand.
The two shapes share no field that could be read as the other, so an app
cannot send a partial id list by mistake.

**Root and composable options:**

| Option                 | Type                 | Default                    | Contract                                                                                                                                                                                                                               |
| ---------------------- | -------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enableQuerySelection` | `boolean`            | `false`                    | Turns on the `selection` model and `selectAllMatching()`. Requires `enableRowSelection`, `manualPagination`, and `manualFiltering`.                                                                                                    |
| `selection`            | `DataTableSelection` | —                          | Controlled selection (`v-model:selection`). Read only while `enableQuerySelection` is `true`.                                                                                                                                          |
| `defaultSelection`     | `DataTableSelection` | `{ mode: 'ids', ids: [] }` | Uncontrolled initial selection.                                                                                                                                                                                                        |
| `rowCountExact`        | `boolean`            | `true`                     | Set to `false` when the server's `rowCount` is an estimate. Counts and default labels then avoid exact numbers. `rowCount` still bounds pagination, so the estimate must follow the [estimate constraint](#query-selection-estimates). |

**Events:** `update:selection` with the next `DataTableSelection`. Selection
changes never emit `stateChange` and never cause a fetch.

**Exposed actions and slot bindings** (root default slot, template ref, and
composable return):

| Name                        | Contract                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `selection`                 | Effective `DataTableSelection`.                                                                                                                                                                                                                                                                                                                               |
| `selectedCount`             | `ids.length` in `ids` mode. In `query` mode, `max(0, rowCount − excludedIds.length)` using the **current** `rowCount`; how exact it is comes from `selectedCountKind`.                                                                                                                                                                                        |
| `selectedCountKind`         | `DataTableSelectionCountKind`. Always `'exact'` in `ids` mode, whatever `rowCountExact` is, because `ids.length` is a count of explicit ids. For a `query` selection: `'exact'` with no exclusions and `rowCountExact`; `'atLeast'` with exclusions and `rowCountExact`; `'estimate'` when `rowCountExact` is `false`. See [counts](#query-selection-counts). |
| `canSelectAllMatching`      | `true` when query selection is enabled and not inert, the selection is in `ids` mode, at least one row is visible and every visible row is selected, the committed filters can be snapshotted, and either `rowCount` is greater than the visible row count or `rowCountExact` is `false` (an estimate cannot prove there are no more rows).                   |
| `selectAllMatching(opts?)`  | `opts: { queryKey?: string }`. Replaces the selection with a `query` selection built from the committed filters, `rowCount`, and `rowCountExact`. Inert unless `canSelectAllMatching`.                                                                                                                                                                        |
| `toggleRowSelected(id, v?)` | Unchanged in `ids` mode. In `query` mode, unchecking adds `id` to `excludedIds` and checking removes it.                                                                                                                                                                                                                                                      |
| `toggleAllRowsSelected(v?)` | Unchanged in `ids` mode. In `query` mode it acts on the visible rows only: unchecking adds their ids to `excludedIds`, checking removes them ([QS6](#query-selection-decisions)). Inert while a visible row has a non-finite numeric id.                                                                                                                      |
| `resetRowSelection()`       | Sets `{ mode: 'ids', ids: [] }` from either mode.                                                                                                                                                                                                                                                                                                             |
| `isRowSelected(id)`         | In `query` mode, `true` for a loaded row whose id is not in `excludedIds`. Rows in `data` are the server's answer to the committed query, so they match it.                                                                                                                                                                                                   |
| `headerSelectionState`      | In `query` mode: `allSelected` when at least one row is visible and none is excluded, `someSelected` when some are, both `false` when all are or when no row is visible.                                                                                                                                                                                      |
| `getSelectedRowModel()`     | In `query` mode, the loaded rows that are not excluded (display only, as today).                                                                                                                                                                                                                                                                              |
| `selectionAnnouncement`     | Polite message string, updated only by the user actions listed under [Announcements](#query-selection-announcements). Empty on SSR, mount, and prop-driven changes.                                                                                                                                                                                           |

**Default renderer additions.** `GhostDataTablePresetBulkActionsSlotProps`
gains `selection`, `excludedCount`, `selectedCountKind`, `canSelectAllMatching`, and
`selectAllMatching`. `#bulkActions` renders while the selection is non-empty:
`ids.length > 0`, or any `query` selection. Both
`GhostDataTableTable` and `GhostDataTablePreset` gain
`selectionAnnouncementLabel`
(`(context: DataTableSelectionAnnouncementContext) => string`) and render the
announcement in the same kind of `GhostVisuallyHidden` polite, atomic region
as `sortAnnouncement`, outside `<table>`. The renderless root stays
renderless and exposes `selectionAnnouncement` for manual compositions.

```ts
type DataTableSelectionCountKind = 'exact' | 'atLeast' | 'estimate'

interface DataTableSelectionAnnouncementContext {
  reason: 'page-selected' | 'all-matching' | 'cleared' | 'filter-changed'
  /** `selectedCount` after the action. */
  count: number
  /** Current `rowCount`. */
  matchCount: number
  /** How exact `count` is (`selectedCountKind`). */
  countKind: DataTableSelectionCountKind
  /** `rowCountExact`, which describes `matchCount`. */
  matchCountExact: boolean
}
```

### Backwards compatibility for `selectedRowIds` {#query-selection-compatibility}

- With `enableQuerySelection: false` (the default), nothing changes:
  `selection`, `defaultSelection`, and `rowCountExact` are ignored,
  `update:selection` is never emitted, and every existing selection test
  keeps passing unchanged.
- With `enableQuerySelection: true`, `selection` is the source of truth and
  `selectedRowIds` becomes a read-only projection that keeps its exact
  meaning, **explicitly selected ids**:
  - `ids` mode: `selectedRowIds` equals `selection.ids`.
  - `query` mode: `selectedRowIds` is `[]`. It never holds the loaded,
    non-excluded ids, because an app that reads `selectedRowIds` for a bulk
    action would then act on one page instead of 2,298 rows. An empty list
    fails safe: the app acts on nothing, and the `#bulkActions` count still
    comes from `selectedCount`.
  - `update:selectedRowIds` is still emitted whenever the projection
    changes. A `selectedRowIds` or `defaultSelectedRowIds` prop is ignored,
    with a development warning, so the two models cannot disagree.
- `#bulkActions` keeps `selectedRowIds` and `clearSelection`. With query
  selection enabled, `selectedCount` follows the definition above rather
  than `selectedRowIds.length`, and the new `selection` prop is what an
  action sends.

### State model {#query-selection-state-model}

**Query identity.** The query is the committed `columnFilters` (active
entries only, per the
[clear sentinels](#default-filtering-contract-approved)) and the committed
`globalFilter` at the moment `selectAllMatching()` runs. `sorting` and
`pagination` are not part of the identity. `queryKey` is opaque to the
table: it is stored and returned, never compared.

**Stored query snapshot.** Filter values can be mutable (a `Date`, a range
array, a reactive object). If `selection.query` kept references to them, an
in-place edit after the opt-in would silently change what the bulk action
targets. So `selectAllMatching()` stores a **deep snapshot**: it unwraps Vue
proxies with `toRaw` at every level, copies arrays and plain objects into
new ones, converts each `Date` to its ISO 8601 string with `toISOString()`,
and deep-freezes the result. The consumer's filter objects are read once and
never mutated. The supported filter values are JSON-safe: strings, finite
numbers, booleans, `null`, arrays, plain objects, and valid `Date`s, nested
in any combination that forms an acyclic tree. Two values that fit those
types still do not round-trip, so the snapshot canonicalizes them: `-0` is
stored as `0` (`JSON.stringify` writes `0`), and an array hole is rejected
like an unsupported value because `JSON.stringify` turns it into `null`. Every supported value survives `JSON.stringify`
unchanged in meaning, so the request sketch below can never throw or drop
part of the query. The snapshot contains no `undefined`: "no global filter"
is stored as `null`, and the clear sentinels of inactive column filters are
removed before the snapshot is taken.

`Object.freeze` does not freeze a `Date`'s internal time, so a frozen
`Date` could still be changed with `setTime()` by any code holding
`selection`. The snapshot therefore never contains a `Date` or any other
object with internal state: only primitives, frozen arrays, and frozen
plain objects, which cannot change. The ISO string round-trips exactly
(`new Date(iso).getTime()` equals the original time) and is what
`JSON.stringify` sends for a `Date`, so a request body built from
`selection.query` matches one built from the live filters. An app that
needs a `Date` back calls `new Date(value)` on its own copy.

When a committed filter value holds anything else, at any depth, the table
cannot promise a stable, sendable copy, so `canSelectAllMatching` is
`false` and a development warning names the column (or `globalFilter`) and
the value's type. That covers primitives JSON cannot carry (`bigint`, which
makes `JSON.stringify` throw; `symbol` and `undefined`, which it drops;
`NaN`, `Infinity` and `-Infinity`, which it turns into `null`), functions,
class instances, DOM nodes, `Map`, `Set`, an invalid `Date`, and any array
or plain object that contains itself, directly or through a descendant (a
cycle, which makes `JSON.stringify` throw). The table detects cycles with an
ancestor set while it copies, before recursing, so a cyclic value is
rejected instead of overflowing the stack. An app with such a filter
serializes it to a supported value first.

Row ids follow the same rule. In `query` mode every row id must be a string
or a finite number, because `JSON.stringify` turns `NaN`, `Infinity` and
`-Infinity` into `null`, and the server could then fail to exclude a row the
operator unchecked. A loaded row with a non-finite numeric id makes
`canSelectAllMatching` `false` with a development warning naming the row.
If such a row arrives on a later page while a `query` selection is active,
its checkbox is rendered disabled and `toggleRowSelected` is inert for it,
and while such a row is visible the select-all checkbox is disabled and
`toggleAllRowsSelected` is inert in `query` mode, so the id can never enter
`excludedIds` through either path; the same warning is logged. The
operator can still clear the selection or change the filter.

**Live membership.** A `query` selection means "rows that match `query` when
the server runs the action, minus `excludedIds`". The table cannot take a
snapshot without the ids, so it does not promise one. It records
`matchCount` (the total the operator saw) so the server can detect drift,
and it carries an app-supplied `queryKey` as opaque correlation metadata,
for example a request or audit id. `queryKey` must not change which rows
the action touches: the table renders rows, checkbox state and counts from
the live query, so a server that pinned membership to an older snapshot
would act on a different set than the operator sees. Snapshot-pinned
selection is out of scope for this proposal and would need its own
amendment that keeps data and counts on the same snapshot. Whether drift is
acceptable is server policy.

**Transitions in `query` mode:**

| Event                                                                                                   | Selection                                                     | Announcement                       |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------- |
| Page change (`setPageIndex`) or `pageSize` change                                                       | Kept, including `excludedIds`                                 | None                               |
| Sort change                                                                                             | Kept                                                          | None (sort has its own)            |
| `data` reference change (a new page arrives)                                                            | Kept. New rows render checked unless excluded.                | None                               |
| `rowCount` changes in a later response                                                                  | Kept. `selectedCount` uses the new total; `matchCount` stays. | None                               |
| Filter committed through the table, or a filter edited in place and picked up by the next `stateChange` | Cleared to `{ mode: 'ids', ids: [] }`                         | `filter-changed`                   |
| `columnFilters` or `globalFilter` prop changes (URL, Back)                                              | Cleared to `{ mode: 'ids', ids: [] }`                         | None: the app owns that navigation |
| Uncheck a row / check an excluded row                                                                   | Id added to / removed from `excludedIds`                      | None: the checkbox announces       |
| `clearSelection()` or `resetRowSelection()`                                                             | `{ mode: 'ids', ids: [] }`                                    | `cleared` when user-initiated      |
| `retry()`                                                                                               | Kept (same query)                                             | None                               |
| `disabled` or `enableRowSelection: false`                                                               | Kept but inert, as today                                      | None                               |

A filter "change" compares the effective filters with the snapshot in
`selection.query` structurally: the same active entry ids in the same
order, and values deeply equal over the supported types (primitives by
`Object.is` after the same canonicalization the snapshot applies, so a live
`-0` equals the stored `0`; arrays by position; plain objects by own
enumerable keys), with each live `Date` compared through its
`toISOString()` value and
`globalFilter` compared after normalizing the clear sentinels. A new `Date`
with the same time is not a change, and neither is replacing a `Date` with
its own ISO string, because both send the same request. The comparison
runs on every filter commit, every `columnFilters` or `globalFilter` prop
update, and before every `stateChange` the table emits in `query` mode. The
last point catches a filter object the app edited in place: the next page
request would carry the edited filter, so the selection clears in the same
action and that request's rows are never shown as selected. When in doubt
the rule clears: losing a selection costs the operator two actions, while
keeping a stale one would run an action on rows the operator never saw.

Selections in `ids` mode keep today's rules on filter change: explicit ids
are kept and never pruned in server mode.

**Unanswered filters.** The committed filters can be snapshotted for an
opt-in only once `data` or `rowCount` has changed since they last changed.
Until then the visible rows and the total describe the previous query, so
`canSelectAllMatching` is `false`, also after the request fails.

**Opting in replaces explicit ids.** `selectAllMatching()` discards the
`ids` list. Ids on the current page match the query, so they are covered.
Ids kept from an earlier filter may not match, and the server cannot tell
them apart from matches without an `includedIds` list, which would bring
back the unbounded list this amendment avoids. The opt-in control's label
states the resulting count, so the operator sees the new scope before
acting ([QS7](#query-selection-decisions)).

#### Estimated totals {#query-selection-estimates}

`rowCount` remains required with `manualPagination`, and it still sets
`pageCount` and clamps `pageIndex` exactly as in [Pagination](#pagination).
This amendment does not add a separate pagination bound. With
`rowCountExact: false` the optional `pageCount` override must be omitted:
when one is passed it is ignored with a development warning, so the
estimate alone sets the page count and the bounds below keep every row
reachable. A server that only
estimates its total passes the estimate and sets `rowCountExact: false`,
which changes only selection counts and wording, so the estimate must never
make a reachable row unreachable:

- the app passes at least `(pageIndex − 1) × pageSize + data.length`, the
  rows already reached; and
- while the server reports more rows after the current page, at least
  `pageIndex × pageSize + 1`, so the pager always offers the next page.

An app that cannot meet this (a cursor API with no total) is outside this
amendment; unknown-total pagination would need its own pagination
amendment. An estimate never refuses the opt-in: with `rowCountExact: false`,
`canSelectAllMatching` is `true` whenever the visible page is fully
selected and the filters can be snapshotted. `matchCountExact` is then
`false`, and the default labels say "about 2,300".

#### Counts {#query-selection-counts}

Membership is live, so `rowCount − excludedIds.length` is exact only while
nothing is excluded. An excluded row can later leave the query (deleted, or
edited so it no longer matches). The server's `rowCount` then drops, but
`excludedIds` still holds that id, and the table cannot tell which
exclusions still match without the ids. With an exact `rowCount`, the true
count is therefore never lower than `selectedCount`, so
`selectedCountKind` is `'atLeast'` once any row is excluded. For a `query`
selection with an estimated `rowCount` it is `'estimate'`. An `ids`
selection is always `'exact'`, even with `rowCountExact: false`, because it
counts explicit ids and never reads `rowCount`. The table never reports a
drift-prone count as exact. An app that needs an exact number asks the
server to resolve the selection (for example in a confirmation step before
the action) and shows that count in its own UI. A `query` selection never
clears itself when `selectedCount` reaches zero; the operator or the app
clears it.

#### Rejected actions, size, and SSR {#query-selection-rejections}

**Rejected bulk actions.** The table does not observe the action. When the
server rejects it (not authorized, query too broad, `matchCount` drifted past
the server's limit, or a partial failure), the application leaves the
selection unchanged so the operator can retry, narrow the filter, or exclude
more rows, and it shows the reason in its own UI. It calls
`resetRowSelection()` only after success, if it wants to. The table adds no
error state, retry policy, or confirmation step of its own.

```ts
async function markSent(selection: DataTableSelection) {
  const body =
    selection.mode === 'ids'
      ? { ids: selection.ids }
      : {
          filter: selection.query,
          excludeIds: selection.excludedIds,
          expectedCount: selection.matchCount,
          expectedCountExact: selection.matchCountExact,
          queryKey: selection.queryKey,
        }
  const response = await fetch('/api/invoices/mark-sent', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    actionError.value = await describeRejection(response) // selection kept
    return
  }
  table.value?.resetRowSelection()
}
```

The server resolves `filter` minus `excludeIds` itself and then uses the
two count fields only as a drift check, never as the number of rows to
change:

- `expectedCountExact: true`: `expectedCount` is the exact total the
  operator saw. The server compares it with the current total for `filter`
  and applies its own drift policy (for example, run within a tolerance, or
  reject and return the new total so the app can ask the operator to
  confirm).
- `expectedCountExact: false`: `expectedCount` was an estimate. The server
  must not reject because the current total differs from it. It may use it
  only as a rough scale check, such as refusing when the resolved total is
  far larger than the operator could have expected.

**Size.** The selection grows only with `excludedIds`, one entry per row the
operator unchecks. It does not grow with the number of matches.

**SSR.** A controlled `selection` renders checked rows and counts on the
server with no announcement. The table does not check whether a controlled
`query` selection matches the current filters; an app that restores both
from a URL restores them together.

### Worked trace: 2,300 matches, 25 per page {#query-selection-trace}

Server invoice table with `enableQuerySelection`, filtered to
`status = unpaid`, `rowCount: 2300`, `pageSize: 25` (92 pages). The default
labels below assume an English locale. In step 2 the selection becomes
`{ mode: 'query', query: { columnFilters: [{ id: 'status', value: 'unpaid' }], globalFilter: null }, excludedIds: [], matchCount: 2300, matchCountExact: true }`.

| Step | Operator action                                    | `selection` after                                                    | `selectedRowIds` | `selectedCount` | Select-all checkbox       | Announcement                                                                  |
| ---- | -------------------------------------------------- | -------------------------------------------------------------------- | ---------------- | --------------- | ------------------------- | ----------------------------------------------------------------------------- |
| 1    | Page 1, `Space` on the select-all checkbox         | `{ mode: 'ids', ids: [25 ids] }`                                     | 25 ids           | 25              | checked                   | `page-selected`: "25 rows selected. All 2,300 matching rows can be selected." |
| 2    | Activates **Select all 2,300 matching** in the bar | `query` mode, `excludedIds: []`                                      | `[]`             | 2,300           | checked                   | `all-matching`: "All 2,300 matching rows selected."                           |
| 3    | Goes to page 3                                     | Unchanged. One `stateChange` for the page, none for the selection.   | `[]`             | 2,300           | checked                   | None                                                                          |
| 4    | `Space` on INV-0061's checkbox                     | `excludedIds: ['INV-0061']`                                          | `[]`             | 2,299           | mixed                     | None (the checkbox reports "not checked")                                     |
| 5    | Goes to page 40, unchecks INV-0987                 | `excludedIds: ['INV-0061', 'INV-0987']`                              | `[]`             | 2,298           | mixed                     | None                                                                          |
| 6    | Back to page 3                                     | Unchanged                                                            | `[]`             | 2,298           | mixed; INV-0061 unchecked | None                                                                          |
| 7    | App runs **Mark sent**                             | Unchanged. The app sends the query, both ids, `expectedCount: 2300`. | `[]`             | 2,298           | mixed                     | App-owned result message                                                      |
| 8    | Activates **Clear selection**                      | `{ mode: 'ids', ids: [] }`                                           | `[]`             | 0               | unchecked                 | `cleared`: "Selection cleared."                                               |

From step 4 on, `selectedCountKind` is `'atLeast'`, so the bar reads "At
least 2,299 selected" and then "At least 2,298 selected". In steps 1–3 it is
`'exact'`.

Variations from step 6:

- **The server rejects step 7** (for example, the operator may not change 40
  of the invoices). The selection stays as in step 6. The app shows the
  reason; the operator can exclude rows or narrow the filter and try again.
- **The operator changes the filter to `status = overdue`.** One
  `stateChange` fetches page 1. The selection clears to
  `{ mode: 'ids', ids: [] }`, the bulk-actions bar unmounts, focus stays in
  the filter control, and the region says "Selection cleared because the
  filter changed."
- **The operator sorts by amount.** The selection and exclusions are kept.
- **A later page reports `rowCount: 2310`.** `selectedCount` becomes 2,308
  ("At least 2,308 selected"). `matchCount` stays 2,300, so the server sees
  the drift in `expectedCount`.
- **The app edits the status filter object in place, then the operator
  changes page.** Before emitting that `stateChange`, the table compares the
  filters with the snapshot, clears the selection, and announces
  `filter-changed`. The stored query never changed.
- **The operator unchecks the select-all checkbox on page 3.** The 24 page-3
  ids not yet excluded join `excludedIds`, and `selectedCount` becomes 2,274.
  The selection is not cleared; **Clear selection** does that.

### Accessibility {#query-selection-accessibility}

- **Controls.** The opt-in and clear controls are native
  `<button type="button">` elements in `#bulkActions`, so the bar's existing
  place in the [Tab order](#keyboard-focus-parity-rtl-touch-and-motion)
  applies. Their visible text names the scope and count ("Select all 2,300
  matching invoices", "Clear selection"). There are no new keys: `Enter` and
  `Space` activate the buttons, and `Space` still toggles checkboxes.
- **Labels.** Row checkbox names (`rowSelectionLabel`) and the select-all
  name (`selectAllLabel`) do not change. In `query` mode the select-all
  checkbox still acts on visible rows, and its checked and mixed states
  describe only those rows. The bar's visible count tells the operator the
  full scope.
- **Counts.** The bar shows `selectedCount` as text, worded by
  `selectedCountKind`: "2,300 selected" (`'exact'`), "At least 2,298
  selected" (`'atLeast'`), or "About 2,300 selected" (`'estimate'`). The
  count is not a live region; the announcements below cover the
  transitions.
- **Focus.** The recommended pattern keeps one button mounted whose label
  switches between the opt-in and **Clear selection**, so focus never moves.
  If the focused control unmounts after `selectAllMatching()`, the preset
  moves focus on `nextTick` to the first tabbable element in the bar. The
  existing [bulk-actions dismissal](#keyboard-focus-parity-rtl-touch-and-motion)
  rule still moves focus to the select-all checkbox when the bar unmounts.

#### Announcements {#query-selection-announcements}

One polite, atomic region outside `<table>`, filled by
`selectionAnnouncementLabel`:

- `page-selected`: a user selection action (the select-all checkbox or
  checking the last unchecked visible row individually) made the visible
  page fully selected, and `canSelectAllMatching` is `true`. This is the only
  cue for a screen-reader user that the opt-in exists, because the bar sits
  before the table in the Tab order.
- `all-matching`: `selectAllMatching()` ran.
- `cleared`: a user action cleared the selection through
  `clearSelection()` or `resetRowSelection()`.
- `filter-changed`: a filter committed through the table cleared a `query`
  selection. Clearing silently would drop a 2,300-row selection without
  notice. Keeping the selection would leave the bar describing rows that no
  longer match what is on screen.
- Row and select-all toggles announce nothing extra; the checkbox state
  already does. Once the selection no longer matches the announced state
  (for example a row is unchecked after `page-selected`), the region is
  emptied, so repeating the same transition with the same counts produces a
  fresh announcement instead of an unchanged string. Prop-driven changes (URL restore, Back), SSR, and mount
  announce nothing, matching `sortAnnouncement`.

Default strings format numbers with `Intl.NumberFormat` in the runtime's
default locale. They are produced only after a user action, so they cannot
cause a hydration mismatch. Apps localize them through
`selectionAnnouncementLabel`.

### Implementation acceptance cases {#query-selection-acceptance-cases}

1. **Opt-out parity (unit and browser).** With `enableQuerySelection: false`,
   `packages/vue/src/GhostDataTable.selection.test.ts` and
   `tests/e2e/ghost-data-table-selection.spec.ts` pass unchanged, and
   `update:selection` is never emitted.
2. **Mode guard (unit).** With `manualFiltering: false` or
   `manualPagination: false`, `selectAllMatching()` is inert,
   `canSelectAllMatching` is `false`, and a development warning names the
   missing option.
3. **Trace (Vue Test Utils).** Steps 1–8 of the
   [worked trace](#query-selection-trace) assert `selection`,
   `selectedRowIds`, `selectedCount`, the select-all state, the
   announcement, and that no step emits a selection-driven `stateChange`.
4. **Transitions (unit).** Every row of the transitions table, including a
   prop-driven filter change (cleared, no announcement), a same-content new
   filter value such as an equal `Date` (kept), sort and page size (kept),
   `retry()` (kept), and `rowCount` drift (`selectedCount` updates,
   `matchCount` does not). After `selectAllMatching()`, mutating the
   committed `Date` (`setTime()`), range array, or reactive filter object in
   place leaves `selection.query` unchanged, and the next `stateChange`
   clears the selection before it is emitted. `selection.query` contains no
   `Date` instance (a `Date` filter is stored as its ISO string), every
   object and array in it is frozen, and `new Date(stored).getTime()` equals
   the original time. A function, class-instance, invalid `Date`, `bigint`,
   `symbol`, nested `undefined`, `NaN`, `Infinity`, or cyclic filter value,
   or a loaded row with a `NaN` or infinite id, makes `canSelectAllMatching`
   `false` with a warning (and, when that row loads on a later page in
   `query` mode, its toggle and the select-all checkbox are disabled and
   inert), and every supported
   snapshot round-trips through `JSON.stringify` and `JSON.parse` to an
   equal value, including a filter holding `-0` (stored as `0`, and a later
   page or sort change with that live `-0` keeps the selection); a sparse
   array makes `canSelectAllMatching` `false`.
5. **Select-all in `query` mode (unit and browser).** With an empty visible
   row set (an empty response, the last row deleted, or SSR before data),
   both header flags are `false` and `canSelectAllMatching` is `false`,
   even with explicit ids still selected. Unchecking the select-all checkbox adds
   only visible ids to `excludedIds`, checking it removes them, and the
   mixed state follows exclusions on the page.
6. **Estimated totals and counts (unit).** With `rowCountExact: false`,
   labels use the estimate wording, `canSelectAllMatching` is `true` when
   the estimate equals the visible row count, the documented lower bounds
   keep the next page reachable, a `pageCount` override is ignored with a
   warning, and excluding `rowCount` rows leaves the
   `query` selection in place. With an exact `rowCount`, `selectedCountKind`
   is `'exact'` with no exclusions and `'atLeast'` after one, including
   after a response where an excluded row has left the query. An `ids`
   selection reports `'exact'` with `rowCountExact: false`.
7. **Compatibility (unit and `vue-tsc`).** `selectedRowIds` is `[]` in
   `query` mode and equals `ids` in `ids` mode; a bound `selectedRowIds` prop
   is ignored with a warning; `DataTableSelection` narrows on `mode`, and
   reading `excludedIds` without narrowing is a type error.
8. **Async (unit).** A stale page response that arrives after a filter
   change cannot bring back checked rows for the old query: the selection is
   already cleared, and the [request guard](#async-behavior) drops the
   response.
9. **Keyboard, focus, and axe (browser).** On the preset: `Space` on the
   select-all checkbox, `Shift+Tab` to the opt-in, `Enter` activates it,
   focus stays on the mounted button or moves into the bar, the live region
   text matches the trace, **Clear selection** returns focus to the
   select-all checkbox, and axe reports no violations with the bar open and
   closed. Checking the visible rows one by one with `Space` announces
   `page-selected` exactly once, when the last unchecked visible row is
   checked, and not before; a unit test asserts the same for row-by-row
   `toggleSelected` calls. Repeating a transition (select the page, uncheck
   one row, recheck it; or clear, select one row, clear again) announces the
   second time too.
10. **SSR (integration).** A controlled `query` selection renders checked
    rows on the server, hydrates without a mismatch, and leaves the live
    region empty.
11. **Example.** A server invoice example whose mock server resolves query
    selections, including a rejected action, covered by an integration test
    and a browser test.

### Documentation plan {#query-selection-documentation-plan}

- `docs/components/data-table.md`: a "Select every matching row" section
  with the server example, the `selection` shape, a request body sketch, and
  the rule that the server authorizes and runs the action.
- The preset layout slots section lists the new `#bulkActions` props and the
  single-button focus pattern.
- Manifests describe `enableQuerySelection`, `selection`,
  `defaultSelection`, `rowCountExact`, `update:selection`, and
  `selectionAnnouncementLabel`; generated API tables are refreshed with
  `pnpm docs:api:write`.
- A `@ghostvue/vue` minor Changeset, and a `@ghostvue/themes` Changeset if
  the themed wrapper forwards the new props.

### Compatibility {#query-selection-compat-impact}

- Additive and opt-in. Default behavior, events, DOM, and announcements do
  not change, so existing consumers need no migration.
- Opting in changes what `selectedRowIds` and the `#bulkActions`
  `selectedCount` mean for that instance, as described in
  [Backwards compatibility](#query-selection-compatibility). The guide and
  the Changeset call this out.

### Decisions for maintainer review {#query-selection-decisions}

**Resolved 2026-12-04.** The maintainer approved the proposed option for
each item. The alternatives not chosen stay listed as the record of what was
considered.

1. **QS1 — Amend the non-goal.** Replace it with the narrower text under
   [Scope and responsibilities](#query-selection-scope): the table records a
   query selection; resolving, authorizing, and running stay with the
   server. Not chosen: keeping the non-goal and leaving the pattern to each
   app.
2. **QS2 — Opt-in surface.** `enableQuerySelection`, valid only with
   `manualPagination` and `manualFiltering`. Not chosen: always on in server
   mode, which would change `selectedRowIds` for existing apps.
3. **QS3 — Controlled state.** A new `selection` v-model with a
   discriminated union; `selectedRowIds` becomes a read-only projection that
   is `[]` in `query` mode. Not chosen: overloading `selectedRowIds` with a
   sentinel, or filling it with loaded rows, either of which lets an existing
   bulk action silently act on the wrong set.
4. **QS4 — Query identity and snapshot.** Active `columnFilters` plus
   `globalFilter`, stored as a deep, frozen snapshot of JSON-safe values
   (each `Date` stored as its ISO string; other values disable the opt-in)
   and compared
   structurally, including before each `stateChange`;
   `sorting` and `pagination` excluded; an opaque `queryKey` stored but
   never compared. Not chosen: keeping references (in-place edits would
   change the target), keeping frozen `Date` objects (`setTime()` still
   works on them), handing out a defensive copy on every read (the bound
   `selection` object would still be mutable), epoch milliseconds (loses
   the `JSON.stringify` match), requiring apps to treat filters as
   immutable (not enforceable), or an app-supplied clone or equality
   callback.
5. **QS5 — Live membership.** Resolved when the server runs the action, with
   `matchCount` recorded for drift checks and `queryKey` as opaque
   correlation metadata that never changes membership. Not chosen: claiming
   a snapshot the table cannot enforce, or letting `queryKey` pin the action
   to a snapshot while rows and counts show the live query.
6. **QS6 — Select-all checkbox in `query` mode.** Acts on visible rows
   (exclusions), keeping one meaning for that control; **Clear selection**
   clears everything. Not chosen: unchecking it clears the whole query
   selection.
7. **QS7 — Opting in replaces explicit ids.** Not chosen: keeping an
   `includedIds` list alongside the query.
8. **QS8 — A filter change clears and announces.** Not chosen: keeping the
   query (the bar would describe rows the operator no longer sees) or
   re-targeting it to the new filter (which silently changes scope).
   Prop-driven filter changes also clear, without an announcement.
9. **QS9 — Estimated totals and count wording.** `rowCountExact: false`
   switches counts to estimate wording and stops an estimate from refusing
   the opt-in; `rowCount` still bounds pagination, with the documented
   lower bounds that keep rows reachable. Counts are `'atLeast'` once any
   row is excluded, and a `query` selection never clears itself at a zero
   count. Not chosen: a separate pagination bound or a nullable `rowCount`
   (both are pagination changes for their own amendment), or a required
   server-resolved count (an extra request on every exclusion).
10. **QS10 — Implementation gate.** Implementation starts only after this
    amendment merges on `master` with `specStatus: approved` evidence that
    covers QS1–QS9, and a maintainer assigns a target release. The approval
    PR applies the non-goal text, marks this section approved, and adds an
    `implementationGates` entry in `.github/release-scope.json` mapping the
    implementation issue to `data-table` if that issue is public. Runtime
    changes, examples, manifests, and Changesets belong to the
    implementation work, not this amendment.

## Mixed-type sort order amendment (approved) {#mixed-type-sort-amendment}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-25 and implemented.** The text merged in
> [PR #1108](https://github.com/zprue743/ghostvue/pull/1108). This section fixes
> a defect in the default comparator.

### Behavior before the fix {#mixed-type-sort-today}

The default comparator subtracted two numbers, compared two dates, booleans or
bigints with each other, and turned every other pair into text. A column that
mixes numbers with text then had no consistent order: `2` is before `10` as a
number, `10` is before `'15'` as text, and `'15'` is before `2` as text. The
three formed a cycle, so the visible order depended on the order of `data`. A
refresh that returned the same rows in another order could move them, and move
rows between pages.

### Contract {#mixed-type-sort-contract}

The default comparator ranks a present value by type first, and compares values
only within one rank:

| Rank | Values                                   | Order inside the rank                                      |
| ---- | ---------------------------------------- | ---------------------------------------------------------- |
| 1    | `number` and `bigint`, compared together | Numeric and exact, without converting a bigint to a number |
| 2    | `Date`                                   | `getTime()`                                                |
| 3    | `string`, including `''`                 | The shared locale-aware collator                           |
| 4    | `boolean`                                | `false`, then `true`                                       |
| 5    | Anything else                            | The collator on `String(value)`                            |

- **Descending** reverses ranks and values together, so it is the exact mirror
  of ascending. Rows that tie keep their source order in both directions.
- **Missing values are unchanged.** `null`, `undefined`, `NaN` and invalid dates
  are placed by `sortUndefined` before any rank applies.
- **A numeric string is text.** `'15'` sorts with the strings. An app that means
  a number returns one from `accessorFn`; the comparator never guesses.
- **`sortFn` is untouched**, and so is server sorting (`manualSorting`).
- **Several sorted columns** use the same order in each column's turn.

There is no new option. The change adds about 50 B gzip to `GhostDataTable`
(measured with a prototype: 9.09 to 9.14 kB, against a budget of 9.10 kB), so
the fix also raises that budget.

### Invariants and evidence {#mixed-type-sort-evidence}

| Invariant                                                                                       | Violating example                                                      | Evidence                                                                                                                    |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| If a sorts before b and b before c, a sorts before c.                                           | `2`, `10`, `'15'` form a cycle.                                        | Unit: every triple of a fixture that holds each rank, infinities, `''`, and a bigint next to an equal and an unequal number |
| Every order of `data` whose values do not tie gives one visible order.                          | `[10, '15', 2]` and `[2, 10, '15']` sort differently.                  | Unit: every permutation, ascending and descending                                                                           |
| Descending mirrors ascending, except for missing values that `sortUndefined` pins and for ties. | Strings come first in both directions.                                 | Unit                                                                                                                        |
| A page boundary between values that do not tie does not depend on the source order.             | After a refresh, a row shows on pages 1 and 2, and another on neither. | Vue: two permutations, every page read                                                                                      |
| A tie in a mixed column falls through to the next sorted column, then to source order.          | `2` and `2n` do not tie, so the second column never applies.           | Unit and browser: `ghost-data-table-multi-sort`                                                                             |
| Columns that hold one type, `sortFn` columns, and `NaN` or invalid dates sort as they do today. | A `sortFn` receives ranked values, or `NaN` lands between numbers.     | Existing unit suites, unchanged                                                                                             |

### Compatibility {#mixed-type-sort-compatibility}

Only columns that mix types change. A column of numbers with a few strings such
as `'n/a'` now keeps its numbers in numeric order with the strings after them.
A column that mixes numbers and numeric strings changes most: the two groups
separate. The Changeset is a patch that names both cases and the `accessorFn`
answer, and [Sort by several columns](/components/data-table#multi-sort) and the
column documentation gain the rank table.

## Table additions amendment (approved) {#table-additions-amendment}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-25.** [Row virtualization in the
> themed preset](#themed-virtual-preset), the [column layout
> helper](#column-layout-helper) and [range selection](#range-selection) are
> implemented. The text merged in
> [PR #1108](https://github.com/zprue743/ghostvue/pull/1108).
> The approval covers the three contracts below, not the
> [ideas left on hold](#table-additions-on-hold).

### What was considered {#table-additions-considered}

Thirteen data table ideas were reviewed together, because approving them one by
one would grow the table past what its users asked for. One is the
[sort fix above](#mixed-type-sort-amendment). Three were recommended and approved:

1. [Row virtualization in the themed preset](#themed-virtual-preset), which is
   half there and looks broken today.
2. [A column layout helper](#column-layout-helper), so users can hide and
   reorder columns.
3. [Shift range selection](#range-selection) in the preset.

Each one is opt-in. A table that uses none of them keeps today's events, types
and markup, apart from a `data-column-id` on each header cell.

**Size.** Measured in one prototype that also held the sort fix, gzip:

| Entry                               | Today     | Prototype | Budget    | Caused by                                                    |
| ----------------------------------- | --------- | --------- | --------- | ------------------------------------------------------------ |
| `GhostDataTable`                    | 9.09 kB   | 9.25 kB   | 9.10 kB   | About 0.05 sort fix, 0.11 range selection                    |
| `GhostDataTablePreset`              | 14.82 kB  | 15.05 kB  | 16.10 kB  | Range selection and its message                              |
| `@ghostvue/themes` `data-table.css` | 2.52 kB   | 2.80 kB   | 2.60 kB   | Virtualized preset styles                                    |
| `@ghostvue/vue` in total            | 225.15 kB | 225.95 kB | 226.00 kB | Also the column layout helper, which only its importers load |

Three budgets rise: `GhostDataTable`, `data-table.css`, and, because it is left
with 50 B, the `@ghostvue/vue` total. Each change sets the new number from its
own measurement and stays within 0.1 kB of this table, or explains why not. The
prototype left out `data-column-id` and the measured header height.

### Row virtualization in the themed preset {#themed-virtual-preset}

#### Before this contract {#themed-virtual-preset-today}

The headless `GhostDataTablePreset` takes `virtualization`, and its template ref
has `scrollToRow`, `scrollToOffset`, `getScrollOffset` and
`invalidateTabbableCache`
([virtualization spec](/specs/data-table-virtualization)). The themed preset
accepted and forwarded the same prop, but until this contract shipped:

- **Its ref had none of the four members**, so an app could not return to a row.
- **It lost the table styles.** The recipe matched the table as a direct child
  of the preset's wrapper, and the viewport element sat in between. In Chromium
  the sort buttons fell back to browser buttons, the sort mark was gone, and
  `stickyHeader` did nothing.
- **Its rows were 61 px tall** with a selection column whatever `rowHeight` said,
  which the fixed mode reported as `GHOST060`.

#### Contract {#themed-virtual-preset-contract}

No new prop. With `virtualization` set on the themed preset:

- **Ref.** The themed preset exposes `GhostDataTablePresetExposed`: the same four
  members, results and `GHOST070` warning as the headless one.
- **Styles.** The header, sort marks, hover, selection wash, inline padding,
  card variant, forced colors and disabled look are those of the same table
  without `virtualization`.
- **Fixed rows.** In the default `'fixed'` mode the theme makes every data row
  exactly `rowHeight` tall and the header row at least that tall: fixed table
  layout, no block padding, and one line of text, with an ellipsis in body cells.
  In a header too narrow for its label, the label is cut and the sort mark stays
  visible. A cell does not clip while a control in it has visible focus, so focus
  rings stay whole. The selection and expansion columns get a width that fits
  their control, because a fixed layout would otherwise make them too narrow.
  Open detail rows keep their own height.
- **Measured rows.** With `rowHeightMode: 'measured'`, text wraps and cells keep
  the density's padding. The theme still uses a fixed table layout, so columns do
  not shift while scrolling.
- **Sticky header.** `stickyHeader` pins the header inside the viewport. The
  preset measures the header row and publishes its height on the viewport as a
  custom property, which the theme uses as the block-start scroll padding. A
  revealed or focused row is therefore never under the header, also when a label
  wraps or a touch target makes the header taller. Until the first measurement
  the padding is `rowHeight`. `GhostDataTableViewport` on its own still never
  sets scroll padding.
- **Focus ring.** The viewport is a Tab stop and shows the theme's focus ring.
- **Column widths** stay the app's CSS. So that a width follows its column when
  columns are hidden or moved, both default renderers put `data-column-id` on
  each header cell, as [`GhostDataGrid`](/specs/data-grid) does. In a fixed
  layout the header cell sets the width of the whole column.
- **App-owned.** `viewportAttrs` still sets the bounded height, and wins over
  the theme. `rowHeight` must be larger than the tallest control in a row. For
  the selection checkbox that is `--ghost-control-size-md-min` (36 px, or 40 px
  in the spacious density), and 44 px for every control where touch is the main
  pointer. `GHOST060` reports a data row that does not fit.

A manual composition with `GhostDataTableViewport` keeps its own CSS, as today.

**Returning to a row.** The table does not move focus itself, because only the
app knows which control in the row was used. The app scrolls first and focuses
its own control after the row has rendered:

```ts
const preset = useTemplateRef<GhostDataTablePresetExposed>('preset')
const list = useTemplateRef<HTMLElement>('list')

async function returnTo(invoiceId: string) {
  // `false` when a filter or a new page left the row out: focus the region.
  const found = preset.value?.scrollToRow(invoiceId, { align: 'nearest' })
  await nextTick()
  const target = found
    ? `[data-invoice="${CSS.escape(invoiceId)}"]` // set in the app's #id slot
    : '[data-part="viewport"]'
  list.value?.querySelector<HTMLElement>(target)?.focus()
}
```

**Turning it off.** Without `virtualization`, every row renders, `scrollToRow`
returns `false`, `getScrollOffset` returns `0`, and nothing scrolls the page. To
return to a row then, the app focuses its control directly, and the browser
scrolls to it.

#### Invariants and evidence {#themed-virtual-preset-evidence}

| Invariant                                                                                                                             | Violating example                                                 | Evidence                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `scrollToRow` on the themed ref mounts an offscreen row, and the app can focus it.                                                    | The method is `undefined`, or focus falls to `<body>`.            | Browser: 500 rows, row 300, `toBeFocused()`, and the row's top is at or below the header's bottom |
| A fixed data row is `rowHeight` tall in both sizes, with selection and expansion columns.                                             | A row measures 61 px for `rowHeight: 40`.                         | Browser: measured height, no `GHOST060`                                                           |
| The virtualized table looks like the plain one.                                                                                       | Browser-default sort buttons, or a header that scrolls away.      | Browser: computed styles; visual baselines in light, dark and forced colors                       |
| A sort, or a filter that keeps the row, leaves focus on the same row's control. A filter that removes it moves focus to the viewport. | Focus lands on another row that took its place.                   | Browser: themed preset, sorting and filter set by the app while the control is focused            |
| The scroll padding equals the header height in both modes.                                                                            | A wrapped label or a 44 px sort button covers the revealed row.   | Browser: a wrapping label in measured mode, and a coarse pointer in fixed mode                    |
| A focused control in a cell shows its whole focus ring.                                                                               | The ring of a button in an actions column is cut at the row edge. | Browser: computed overflow and a visual baseline                                                  |
| A width set by `data-column-id` stays with its column.                                                                                | After a move, the width lands on the next column.                 | Browser: hide and move, then measure                                                              |
| Without `virtualization`, markup is unchanged except for `data-column-id`, and so are computed styles.                                | A plain table gets a fixed layout.                                | Existing visual baselines, unchanged                                                              |
| Strict templates accept the ref type and reject unknown `virtualization` keys.                                                        | The ref is typed without `scrollToRow`.                           | Type fixture                                                                                      |

### Column layout helper {#column-layout-helper}

#### Today's behavior {#column-layout-today}

The `columns` prop on both default renderers already decides which columns show
and in what order, and the root's `columns` decides what can be sorted, filtered
and searched. Visibility and order are therefore possible today. What each app
has to write is the state behind them: a saved order that survives a release
that adds or removes a column, and a guard against hiding everything.

#### Contract {#column-layout-contract}

A separate composable owns that state. It renders nothing, and `GhostDataTable`
does not import it.

```ts
/** A user's column preference. Plain JSON, so an app can store it. */
export interface DataTableColumnLayout {
  /** Column ids in display order, hidden ones included. */
  order: string[]
  /** Ids the user has hidden. */
  hidden: string[]
}

export interface DataTableColumnLayoutItem {
  id: string
  /** The column's `header`, or its id. */
  label: string
  visible: boolean
  /** `false` for an always visible column, a hidden one, and the last visible one. */
  canHide: boolean
}

export interface UseGhostDataTableColumnLayoutOptions<
  TColumns extends readonly { id: string; header?: string }[],
> {
  /** The columns given to `GhostDataTable`. Never mutated. */
  columns: MaybeRefOrGetter<TColumns>
  /** Controlled layout. */
  layout?: MaybeRefOrGetter<DataTableColumnLayout | undefined>
  /** Initial layout when uncontrolled. Later changes are ignored. */
  defaultLayout?: MaybeRefOrGetter<DataTableColumnLayout | undefined>
  onLayoutChange?: (layout: DataTableColumnLayout) => void
  /** Columns that show, and cannot be hidden, whatever the layout says. */
  alwaysVisible?: MaybeRefOrGetter<readonly string[] | undefined>
}

export interface UseGhostDataTableColumnLayoutReturn<
  TColumns extends readonly { id: string; header?: string }[],
> {
  /** The reconciled layout. */
  layout: ComputedRef<DataTableColumnLayout>
  /** Pass to the renderer's `columns` prop. Keeps the slot types of `columns`. */
  visibleColumns: ComputedRef<TColumns[number][]>
  /** Every column in order, for a chooser. */
  items: ComputedRef<readonly DataTableColumnLayoutItem[]>
  /**
   * Adds the id to `hidden` or removes it. Returns `false` when nothing was
   * requested, for example when hiding the last visible column.
   */
  setColumnVisible: (id: string, visible: boolean) => boolean
  /** Moves a column to an index of `items`, clamped to its ends. */
  moveColumn: (id: string, toIndex: number) => boolean
  /** Requests `{ order: [], hidden: [] }`: every column, in definition order. */
  resetLayout: () => void
}
```

**Reconciling a saved layout.** `layout` is computed from the stored value and
the current `columns`, and reading it never writes:

- An id that no column has, or that appears twice, is dropped.
- A column the saved order does not know is visible and goes right after the
  column that precedes it in `columns`, or first when there is none. A new
  column therefore appears where the developer put it.
- `hidden` keeps the user's choice for an always visible column, so the choice
  returns when the column is no longer listed there.
- If nothing would be visible, the first column in order is removed from
  `hidden`, so it stays visible when another column is shown later.
- An action writes one new object that starts from the reconciled layout, and
  calls `onLayoutChange` once. A controlled parent may refuse it by not updating
  `layout`.
- `{ order: [], hidden: [] }` means nothing is saved yet. A parent that loads the
  layout later starts with that value rather than `undefined`, which would switch
  from uncontrolled to controlled and report `GHOST001`.

**What it leaves alone.** Hiding or moving a column never changes sorting,
filters, selection or `stateChange`. The global filter still searches a hidden
column, and a table can stay sorted by one. Because users could not then see why
the rows are in that order, the documented recipe keeps a sorted column visible:
it cannot be hidden while it is sorted, and it stays visible after the sort is
cleared, so the focused sort button never disappears. An app can treat filtered
columns the same way. Pass `visibleColumns` to the renderer only: removing a
column from the root's `columns` would also drop its sort and search.

**Virtualized tables.** When the root's columns change, the viewport forgets the
row heights it measured and which rows have no control. It does not see the
renderer's `columns`, so hiding a wrapping column would leave wrong heights for
unmounted rows, and showing a column of buttons could leave rows out of the Tab
order. This contract closes that gap for `GhostDataTablePreset`: a change in the
column ids it renders has the same effect there as a change of the root's
columns. An app that puts `GhostDataTableTable` in a viewport calls
`invalidateTabbableCache()` for the Tab order. Its measured heights correct
themselves only as rows mount.

**Storage and SSR.** The app stores the layout. A layout read from
`localStorage` is not known on the server, so load it after mount into the
controlled value, or keep it where the server can read it.

#### The chooser {#column-layout-chooser}

No chooser component. A documented example composes one from `GhostPopover`,
`GhostCheckbox` and `GhostButton` in the preset's `#toolbarEnd` slot:

```vue
<script setup lang="ts">
// The app stores this, and may load it after mount.
const saved = ref<DataTableColumnLayout>({ order: [], hidden: [] })
const sorting = ref<DataTableColumnSort[]>([])
const status = ref('')
const { items, visibleColumns, setColumnVisible, moveColumn } =
  useGhostDataTableColumnLayout({
    columns,
    layout: saved,
    onLayoutChange: (next) => (saved.value = next),
    alwaysVisible: () => ['customer', ...sorting.value.map(({ id }) => id)],
  })

// A sorted column also leaves `hidden`, so it stays when the sort is cleared.
watch(
  [sorting, saved],
  () => sorting.value.forEach(({ id }) => setColumnVisible(id, true)),
  { immediate: true },
)

async function move(event: MouseEvent, id: string, toIndex: number) {
  const button = event.currentTarget as HTMLElement
  if (!moveColumn(id, toIndex)) return
  await nextTick()
  // Moving the row in the DOM can drop focus, so return it to the same button.
  button.focus()
  const index = items.value.findIndex((item) => item.id === id)
  const label = items.value[index]?.label ?? id
  status.value = `${label}, column ${index + 1} of ${items.value.length}`
}
</script>

<!-- inside GhostPopoverContent, which is named "Columns" -->
<ol>
  <li v-for="(item, index) in items" :key="item.id">
    <label>
      <GhostCheckbox
        :model-value="item.visible"
        :disabled="item.visible && !item.canHide"
        @update:model-value="setColumnVisible(item.id, $event)"
      />
      {{ item.label }}
    </label>
    <GhostButton
      :aria-label="`Move ${item.label} earlier`"
      :aria-disabled="index === 0 || undefined"
      @click="move($event, item.id, index - 1)"
    />
    <GhostButton
      :aria-label="`Move ${item.label} later`"
      :aria-disabled="index === items.length - 1 || undefined"
      @click="move($event, item.id, index + 1)"
    />
  </li>
</ol>
<p role="status" class="visually-hidden">{{ status }}</p>
```

- Every action works with `Tab`, `Space` and `Enter`. There is no drag, so there
  is no second path to keep in step.
- A move button at the end of the list stays focusable (`aria-disabled`), so
  focus is not lost when a column reaches the first or last place.
- The status names the column and its new place. The checkbox announces its own
  change.

#### Invariants and evidence {#column-layout-evidence}

| Invariant                                                                                                            | Violating example                                               | Evidence                                                                                       |
| -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| A user can hide, show and reorder columns with the keyboard, and focus stays on the control.                         | After a move, focus is on `<body>`.                             | Browser: the example, `toBeFocused()` after each step, axe with the popover open               |
| The same stored layout gives the same columns after a remount.                                                       | The table mounts with definition order.                         | Vue and browser: remount with the emitted object                                               |
| Adding and removing columns keeps the order of the rest and mutates no input.                                        | A new column lands last, or the saved array is edited in place. | Unit: frozen inputs; a new first, middle and last column, two new neighbors, a removed one     |
| A layout loaded after mount applies without a warning.                                                               | `GHOST001` in the console.                                      | Vue: empty layout, then a stored one                                                           |
| Clearing the sort of a column that was saved as hidden keeps focus on its sort button.                               | The header unmounts and focus is on `<body>`.                   | Browser: a default sort on a hidden column, cleared from its header                            |
| At least one column is visible.                                                                                      | A layout that hides every id renders an empty table.            | Unit: a saved layout that hides all, then showing a second column; repeated `setColumnVisible` |
| Header and body cells stay in the same order, matched by id.                                                         | The Amount heading sits above customer names.                   | Vue: both renderers after a move and a hide                                                    |
| Changing the layout emits no table event and keeps selection and the active row.                                     | Hiding a column emits `update:sorting` or `stateChange`.        | Vue: event log; browser: the focused row control keeps focus while another column hides        |
| In a virtualized preset with measured rows, after a wrapping column is hidden, `scrollToRow` still lands on the row. | The spacers keep the old heights.                               | Browser: hide, then reveal an unmounted row                                                    |
| In a virtualized preset, a newly shown column of buttons is in the Tab order.                                        | Tab skips rows that had no control before.                      | Browser: `virtualization`, show an actions column, Tab across unmounted rows                   |
| `visibleColumns` keeps typed cell slots.                                                                             | `#amount`'s `value` becomes `unknown`.                          | Type fixture                                                                                   |

### Shift range selection {#range-selection}

#### Today's behavior {#range-selection-today}

`Shift`+click on a row checkbox selects that one row, like a plain click.
Selecting twelve neighboring rows takes twelve clicks. The renderers' checkbox
handler receives only the new value, so an app cannot add the behavior from
outside without a second, conflicting update.

#### Contract {#range-selection-contract}

| Surface                                                                                           | Addition                                                                                   |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `GhostDataTablePreset` (headless and themed)                                                      | `enableRangeSelection?: boolean`, default `false`. Needs `enableRowSelection` on the root. |
| `GhostDataTablePreset`                                                                            | `messages?: Partial<GhostDataTablePresetMessages>`                                         |
| `toggleRowSelected` on the composable, the root slot, and the ref of the headless and themed root | Third argument `options?: DataTableToggleRowOptions`                                       |
| `row.toggleSelected` in the root slot                                                             | Second argument `options?: DataTableToggleRowOptions`                                      |

```ts
export interface DataTableToggleRowOptions {
  /**
   * Applies the change to every row from the last toggled row to this one, as
   * displayed. Without a usable last row, only this row changes.
   * @default false
   */
  range?: boolean
}

export interface GhostDataTablePresetMessages {
  /**
   * Announced after a range changed more than one row. `count` is the number of
   * rows that changed. "3 more rows selected" or "3 rows cleared"
   */
  rangeSelected: (count: number, selected: boolean) => string
}
```

A manual composition passes `{ range: true }` from its own `Shift` handling, so
the root needs no new prop. `messages` is the [shared
convention](../standards/public-api.md#convention-messages) for new strings; the
preset's shipped label props stay as they are.

**What a range is.**

- It starts at the row whose selection `toggleRowSelected` last changed, whether
  or not that was a range. It ends at the row being toggled. Both ends are
  included.
- It covers `getRowModel()` between them, in the order shown now: after sorting,
  filtering and paging. With virtualization that includes unmounted rows between
  the two, and never a hidden, filtered-out or unloaded row.
- Every row in it takes the new state of the checkbox that was activated. So
  `Shift` on a selected row clears the range.
- The start is dropped when the row is no longer in `getRowModel()`, when
  anything else has changed its selection since, or when anything but a row
  toggle empties the selection. After a filter, a page change, a removal or
  **Clear selection**, `Shift` therefore toggles one row, and that row starts
  the next range.
- One activation writes the selection once: one `update:selectedRowIds` or
  `update:selection`. Ids outside the range stay. A range that changes nothing
  emits nothing.
- With a `query` selection, the range adds to or removes from `excludedIds` in
  the same way. Rows whose id cannot be sent are skipped.

**Locked rows.** `GhostDataTable` has no per-row selection lock, and a range
treats every row alike, as select all does. A lock is
[left on hold](#table-additions-on-hold), because it would have to cover the
checkbox, select all, query selection and the counts together. Until then an app
that selects by id can filter locked ids out of its controlled `selectedRowIds`,
which also covers ranges. That has limits the guide must name: the header
checkbox never reads as fully selected and so cannot clear, the app needs its own
**Clear selection** button and a visible reason on the row, and it does not work
with `enableQuerySelection`.

**Input.** Any pointer click on a row checkbox with `Shift` held, and
`Shift+Space` on a focused one. As for [`Shift+Space` on sort
buttons](#shift-space-activation-and-focus-stability), the key press decides, so
releasing `Shift` just before `Space` still gives a range. Focus stays on the
activated checkbox, and the click leaves no page text selected. Touch has no
`Shift`: every row stays reachable by its own checkbox and by select all.

**Announcement.** A sighted user sees the rows fill. For everyone else the
preset's polite `selection-status` region, rendered with either
`enableRangeSelection` or query selection, says how many rows changed once the
update is applied. Each range is announced, even when its text equals the last
one, and any later selection change clears the message. A range that changed one
row or none, or that the parent refused, says nothing. When the range completes
a page and query selection has its own message, that message is used, so the
region never says two things.

#### Invariants and evidence {#range-selection-evidence}

| Invariant                                                                       | Violating example                                                                                                    | Evidence                                                                                                                                                                   |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Selecting row 2 and then `Shift`-activating row 5 selects rows 2 to 5, once.    | Two `update:selectedRowIds` events, or only row 5.                                                                   | Browser: mouse and `Shift+Space`, both directions; Vue: event count, controlled and uncontrolled, and through the themed root's ref                                        |
| A range follows the displayed order after a sort.                               | It selects the rows that were between them in `data`.                                                                | Vue: sort between the two activations                                                                                                                                      |
| Rows that are not displayed never change.                                       | The start is filtered out, and the range selects everything from the top.                                            | Vue: filter, page change, removal and server page replacement between the activations                                                                                      |
| Rows the app filters out of `selectedRowIds` stay unselected.                   | A locked invoice between the two ends is selected.                                                                   | Browser: a filtered model, by pointer and keyboard                                                                                                                         |
| `Shift` released before `Space` still gives a range.                            | Only one row changes.                                                                                                | Browser: real key events                                                                                                                                                   |
| Without `enableRangeSelection`, `Shift` changes one row and no region is added. | An upgrade changes what `Shift`+click does.                                                                          | Vue: markup snapshot; browser                                                                                                                                              |
| The change is announced once with the right count.                              | "4 more rows selected" when three changed, silence for a second range of equal size, or an old message that returns. | Browser: region text, a DOM change for two equal ranges in a row, an empty region after a plain toggle; manual NVDA with Firefox and VoiceOver with Safari before `stable` |
| In a virtualized table, a range spans unmounted rows.                           | Only mounted rows are selected.                                                                                      | Browser: `scrollToRow` between the activations                                                                                                                             |

### Ideas left on hold {#table-additions-on-hold}

The approval of this amendment does not cover these. Each needs its own decision.

| Idea                               | Why it waits                                                                                                                                                                                                                                                           |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Resizing and pinning columns       | Since built: [Column widths and pins](#column-widths-and-pins). It waited because it needs a saved width per column, a keyboard resizer and measured offsets, which is best added to the column layout once that has been used. Widths can be set in CSS by column id. |
| Reordering rows                    | An order the user sets conflicts with sorting, filtering and pages, and `GhostBoard` already moves items by pointer and keyboard.                                                                                                                                      |
| Groups and nested rows             | Since built: [Nested rows](#nested-rows), outside the table. It waited because it changes the row model that selection, paging and virtualization share, and belongs with the deferred treegrid work. One level of detail rows exists.                                 |
| Group aggregates and pinned totals | Since built: [Total row](#total-row). It waited for groups. A manual composition could already show a total in a `<tfoot>`.                                                                                                                                            |
| Faceted header filters             | Since built: [Filter choices](#filter-choices). It needed the approved [header filter control](#header-filter-control-amendment), which has since been built. The counts are a separate import that reads the rows.                                                    |
| Browser history                    | Covered: the [server example](/components/data-table#server-data) syncs sort, filters and page with the router, including Back. A built-in version would tie the table to one router.                                                                                  |
| CSV and JSON export                | Covered: [CSV export](/plans/csv-export) was decided as a recipe outside the table, and JSON needs only `JSON.stringify` of the same records, with any bigint turned into text.                                                                                        |
| Rows that cannot be selected       | Not one of the thirteen; it came up with ranges. It has to cover the checkbox, select all, query selection and the counts at once.                                                                                                                                     |
| Excel export                       | It needs a workbook dependency. Excel opens the CSV file.                                                                                                                                                                                                              |
| Rendering only the visible columns | It pays off with hundreds of columns and depends on pinning. Hiding columns with the column layout lowers the number of cells first.                                                                                                                                   |

### Documentation plan {#table-additions-documentation}

- Themed preset: a themed version of `virtual-preset-invoices` that uses
  `stickyHeader`, selection and "return to the row", and a themed part in
  [Virtualize the preset](/components/data-table#large-data-sets-preset).
- Column layout: `examples/data-table/column-chooser.vue` with a saved layout and
  a sorted column that cannot be hidden, a "Let users choose columns" section,
  and the API of the composable.
- Range selection: turned on in one existing selection example, with a visible
  hint that `Shift` selects a range, and a section that names the limits for
  locked rows.
- When the column layout ships, the
  [out-of-scope list](/components/data-table#api) in the guide drops "reorder".
  It still names resize and frozen columns.

### Compatibility {#table-additions-compatibility}

- Everything is additive, and each part needs a minor Changeset. The new optional
  parameters do not break a caller; a consumer who implements
  `UseGhostDataTableReturn` by hand can ignore the argument.
- **Header cells gain `data-column-id`**, which shows in markup snapshots.
- **Themed virtualized presets change their look.** Apps that already style
  around the gap keep their own CSS, since the theme's rules have no specificity,
  but should remove it. The Changeset says so.
- The [non-goals](#non-goals) keep resize and drag handles, grouping and
  aggregation. On approval, "Column resize/reorder drag handles" stays true: the
  column layout has no drag. The virtualization spec's non-goals for themed
  styling and sticky headers point here instead, as does the guide's note that
  the themed table does not offer virtualization yet. The CSV plan's remark that
  columns cannot be reordered is updated.

### Approved decisions {#table-additions-decisions}

@zprue743 approved these on 2026-12-25.

1. **TA1: sort fix.** Rank by type, then compare
   ([contract](#mixed-type-sort-contract)). Not chosen: comparing the whole
   column as text when it mixes types, because one `'n/a'` would put `10` before
   `2`; and reading numeric strings as numbers, which guesses.
2. **TA2: themed virtualization.** The theme owns row height in fixed mode, and
   the ref matches the headless preset. Not chosen: a `focusRow` method, because
   a row has no focus target of its own.
3. **TA3: column layout.** A composable and an example. Not chosen: state in
   `GhostDataTable`, which every table would pay for, and a chooser component.
4. **TA4: range selection.** Built into the root's toggle, for about 0.11 kB, and
   turned on in the preset. Not chosen: a separate import. It would see the click
   only from outside the checkbox, so one activation would write the selection
   twice, and with a controlled model the second write could undo the first.
5. **TA5: locked rows.** No per-row selection lock now, so a range can select any
   row between its ends.

## Report and layout amendment (approved) {#report-layout-amendment}

> [!IMPORTANT]
> **Approved 2026-12-27** by @zprue743 in
> [PR #1322](https://github.com/zprue743/ghostvue/pull/1322), for 0.10.0.
> Each part ships as its own change. [Column widths and pins](#column-widths-and-pins) and the
> header control are implemented in
> [PR #1329](https://github.com/zprue743/ghostvue/pull/1329). The [filter choices](#filter-choices),
> [nested rows](#nested-rows) and the [total row](#total-row) are implemented in
> [PR #1348](https://github.com/zprue743/ghostvue/pull/1348), with the example that
> moves rows and the guide part about exporting local data. The amendment answers the
> [ideas left on hold](#table-additions-on-hold) by the last amendment.

### What was considered {#report-layout-considered}

| Idea                               | Proposal                                                                                                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Resizing and pinning columns       | **Add.** [One design](#column-widths-and-pins) for the table and the data grid.                                                                                                      |
| Filters in headers, with counts    | **Add.** Build the approved [header filter control](#header-filter-control-amendment) and a [function that counts the choices](#filter-choices).                                     |
| Groups and nested rows             | **Add**, as a [separate composable](#nested-rows). The table itself does not change.                                                                                                 |
| Group sums and a total row         | **Add** a [total row](#total-row). A group's sum is ordinary data in the group's row.                                                                                                |
| Reordering rows                    | **An example.** The app owns the order, so two buttons in a cell that move the record are enough. For dragging there is [`GhostBoard`](/specs/board).                                |
| Browser history                    | **Exists.** The [server example](/components/data-table#server-data) has it, with late answers from the server covered.                                                              |
| CSV and JSON export                | **Exists**, as a [recipe](/plans/csv-export). The guide gains a short part for a table with local data, which reads `getPrePaginationRowModel()`.                                    |
| Excel export                       | **Left out.** It needs a workbook library. Excel opens the CSV file, and an app that needs a real workbook can load a library when the user exports.                                 |
| Rendering only the visible columns | **Left out.** The [shared contract for long lists](/plans/shared-row-virtualization#shared-contract) declined it. Hidden columns and unmounted rows lower the number of cells first. |

Every addition is opt-in. A table that uses none of them keeps its markup, keys
and events.

**Size.** These are estimates in compressed size, not measurements. Each build
measures, and stops to ask if it needs more.

| Entry                                      | Budget today | Estimate                                               |
| ------------------------------------------ | ------------ | ------------------------------------------------------ |
| `GhostDataTable`                           | 9.40 kB      | No change                                              |
| `GhostDataTableTable`                      | 3.80 kB      | At most 1.0 kB more: header slot, widths, pins, totals |
| `GhostDataTablePreset`                     | 16.40 kB     | At most 1.0 kB more, for the same                      |
| `GhostDataTableColumnResizer` (new)        | None         | About 2 kB, as `GhostSplitterHandle` (1.90 kB)         |
| `useGhostDataTableSubRows` (new)           | None         | About 1.5 kB                                           |
| `getDataTableFilterChoices` (new, in core) | None         | About 0.4 kB beside the filter code it uses            |

**Measured** for the header slot, widths and pins, without the total row. The
table is 0.15 kB over its estimate, and the shared 1.0 kB is used up in both
renderers, so the total row needs an answer of its own before it is built.

| Entry                                    | Before   | After    | New limit |
| ---------------------------------------- | -------- | -------- | --------- |
| `GhostDataTable`                         | 9.30 kB  | 9.30 kB  | 9.40 kB   |
| `GhostDataTableTable`                    | 3.75 kB  | 4.95 kB  | 5.00 kB   |
| `GhostDataTablePreset`                   | 16.26 kB | 17.35 kB | 17.40 kB  |
| `GhostDataTableColumnResizer`            | None     | 1.97 kB  | 2.10 kB   |
| `GhostSplitterHandle`, which shares code | 1.86 kB  | 1.91 kB  | 1.95 kB   |
| `@ghostvue/themes` `data-table.css`      | 3.10 kB  | 4.26 kB  | 4.40 kB   |

A table without widths, pins and header controls also loads this code. The
handle is only loaded where an app imports it.

**Measured** for the filter choices, nested rows and the total row. The total row is built into the
renderers. Its cells, pins and focus handling share their code, and a part of its own would
have to repeat it. It takes the two renderers about 0.5 kB beyond the shared 1.0 kB.

| Entry                                               | Before   | After    | New limit |
| --------------------------------------------------- | -------- | -------- | --------- |
| `GhostDataTableTable`                               | 4.95 kB  | 5.21 kB  | 5.35 kB   |
| `GhostDataTablePreset`                              | 17.35 kB | 17.80 kB | 17.85 kB  |
| `@ghostvue/themes` `data-table.css`                 | 4.26 kB  | 4.36 kB  | 4.40 kB   |
| `@ghostvue/core/table`, with the filter choices     | 1.45 kB  | 1.81 kB  | 1.85 kB   |
| `useGhostDataTableSubRows`, beside `GhostDataTable` | None     | 0.78 kB  | None      |

### Column widths and pins {#column-widths-and-pins}

#### User task {#column-widths-task}

A person widens "Customer" to read long names, keeps it in view while scrolling
sideways to "Balance", and finds the same layout tomorrow. Today an app can set
widths in CSS by column id. It has to write dragging, keys, saving and offsets
itself.

#### Contract {#column-widths-contract}

`GhostDataTableTable`, `GhostDataTablePreset` and
[`GhostDataGrid`](/specs/data-grid#grid-widths-and-pins) gain two props that only
display what the app gives them:

| Prop            | Type                                         | Default     | Contract                                                       |
| --------------- | -------------------------------------------- | ----------- | -------------------------------------------------------------- |
| `columnWidths`  | `Readonly<Record<string, number>>`           | `undefined` | Width in CSS pixels by column id, padding and border included. |
| `pinnedColumns` | `Readonly<Record<string, 'start' \| 'end'>>` | `undefined` | The edge at which a column stays in view, by column id.        |

A new part, `GhostDataTableColumnResizer`, is the handle. It goes in the
[`#headerControl` slot](#header-filter-control-amendment), beside a filter button if there
is one, or in a grid's [header cell](/specs/data-grid#grid-header-controls). As a part of
its own, only tables that let people resize pay for it.

```vue
<GhostDataTablePreset
  :columns="visibleColumns"
  :header-controls="['customer', 'balance']"
  :column-widths="layout.widths"
  :pinned-columns="layout.pinned"
>
  <template #headerControl="{ columnId, label }">
    <GhostDataTableColumnResizer
      :column-id="columnId"
      :label="`Width of ${label}`"
      :widths="layout.widths"
      @update:widths="setColumnWidths"
    />
  </template>
</GhostDataTablePreset>
```

| Resizer prop | Type                               | Default                           | Contract                                                        |
| ------------ | ---------------------------------- | --------------------------------- | --------------------------------------------------------------- |
| `columnId`   | `string`                           | **required**                      | The column whose header holds the handle.                       |
| `label`      | `string`                           | **required**                      | Its accessible name.                                            |
| `widths`     | `Readonly<Record<string, number>>` | `undefined`                       | The same record as `columnWidths`. Works with `v-model:widths`. |
| `min`, `max` | `number`                           | `48`, `1000`                      | Limits in pixels.                                               |
| `step`       | `number`                           | `16`                              | Pixels for each arrow key.                                      |
| `valueText`  | `(width: number) => string`        | ``(width) => `${width} pixels` `` | What a screen reader says for the value.                        |
| `disabled`   | `boolean`                          | `false`                           | Shows the handle without a Tab stop or a reaction.              |

| Resizer event   | Payload                               | When                                                                                                    |
| --------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `update:widths` | `Record<string, number>`              | A new record for each change, at most once per frame while dragging.                                    |
| `resizeEnd`     | `{ columnId: string, width: number }` | Once after a finished drag or a key press that changed the width. Not after a canceled drag. Save here. |

**Widths**

- While no rendered column has an entry in either prop, the browser sizes the columns as today.
- From the first entry on, the renderer adds a `<colgroup>`, sets `table-layout: fixed`, and
  makes the table as wide as its columns together. A column without an entry gets 160 px. The
  columns for selection and details take `--ghost-data-table-control-column-size`,
  48 px by default. Nothing is measured, so the server renders the same.
- **The first resize does not jump.** The first record that the handle emits holds the
  drawn width of every rendered column, not only its own.
- Entries for hidden or unknown columns stay in the record.
- The table can end up narrower than its container. Other columns never change
  width to fill the space.
- Text that does not fit is cut or wrapped by the app's CSS, as today.

**Pins**

- A pinned cell is `position: sticky` with an offset equal to the widths of the
  pinned columns between it and that edge. It carries `data-pinned="start"` or `"end"`. Start
  and end follow the text direction. The columns for selection and details pin with the first `start` column.
- Pins do not reorder. The helper below puts pinned columns at the edges.
- Focus is never covered. On its own scroll container (`containHorizontal` or
  the virtual viewport) the renderer sets `scroll-padding-inline` to the pinned
  widths. Chromium does not scroll to a control that is partly inside that padding, so there
  the renderer also scrolls a control that gets keyboard focus out from under the pinned cells. When another element scrolls, the app sets it there.
- **Narrow screens.** While the pinned columns would cover more than half of
  the scroll container, no column is pinned. Columns keep their order.
- A pinned cell needs a background that is not see-through, also when its row is
  hovered or selected. The theme sets it. For a headless table the guide shows the CSS.

**The layout helper** stores both, so one saved object holds the whole layout:

```ts
interface DataTableColumnLayout {
  order: string[]
  hidden: string[]
  /** Absent until a column has been resized. */
  widths?: Record<string, number>
  /** Absent until a column has been pinned. */
  pinned?: Record<string, 'start' | 'end'>
}

interface DataTableColumnLayoutItem {
  // …
  pinned: 'start' | 'end' | undefined
}

interface UseGhostDataTableColumnLayoutReturn {
  // …
  setColumnWidths: (widths: Record<string, number>) => void
  /** `undefined` unpins. Returns `false` when nothing was requested. */
  setColumnPinned: (id: string, side: 'start' | 'end' | undefined) => boolean
}
```

- Layouts saved before this version stay valid. Entries for columns that no longer
  exist are dropped, as in `order`.
- `items` and `visibleColumns` list `start` columns first and `end` columns last.
  `moveColumn` stays within the column's own group.
- `resetLayout` clears widths and pins too.

#### Keyboard and accessibility {#column-widths-accessibility}

The handle has `role="separator"`, `aria-orientation="vertical"`, `aria-valuenow`,
`aria-valuemin`, `aria-valuemax` and `aria-valuetext`. In a table it is a Tab
stop after the sort button and any filter button.

| Key                        | Behavior                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `ArrowLeft` / `ArrowRight` | Moves the handle that way on screen by `step`. In RTL, `ArrowLeft` widens a column. |
| `Home` / `End`             | The narrowest and the widest allowed width.                                         |
| `Escape`                   | During a drag, returns to the width from before it. Otherwise it is not handled.    |

The handle of an `end` column sits at its inner edge, and the arrows follow the
handle there too.

- **Pointer.** The hit area is 24 px wide, and 44 px for a coarse pointer. The theme places the handle at the edge of its header cell. For a headless table the guide shows the CSS. Dragging
  does not sort and does not select text.
- **Without dragging.** Some people can point but not drag. The column chooser example
  gains "Narrower", "Wider" and "Pin" buttons that call the helper, and the guide says
  that every table with handles needs such a way.
- **Header name.** The renderer keeps the header's name clean with the `aria-label` that
  the [header control](#header-filter-control-amendment) already specifies.
- **Tab stops.** Each handle is one. The guide recommends handles only for columns with
  long or uncertain content.

#### Evidence {#column-widths-evidence}

| Must hold                                                                         | Would break it                                       | Evidence                                                                  |
| --------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------- |
| Resizing one column leaves every other column's width as it was.                  | The first drag makes the table jump.                 | Browser, three engines: measure all headers before and after              |
| The same drag and the same keys give the same limits, in LTR and RTL.             | In RTL the column shrinks while the handle grows it. | Browser: pointer and keyboard, `start` and `end` pins                     |
| `Escape` leaves no trace.                                                         | `resizeEnd` fires, or the new width stays.           | Browser: controlled and uncontrolled                                      |
| Widths and pins stay with their column after a move and after hiding another one. | Pinned cells overlap or leave a gap.                 | Browser: compare header and cell edges; unit test for the helper          |
| A focused control never lies under a pinned column.                               | `Tab` lands on a button that is covered.             | Browser: `Tab` and `Shift+Tab` through a scrolled table, also virtualized |
| On a 320 px screen every column can be read.                                      | Two pinned columns cover the screen.                 | Browser                                                                   |
| A resize never sorts, and `Enter` on the handle does not either.                  | Letting go of the handle toggles the sort.           | Browser                                                                   |
| A layout saved by 0.9 loads unchanged.                                            | It throws, or it is reset.                           | Unit test                                                                 |
| Server and client agree.                                                          | A hydration warning.                                 | SSR test                                                                  |
| Without the two props, markup stays the same.                                     | A `<colgroup>` appears in every table.               | Existing snapshots                                                        |
| The name and the value are spoken.                                                | "Separator" alone.                                   | Manual: NVDA with Firefox and VoiceOver with Safari                       |

**Already observed** in a throwaway page in Chromium: `<col>` widths include padding
and border with both border models. `scroll-padding-inline-start` keeps a focused button
clear of a pinned column that covered it without the padding. A partly covered button stays
where it is, which the build found and handles.

**Not checked by hand yet:** how NVDA with Firefox and VoiceOver with Safari speak the name and the
value of the handle.

#### Not included {#column-widths-not-included}

- **Fitting a column to its content** on double-click. A virtual table knows only the mounted rows.
- **Dragging headers to reorder.** The chooser has buttons for it.
- **Percentages and flexible widths.** An app can calculate pixels.

### Filter choices with counts {#filter-choices}

#### User task {#filter-choices-task}

From the "Status" heading, a person opens a filter that says "Open 12, Paid 48,
No status 3", picks one, and sees the choices under "Region" shrink to what is left.

#### Contract {#filter-choices-contract}

1. The approved [header filter-control amendment](#header-filter-control-amendment) is
   built as written, in 0.10.0.
2. A function in `@ghostvue/core/table`, beside `filterDataTableRows`, reads the choices for one column:

```ts
interface DataTableFilterChoices {
  /** Distinct values with their number of rows, in the table's sort order. */
  values: readonly { value: unknown; count: number }[]
  /** Rows whose value is `null` or `undefined`. */
  missing: number
  /** Smallest and largest finite number. Absent without numbers. */
  range?: readonly [min: number, max: number]
}

function getDataTableFilterChoices<TData>(
  data: readonly TData[],
  columns: readonly DataTableDataColumn<TData>[],
  columnId: string,
  query: DataTableSelectionQuery,
): DataTableFilterChoices
```

- It counts the rows that match the global filter and the filters of **every other**
  column. The column's own filter does not count, or else choosing "Open" would remove
  "Paid" from the list.
- It uses the same matching as the table, including `filterFn`.
- Values are the same when `Object.is` says so. Dates are compared by their time.
  An app that wants groups, such as months, gives the column an accessor for them.
- An unknown column, or one without an accessor, gives no values.
- It is an ordinary function, so an app puts it in a `computed`, which runs only while the
  filter is open. A server can run it too. For a table with server data the counts
  come from the server.
- The app draws the filter from `GhostPopover` and `GhostCheckbox` and commits with
  `setColumnFilter`. The column needs a `filterFn` that compares whole values, because the table's own filter finds text inside a value: "Paid" would also match "Unpaid".

Focus, keys and names are those of the header control. The count is part of each choice's
label, for example "Paid, 48 rows".

#### Evidence {#filter-choices-evidence}

| Must hold                                                                      | Would break it                            | Evidence                                                   |
| ------------------------------------------------------------------------------ | ----------------------------------------- | ---------------------------------------------------------- |
| With two filters set, each lists what the other one leaves.                    | A column's own filter hides its choices.  | Unit test against a written-out fixture                    |
| With such a `filterFn`, picking a choice shows as many rows as its count says. | "Paid 48" shows 47 rows.                  | Unit test: pick every choice and compare with the table    |
| Clearing by keyboard brings the first choices back.                            | A stale list after the filter is cleared. | Browser: the example, `Escape` returns focus to its button |
| Missing, `NaN` and mixed values are counted once and in order.                 | `NaN` fills the list with single entries. | Unit test                                                  |
| The header control works as approved.                                          | See its own test plan.                    | [Its test plan](#header-filter-control-amendment)          |

**Not included:** a ready-made filter menu, because its look and wording belong to the app.

### Nested rows {#nested-rows}

#### User task {#nested-rows-task}

A person reads invoices grouped by customer, opens one customer, and sees its
invoices sorted by amount. The detail row that exists today holds one free
panel, not rows with the same columns.

#### Contract {#nested-rows-contract}

A composable turns nested records into the flat list that `GhostDataTable` already
shows. Like the [column layout helper](#column-layout-helper) it is a separate import.

```ts
const rows = useGhostDataTableSubRows({
  data: customers,
  columns,
  getRowId: (row) => row.id,
  getSubRows: (row) => row.invoices,
  sorting,
  columnFilters,
  globalFilter,
})
```

```vue
<GhostDataTable
  v-model:sorting="sorting"
  v-model:column-filters="columnFilters"
  v-model:global-filter="globalFilter"
  :data="rows.data.value"
  :columns="columns"
  :get-row-id="(row) => row.id"
  manual-sorting
  manual-filtering
>
  <GhostDataTablePreset :columns="columns">
    <template #name="{ row, rowId }">
      <span :style="{ paddingInlineStart: `${rows.getRowInfo(rowId).depth}rem` }">
        <GhostButton
          v-if="rows.getRowInfo(rowId).hasSubRows"
          v-bind="rows.getToggleProps(rowId)"
          :aria-label="`Invoices of ${row.name}`"
        />
        {{ row.name }}
      </span>
    </template>
  </GhostDataTablePreset>
</GhostDataTable>
```

| Option                                                  | Contract                                                                           |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `data`, `columns`, `getRowId`                           | As on `GhostDataTable`. Ids are unique in the whole tree, groups included.         |
| `getSubRows`                                            | `(row: TData) => readonly TData[] \| undefined`. Never changed or sorted in place. |
| `sorting`, `columnFilters`, `globalFilter`              | The same refs that the table is bound to.                                          |
| `openRowIds`, `defaultOpenRowIds`, `onOpenRowIdsChange` | Which rows are open, controlled or not. Closed by default.                         |

| Result                    | Contract                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------- |
| `data`                    | The visible rows in order. Give it to the table.                                                  |
| `leafRows`                | Every matching record without sub-rows, open or not. For sums, so that nothing is counted twice.  |
| `getRowInfo(rowId)`       | `{ depth, hasSubRows, open }`. `depth` starts at 0. An unknown id gives `0`, `false` and `false`. |
| `getToggleProps(rowId)`   | `type`, `aria-expanded` and `onClick` for the app's button.                                       |
| `setRowOpen(rowId, open)` | Opens or closes one row.                                                                          |
| `openAll()`, `closeAll()` | All rows with sub-rows.                                                                           |

- **Sorting** compares rows only with their siblings, with the table's own order.
- **Filtering** keeps a row that matches and every row above it. It does not keep the other
  children of a matching parent. While a filter is active, the rows above a match are open.
  A person can close them until the filter changes. The saved open rows do not change.
- **Pages** count visible rows, so a group can continue on the next page. The guide shows
  the example without pages.
- **Selection** works on visible rows by id. Closing a group keeps the selection inside it. A
  parent and its children are selected separately. "Select all" covers the visible rows.
- **Pruning.** With `manualFiltering` the table never drops the ids of rows that disappear.
  An app that deletes records removes their ids itself.
- **Groups.** The app builds the group records, with sums as ordinary fields. A sum has to
  use `leafRows`, or its own records, to follow a filter.
- **A deleted or moved record** keeps its open state by id.
- **Rows without anything to show.** `hasSubRows` is `false` for a matching parent whose
  children do not match, so it has no button that would open nothing.
- **While a filter is active**, opening and closing does not call `onOpenRowIdsChange`.
- **`setRowOpen` accepts an empty group** and reports it, so that an app can load its rows.
- **Not for server pages.** With `manualPagination` the server has to return the visible rows.

#### Keyboard and accessibility {#nested-rows-accessibility}

The table stays a native table. The toggle is a button with `aria-expanded`, reached with
`Tab` and pressed with `Enter` or `Space`. Its name says what it opens. Focus stays
on it, because its own row does not go away. If the app closes a group while focus is inside,
through `closeAll` for example, it moves focus to the group's button. The guide shows this. Screen
readers do not hear the depth, so a child row should make sense by its own text.

#### Evidence {#nested-rows-evidence}

| Must hold                                                                 | Would break it                               | Evidence                                       |
| ------------------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------- |
| Opening and closing by keyboard keeps focus on the button.                | Focus falls to the page.                     | Browser: `Enter` and `Space`, also virtualized |
| Sorting and inserting siblings keeps the open rows and repeats no record. | A closed neighbor opens instead.             | Unit test with random trees; browser           |
| Siblings have the same order as in a flat table.                          | Mixed values sort differently.               | Unit test: compare with `sortDataTableRows`    |
| A match deep inside a closed group is visible.                            | "No results" with a match.                   | Unit test                                      |
| Clearing the filter restores the open rows from before.                   | Everything stays open.                       | Unit test                                      |
| Sums are the same with groups open and closed.                            | A closed group is missing, or counted twice. | Unit test on `leafRows`                        |
| Server and client render the same rows.                                   | A hydration warning.                         | SSR test                                       |
| The slot's `row` has the app's type.                                      | `row.name` is `unknown`.                     | Strict-template fixture                        |

#### Not included {#nested-rows-not-included}

- **A `treegrid` with arrow keys.** It stays deferred. For moving through a hierarchy there is `GhostTree`.
- **Selecting a parent with its children.** It needs a third state and a rule for filtered children.
- **Grouping by a column.** One `reduce` in the app does it, and the app decides on the sums.
- **Loading children when a row opens.** The app can fill them when `onOpenRowIdsChange` reports the row, but an empty
  group has no toggle before that.

### Total row {#total-row}

#### User task {#total-row-task}

A person filters invoices and reads the sum of what is left under "Amount". A manual table
can have a `<tfoot>` today. The ready-made renderers cannot.

#### Contract {#total-row-contract}

A column can have a `footerCell`:

```ts
interface DataTableColumnDef<TData> {
  // …
  /** Content of this column's cell in the total row. */
  footerCell?: (context: DataTableFooterCellContext<TData>) => VNodeChild
}

interface DataTableFooterCellContext<TData> {
  column: DataTableColumnDef<TData>
  /** Every row that matches the filters, on all pages. With server data, the rows in `data`. */
  rows: readonly DataTableRow<TData>[]
}
```

- When a rendered column has one, `GhostDataTableTable` and `GhostDataTablePreset` add a
  `<tfoot>` with one row and a cell for each column. Cells without a
  `footerCell` are empty, as are those for selection and details.
- The app writes the word "Total", usually in the first column. With [nested rows](#nested-rows) it adds up `leafRows` and not `rows`, which holds the groups too.
- The row cannot be selected, sorted or opened. It has no part in counts of rows, except `aria-rowcount`
  and `aria-rowindex` in a virtual table, which include it.
- It follows widths and pins. It stays while the table loads. When no row is shown it is not rendered.
- In a virtual table it is `position: sticky` at the bottom of the viewport, and the viewport
  keeps focus clear of it. Elsewhere the guide shows the CSS.
- It is a hook on the column and not a slot, because a slot name could be the id of
  a column. The preset's existing `#footer` layout slot is something else, below the table.

#### Evidence {#total-row-evidence}

| Must hold                                             | Would break it                                 | Evidence                                  |
| ----------------------------------------------------- | ---------------------------------------------- | ----------------------------------------- |
| The sum covers all matching rows and not one page.    | It changes with the page.                      | Vue test: page and filter                 |
| In a virtual table the row stays in view and in line. | Cells drift from their columns while resizing. | Browser: scroll both ways, compare edges  |
| "Select all" and range selection do not include it.   | One row too many is selected.                  | Vue test                                  |
| The last row can be read and focused above the total. | The total covers it.                           | Browser: `Tab` to the last row's checkbox |
| A table without `footerCell` has no `<tfoot>`.        | An empty row after the upgrade.                | Existing snapshots                        |

### Documentation plan {#report-layout-documentation}

- `column-chooser.vue` gains widths, pins and saving.
- New examples: header filters with counts, customers with invoices and a total, and rows with "Move up" and
  "Move down" buttons.
- Guide sections for each addition, for the CSS of pinned cells, and for exporting a local
  table as CSV or JSON.
- The [out-of-scope list](/components/data-table#api) in the guide drops what ships.

### Compatibility {#report-layout-compatibility}

- Additive. Each part is its own change with a minor Changeset, for `@ghostvue/vue`,
  `@ghostvue/themes`, and `@ghostvue/core` for the filter choices.
- New exports: `GhostDataTableColumnResizer` (also themed) with its props and events types,
  `useGhostDataTableSubRows` with its options and result types, `getDataTableFilterChoices`, `DataTableFilterChoices` and
  `DataTableFooterCellContext`. The header control brings the types that it lists.
- `widths` and `pinned` are new optional members of `DataTableColumnLayout`. Code that builds
  a layout as `{ order, hidden }` in `onLayoutChange` has to copy them, or it drops them.
- `columnWidths` and `pinnedColumns` are controlled only, without a `default…` twin. The
  renderers never change them. The resizer's `widths` does work uncontrolled, but then nothing
  shows the new width, so the guide always binds it.
- When a part ships, the [non-goals](#non-goals) for frozen columns, drag handles, grouping and
  aggregation point here, and so does the [list of ideas on hold](#table-additions-on-hold).

### Approved decisions {#report-layout-decisions}

@zprue743 approved these on 2026-12-27.

1. **TR1: the resizer is a part of its own** in the header slot. Not chosen: a
   `resizable` prop on the renderers, which about 2 kB in every table would pay for.
2. **TR2: widths are pixels and add up.** Not chosen: other columns that shrink or grow to
   fill the space, because then one drag changes several saved widths.
3. **TR3: pins switch off when they cover more than half.** Not chosen: leaving it to each
   app, because it would be noticed only on a phone.
4. **TR4: nested rows are a composable, and the table stays a native table.** Not chosen: a
   row model inside `GhostDataTable`, which every table would pay for.
5. **TR5: the header filter control gets 0.10.0 as its release**, with a function for the
   choices and no built-in filter menu.
6. **TR6: Excel export and rendering only the visible columns are left out.** Moving
   rows, browser history and CSV stay examples.

## Row header column amendment (approved) {#row-header-amendment}

> [!IMPORTANT]
> **Approved 2026-12-30 for 0.12.0** by @zprue743 in
> [PR #1437](https://github.com/zprue743/ghostvue/pull/1437).
> Implemented in [PR #1451](https://github.com/zprue743/ghostvue/pull/1451).

**User task.** A screen reader user moves down the Status column and wants to hear whose status it is.

**Problem.** In a data table every body cell is a plain cell, so moving down a column reads only the
status. [`GhostDataGrid`](/specs/data-grid) has `rowHeader` on a column, and the plain table can write
`scope="row"`. The data table has no way to do it.

### Contract {#row-header-contract}

```ts
interface DataTableColumnDef<TData> {
  /** Renders this column's body cells as row headers. At most one column. @default false */
  rowHeader?: boolean
}
```

- **Markup.** `GhostDataTableTable` and `GhostDataTablePreset`, headless and themed, render that column's body cells
  with `GhostTableHeaderCell` and `scope="row"`, so the element is `<th>`. Content, slots, widths, pins and
  the column's place stay the same.
- **One column.** As in the grid, the first column with `rowHeader` in `columns` is used, and development
  warns about a second. When that column is hidden, the table has no row header. It does not choose
  another one.
- **Total row.** If the column has a `footerCell`, its cell in the total row is a row header too, so "Total"
  names that row.
- **Not affected:** the cells for selection and expanding, the detail row, rows for loading, empty and
  skipped rows, sorting, filters, and the names of the row's checkbox and expand button.
- **A table that the app builds itself** with `useGhostDataTable` writes the `GhostTableHeaderCell` itself. The composable
  returns no attributes for cells today, and that does not change.
- **Look.** The text of a row header is semibold in our themes, as it is in the plain table. Color, size,
  alignment, and hover and selection backgrounds are those of the other cells.

### Evidence {#row-header-evidence}

| Must hold                                                                                 | Would break it                                    | Evidence                                           |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Each body row has one `rowheader` with the cell's text                                    | A `<th>` without `scope`, or two                  | Vue test of both renderers, and Playwright by role |
| It holds with a window of rows, reordered and pinned columns, and nested rows             | The first cell is the header, whatever its column | Vue test, and Playwright on the pinned example     |
| Hiding the column leaves a table without row headers                                      | Another column takes over                         | Vue test                                           |
| The total row's label is a row header                                                     | "Total" is a plain cell                           | Vue test                                           |
| A row header lines up with its column heading and takes the selected and hover background | Centered text, or a gap in a selected row         | Pictures in light, dark and forced colors          |
| Without `rowHeader` the markup is the same                                                | A changed snapshot                                | Existing tests                                     |

Not tried yet. Planned with NVDA and VoiceOver, before `stable`: moving down a column reads the row's
name with each value.

### Compatibility {#row-header-compatibility}

Minor for `@ghostvue/vue` and `@ghostvue/themes`: one optional member of `DataTableColumnDef`. CSS or tests of an app that look for `td` do not
find the cells of a column that opts in. `DataGridColumnDef` keeps its own `rowHeader` with the same meaning.

### Decision for review {#row-header-decision}

**The app names the column.** Alternative: take the first column by itself. In many tables that is a date or a number, and
then every cell in the row is announced with it.
