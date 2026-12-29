---
schemaVersion: 1.0.0
component: GhostDataGrid
components:
  - GhostDataGrid
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the whole specification, including E1–E10 and the proposed answers to the three review questions (no requestId, reopen from the current value, iOS keyboard dismissal discards), on 2026-11-30; recorded in PR #649: https://github.com/zprue743/ghostvue/pull/649. Design approval only; not merge approval of any implementation or release inclusion. On 2026-12-27 zprue743 approved the spreadsheet work amendment with GS1–GS6 as written, for 0.10.0; recorded in PR #1322: https://github.com/zprue743/ghostvue/pull/1322. Design approval only; not merge approval of any implementation. On 2026-12-27 zprue743 approved the direction of the total row amendment, and on 2026-12-29 let the 0.10.0 contracts go ahead without a separate approval of each text; GT1–GT5 were accepted under that after an independent review, recorded in PR #1374: https://github.com/zprue743/ghostvue/pull/1374. zprue743 did not review GT1–GT5 one by one. Design approval only; not merge approval of any implementation. The onReject amendment of the cell ranges was accepted under the same statement of 2026-12-29 after an independent review, recorded in PR #1384: https://github.com/zprue743/ghostvue/pull/1384. zprue743 did not review it on its own. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-data-grid.manifest.json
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
unresolvedQuestions: []
---

# GhostDataGrid specification

> [!IMPORTANT]
> **Status:** Approved on 2026-11-30 by zprue743 (see [Approval](#approval)).
> It contains the flat grid keyboard navigation contract, recorded as "Flat
> DataGrid keyboard decisions for 0.3.0" for the fully mounted, single-cell
> estimate editor (originally tracked as GHO-252), and the single-cell editing
> contract: public API, `editRequest`, consumer data, rendering, environment,
> and customization scenarios. The keyboard decisions G1–G10 are
> [recorded](#grid-keyboard-decisions) and the editing decisions E1–E10 are
> [approved](#grid-editing-decisions); both are folded into the sections
> below. It is not covered by the approved
> [GhostDataTable specification](/specs/data-table). Hierarchical treegrid
> navigation remains separate design work (see
> [Deferred: treegrid](#grid-keyboard-deferred-treegrid)). Rows that are not mounted came later, as the
> [row window](#grid-row-window).

> **Amendment (approved 2026-12-23, implemented):** a
> `cellErrors` entry may carry an optional `draftText`, and reopening that
> cell's editor starts from it, so a rejected edit can be corrected instead of
> retyped. Without it, reopening still starts from the current value. See the
> [Rejected draft text amendment](#grid-rejected-draft-amendment).

> **Amendment (approved 2026-12-24, implemented):** header and
> body cells carry `data-column-id`, a column may set `align: 'start' | 'end'`
> (reflected as `data-align` and styled by the recipe), column widths are set
> with documented CSS on `[data-column-id]`, and the recipe keeps a long cell
> error from widening its column. See the
> [Column hooks amendment](#grid-column-hooks-amendment).

> **Amendment** ([approved
> 2026-12-25](https://github.com/zprue743/ghostvue/pull/1111) by @zprue743):
> typing on a cell starts its editor (implemented), and a cell can hold buttons,
> selects and other controls without adding `Tab` stops (implemented). Both are
> opt-in. See the [Cell entry amendment](#grid-cell-entry-amendment).

> **Amendment** ([approved
> 2026-12-27](https://github.com/zprue743/ghostvue/pull/1322) by @zprue743,
> for 0.10.0): controls in headers, column widths and pins, and cell ranges with copy and paste, which are
> implemented, and grids with thousands of rows, which are not yet. All are opt-in. See the [Spreadsheet work amendment](#grid-spreadsheet-amendment).

> **Amendment** ([approved](https://github.com/zprue743/ghostvue/pull/1374) for 0.10.0, implemented): a column can have a
> `footerCell`, which adds a read-only total row that the arrow keys reach. See the
> [Total row amendment](#grid-total-row-amendment).

## Purpose and user problems

Phase one deliberately keeps `GhostDataTable` a native `<table>` with ordinary
`Tab` order ([ADR 0014](../adr/0014-datatable-phase-one-architecture.md)).
Spreadsheet-style editing needs a different keyboard model: a planner moves
between cells with the arrow keys, opens an editor on one cell, and returns to
the same cell after the application accepts the edit and reorders the rows.
This specification holds the keyboard, focus, and single-cell editing
contract for that **flat grid**. It follows the
[WAI-ARIA APG data grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/#dataGridsForPresentingTabularInformation).

The motivating workflow: a planner changes Build's estimate from 3 to 8. The
application accepts the edit and reorders the rows by estimate. Because the
planner submitted with `Enter`, focus follows Build's Estimate cell to its new
position. If the application rejects the edit, the planner hears and sees the
reason, and the cell still shows 3. See the
[estimate-edit walkthrough](#grid-estimate-walkthrough).

It defines:

- a named, headless grid with one page `Tab` stop in navigation mode;
- arrow, `Home` / `End`, `Ctrl+Home` / `Ctrl+End`, and `Page Up` /
  `Page Down` movement, including RTL;
- pointer activation of a cell in navigation mode;
- read-only cells and the handoff between navigation mode and an editable
  cell's labeled single-line editor, from the keyboard and from touch or mouse;
- the `editRequest` proposal and the application-owned parsing, validation,
  saving, ordering, and rejection;
- active-cell identity, focus recovery, and draft invalidation across
  insertion, reordering, removal, and external value changes, including the
  empty grid; and
- the evidence the implementation must provide.

## Non-goals

- Hierarchy, expand and collapse, and `role="treegrid"`
  ([deferred](#grid-keyboard-deferred-treegrid)).
- Rows that are not mounted. They came later as an import that the app passes in:
  [Row window](#grid-row-window). Without it, and in custom markup, every row is mounted.
- Range or multi-cell selection and `Shift`+arrow extension. They came later as an
  import that the app passes in: [Cell ranges](#grid-ranges). Selecting rows, and
  selecting cells without that import, stay out. Selection in the
  estimate workflow is application state outside the grid.
- Sorting, filtering, and pagination inside the grid. The application orders
  `data`; the grid renders it in array order. These stay with `GhostDataTable`
  and the application.
- Parsing, validation, saving, optimistic updates, and pending-save UI. The
  grid proposes text; the application decides. A pending indicator, if any, is
  rendered by the application through the `cell` render hook.
- Multi-line, rich, select, date, or other custom editors; clipboard paste into
  cells; undo. `0.3.0` has exactly one editor: a native single-line text input.
  Type-to-edit and clear-on-`Delete` came later as an
  [opt-in](#grid-type-to-edit).
- Header cells as focus targets and controls inside column headers. In
  `0.3.0`, column headers are plain labels outside the navigation sequence. A
  sorting control sits outside the grid in normal page `Tab` order
  ([G5](#grid-keyboard-decisions)). They came later as an opt-in per column:
  [Header controls](#grid-header-controls).
- Links, buttons, and other widgets embedded in cells. `0.3.0` supports display
  content and the specified single-line editor only
  ([G4](#grid-keyboard-decisions)). They came later as an opt-in per column:
  [Controls inside cells](#grid-cell-controls).
- A themed `GhostDataGrid` component in `@ghostvue/themes`. No themed
  wrapper is planned. An opt-in recipe stylesheet for the headless grid is
  approved separately; see the
  [themed recipe amendment](#grid-themed-recipe-amendment).
- Any change to `GhostDataTable`. It keeps native semantics and ordinary `Tab`
  traversal ([Compatibility](#compatibility-and-release-impact)).

## Public API

### Exports

| Export                                    | Package         | Role                                                                    |
| ----------------------------------------- | --------------- | ----------------------------------------------------------------------- |
| `GhostDataGrid`                           | `@ghostvue/vue` | Headless generic component (`generic="TData"`) that renders the grid.   |
| `useGhostDataGrid`                        | `@ghostvue/vue` | State, identity, navigation, and editing engine behind `GhostDataGrid`. |
| `DataGridColumnDef`, `DataGridCellKey`, … | `@ghostvue/vue` | Public types listed below.                                              |

Row identity types are reused from DataTable, not duplicated:
`DataTableRowId`, `DataTableGetRowId`, and `DataTableRow`.

### Types (exact contracts)

```ts
import type { ComputedRef, MaybeRefOrGetter, Ref, VNodeChild } from 'vue'
import type {
  DataTableGetRowId,
  DataTableRow,
  DataTableRowId,
} from '@ghostvue/vue'

/** One data cell, identified by stable IDs, never by DOM position or index. */
export interface DataGridCellKey {
  rowId: DataTableRowId
  columnId: string
}

/**
 * Consumer-owned column definition. The grid reads it and never mutates it.
 * `id`, `accessorKey`, `accessorFn`, `cell`, and `meta` follow the DataTable
 * column conventions; the remaining fields are grid-only.
 */
export interface DataGridColumnDef<TData> {
  /** Stable column ID; the column half of every cell key. Unique per grid. */
  id: string
  /** Plain column header text. Also the default editor label prefix. */
  header: string
  accessorKey?: keyof TData & string
  accessorFn?: (row: TData, index: number) => unknown
  /** Display render hook, invoked as `cell(context)`. Never renders the editor. */
  cell?: (context: DataGridCellContext<TData>) => VNodeChild
  /** Renders this column's body cells as `rowheader`. At most one column. @default false */
  rowHeader?: boolean
  /** Whether a body cell opens the editor. Evaluated per row. @default false */
  editable?: boolean | ((row: TData, rowId: DataTableRowId) => boolean)
  /**
   * Text the editor opens with. Also the baseline for "changed" (E4) and for
   * external-change invalidation (E7).
   * @default value == null ? '' : String(value)
   */
  toDraftText?: (value: unknown, row: TData) => string
  /** Accessible name of the editor. @default `${header}, ${rowHeaderText}` */
  editorLabel?: (context: DataGridEditorLabelContext<TData>) => string
  /** `inputmode` for the editor; affects the touch keyboard only. @default 'text' */
  editorInputMode?: 'text' | 'numeric' | 'decimal'
  /** Opaque consumer metadata; the grid never reads it. */
  meta?: Record<string, unknown>
}

export interface DataGridCellContext<TData> {
  row: TData
  rowId: DataTableRowId
  /** Index of `row` in the `data` array that was passed in. */
  rowIndex: number
  column: DataGridColumnDef<TData>
  /** Runtime value is unknown, as in DataTable. */
  getValue: () => unknown
  /** Result of `column.editable` for this row. */
  editable: boolean
  /** Message of the matching `cellErrors` entry, if any. */
  error: string | undefined
}

export interface DataGridEditorLabelContext<TData> {
  row: TData
  rowId: DataTableRowId
  column: DataGridColumnDef<TData>
  /** Display text of this row's `rowHeader` cell, if the grid has one. */
  rowHeaderText: string | undefined
}

/** The single proposal the grid emits for a changed draft. */
export interface DataGridEditRequest {
  readonly rowId: DataTableRowId
  readonly columnId: string
  /** Accessor value captured when the editor opened; by reference, never cloned. */
  readonly previousValue: unknown
  /** The editor's text at submission, exactly as typed (not trimmed). */
  readonly draftText: string
}

/** App-controlled rejection or validation message shown on one cell. */
export interface DataGridCellError extends DataGridCellKey {
  /** Complete, localized sentence. Shown visibly and announced once. */
  message: string
}

export interface UseGhostDataGridOptions<TData> {
  /** Consumer-owned rows in display order. Read by reference; never mutated. */
  data: MaybeRefOrGetter<readonly TData[]>
  /** Consumer-owned columns in reading order. Never mutated. */
  columns: MaybeRefOrGetter<readonly DataGridColumnDef<TData>[]>
  /** Required in every build; there is no index fallback. */
  getRowId: DataTableGetRowId<TData>
  /** @default [] */
  cellErrors?: MaybeRefOrGetter<readonly DataGridCellError[] | undefined>
  /** See "Type to edit and clear". @default false */
  editOnType?: MaybeRefOrGetter<boolean | undefined>
  onEditRequest?: (request: DataGridEditRequest) => void
}

export interface UseGhostDataGridReturn<TData> {
  /** Rows in display order; same shape as DataTable row models. */
  rows: ComputedRef<readonly DataTableRow<TData>[]>
  columns: ComputedRef<readonly DataGridColumnDef<TData>[]>
  /** Remembered active cell (the `Tab` target); `null` only for the empty grid. */
  activeCell: Readonly<Ref<DataGridCellKey | null>>
  /** Cell whose editor is open, or `null` in navigation mode. */
  editingCell: Readonly<Ref<DataGridCellKey | null>>
  isEditable: (cell: DataGridCellKey) => boolean
  /** Text for the polite status element rendered beside the grid. */
  statusMessage: Readonly<Ref<string>>
  /** Attribute and listener bags for custom markup. */
  getGridProps: () => Record<string, unknown>
  getRowProps: (rowId: DataTableRowId) => Record<string, unknown>
  getCellProps: (cell: DataGridCellKey) => Record<string, unknown>
  getEditorProps: () => Record<string, unknown>
  /** See "Events, callbacks, slots, and exposed methods". */
  focusCell: (cell: DataGridCellKey) => boolean
}
```

The exact attribute bags are implementation detail and are not documented as
a markup contract. What they guarantee is the observable behavior in this
specification.

### Props and configuration

| Prop         | Type                                   | Default  | Notes                                                                       |
| ------------ | -------------------------------------- | -------- | --------------------------------------------------------------------------- |
| `data`       | `readonly TData[]`                     | required | Display order. The grid never sorts, filters, pages, clones, or mutates it. |
| `columns`    | `readonly DataGridColumnDef<TData>[]`  | required | Reading order. Column IDs must be unique.                                   |
| `getRowId`   | `(row: TData, index: number) => RowId` | required | Same contract as DataTable's `getRowId`. Row IDs must be unique.            |
| `cellErrors` | `readonly DataGridCellError[]`         | `[]`     | App-controlled messages; the grid never adds or clears entries.             |
| `editOnType` | `boolean`                              | `false`  | Typing on an editable cell opens it ([contract](#grid-type-to-edit)).       |

- **Accessible name.** `aria-label` and `aria-labelledby` are ordinary
  fallthrough attributes, not props. All fallthrough attributes, including
  `class` and `style`, go to the grid element (`inheritAttrs: false`). In
  development the grid warns once when neither name attribute is present.
- **Duplicate IDs.** In development the grid warns once per duplicate row or
  column ID. Behavior with duplicates is unsupported; the first occurrence
  wins for identity.
- **Row header.** In development the grid warns when more than one column sets
  `rowHeader`, and uses the first.
- **Editor label.** Without a `rowHeader` column and without `editorLabel`,
  the default label is the column header alone, and development builds warn
  that editors in different rows share one name.

### v-model contracts

None. `data` is application state that the grid proposes changes to but never
writes, so there is no `v-model` for values. The active cell is internal,
uncontrolled state: a controlled active cell would let the application move
DOM focus implicitly, which the [focus rules](#grid-keyboard-identity-and-recovery)
forbid. Applications that need to move focus call `focusCell`.

### Events, callbacks, slots, and exposed methods

**`editRequest` event (`onEditRequest` in the composable).** Payload
`DataGridEditRequest` (`{ rowId, columnId, previousValue, draftText }`).

- Emitted **at most once** per editor session, and only when the draft is
  changed: `draftText !== toDraftText(previousValue, row)` by exact string
  comparison (E4). An unchanged draft emits nothing.
- Emitted from `Enter` (not composing) and from `Tab` / `Shift+Tab`. Never
  from `Escape`, focus loss, outside presses, `focusCell`, removal, or
  invalidation.
- On `Enter`, the grid first closes the editor and restores focus to the
  cell, then emits, so a handler that reorders rows runs with the grid already
  in navigation mode (E3). On `Tab` / `Shift+Tab`, the grid emits during the
  keydown without calling `preventDefault()`, lets the browser's default focus
  move leave the grid from the still-mounted editor, and unmounts the editor
  after focus has left.
- The handler's return value is ignored, and the grid does not await it. The
  application parses `draftText`, validates, saves, and then either updates
  `data` (acceptance) or sets a `cellErrors` entry (rejection). `previousValue`
  lets the application detect that the stored value changed underneath the
  edit when cell values are primitives or are replaced rather than mutated in
  place. Because it is passed by reference, an object value mutated in place
  arrives already changed; an application that mutates objects should carry
  its own version field and snapshot it when the editor opens.
- The grid never changes the displayed value itself. Until the application
  changes `data`, the cell keeps showing the old value.

**`cellErrors` (rejection).** See
[Acceptance and rejection](#grid-acceptance-and-rejection) for the rendered
result.

**Slots.**

- `empty`: accessible empty-state content shown inside the empty grid. In
  development the grid warns when `data` is empty and no `empty` slot is
  provided, because the empty grid must expose an empty state.
- Display content of body cells comes from `column.cell`, as in DataTable.
  There are no per-column named slots in `0.3.0`, and the editor cannot be
  replaced.

**Exposed method `focusCell(cell)`.** Moves real DOM focus to the cell with
that row and column ID in navigation mode and makes it the active cell and the
`Tab` stop. Returns `false` and does nothing when the cell does not exist. If
an editor is open, the draft is discarded without emitting (the same as focus
leaving the editor, E5). It never opens the editor. It is the only way the
application moves focus into the grid.

### `useGhostDataGrid`

`GhostDataGrid` is the supported path and is a thin renderer over
`useGhostDataGrid`. The composable is exported as the progressive escape hatch
for applications that must render their own grid markup. Custom markup must
render every row in `rows` order and every column in `columns` order, spread
the returned attribute bags on the grid, row, cell, and editor elements, mount
one editor input only for `editingCell`, and render `statusMessage` in a polite
status element outside the grid element. The behavior and tests in this
specification apply to `GhostDataGrid`; custom markup that drops a bag or
reorders cells is unsupported.

### Acceptance and rejection {#grid-acceptance-and-rejection}

```vue
<script setup lang="ts">
import { ref } from 'vue'
import {
  GhostDataGrid,
  type DataGridCellError,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type DataTableRowId,
} from '@ghostvue/vue'

import { saveEstimate } from './api'

interface Task {
  id: string
  name: string
  owner: string
  estimate: number
}

const tasks = ref<Task[]>([
  { id: 'design', name: 'Design', owner: 'Ana', estimate: 2 },
  { id: 'build', name: 'Build', owner: 'Ben', estimate: 3 },
  { id: 'test', name: 'Test', owner: 'Cy', estimate: 5 },
])
const cellErrors = ref<DataGridCellError[]>([])
// Estimates on their way to the server, as typed, by row ID.
const saving = ref(new Map<DataTableRowId, string>())

const columns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  { id: 'owner', header: 'Owner', accessorKey: 'owner' },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    // An accepted save changes the cell's value, which discards a draft open in
    // the cell. Lock only this cell until its save settles.
    editable: (_task, rowId) => !saving.value.has(rowId),
    editorInputMode: 'numeric',
    cell: ({ row, rowId }) => {
      const draft = saving.value.get(rowId)
      return draft === undefined
        ? String(row.estimate)
        : `${String(row.estimate)}, saving ${draft}`
    },
  },
]

// The app owns ordering: rows are kept sorted by estimate, then name.
function byEstimate(rows: readonly Task[]): Task[] {
  return [...rows].sort(
    (a, b) => a.estimate - b.estimate || a.name.localeCompare(b.name),
  )
}

function setError(request: DataGridEditRequest, message: string | null) {
  cellErrors.value = cellErrors.value.filter(
    (e) => e.rowId !== request.rowId || e.columnId !== request.columnId,
  )
  if (message) {
    cellErrors.value.push({
      rowId: request.rowId,
      columnId: request.columnId,
      message,
    })
  }
}

async function onEditRequest(request: DataGridEditRequest) {
  if (request.columnId !== 'estimate') return
  const { rowId } = request
  const task = tasks.value.find((t) => t.id === rowId)
  if (!task) return
  setError(request, null)
  const draft = request.draftText.trim()
  const estimate = Number(draft)
  if (!Number.isInteger(estimate) || estimate < 1) {
    setError(
      request,
      `${task.name} estimate not saved: enter a whole number of days.`,
    )
    return
  }
  // Set before the first await: the locked cell is what keeps one save per
  // cell in flight. Other cells stay editable and save on their own.
  saving.value.set(rowId, draft)
  let result: Awaited<ReturnType<typeof saveEstimate>>
  try {
    result = await saveEstimate(task.id, estimate, task.estimate)
  } catch {
    result = { ok: false, reason: 'the server could not be reached.' }
  }
  saving.value.delete(rowId)
  if (!result.ok) {
    // Rejection: data is untouched, so the cell keeps its last saved value.
    setError(request, `${task.name} estimate not saved: ${result.reason}`)
    return
  }
  // Acceptance: a new array in a new order, built from the rows as they are
  // now, because other saves may have finished first. Focus follows the IDs.
  tasks.value = byEstimate(
    tasks.value.map((t) => (t.id === rowId ? { ...t, estimate } : t)),
  )
}
</script>

<template>
  <GhostDataGrid
    aria-label="Sprint tasks"
    :data="tasks"
    :columns="columns"
    :get-row-id="(task) => task.id"
    :cell-errors="cellErrors"
    @edit-request="onEditRequest"
  >
    <template #empty>No tasks in this sprint.</template>
  </GhostDataGrid>
</template>
```

- **Acceptance.** The application replaces `data`. The grid re-indexes rows
  by ID; Build's Estimate cell keeps the same key, so focus, which `Enter`
  already returned to that cell, follows it to the new position.
- **While a save is pending.** Only that cell is read-only, so a second estimate
  for it waits until the first settles. It shows the saved value and the one on
  its way ("3, saving 8"). Every other cell stays editable.
- **Rejection.** `data` is unchanged, so the cell shows 3. The application's
  `cellErrors` entry for Build's Estimate is rendered as visible text in the
  cell, referenced by the cell's `aria-describedby`, exposed with
  `data-invalid="true"`, and announced once through the polite status element.
  If the planner reopens the editor, it starts from 3 (not the rejected 8,
  E6), and the input has `aria-invalid="true"` and the same description until
  the application removes the entry. The approved
  [Rejected draft text amendment](#grid-rejected-draft-amendment) lets the
  entry carry the rejected text to reopen from instead; this example does not
  use it.

## State model

The grid has two keyboard modes: **navigation mode**, in which a data cell (or
the empty grid) holds focus, and **edit mode**, in which an editable cell's
labeled editor holds focus. The keys that move between them are in
[Keyboard interaction: edit mode](#grid-keyboard-edit-mode).

Internal state is the remembered active cell key, the editing cell key (or
`null`), and, while editing, the draft text, the opening baseline text
(`toDraftText(previousValue, row)`), and `previousValue`. The draft lives
only in the editor; no other cell re-renders while typing.

| From       | Trigger                                                                | To         | Emits        | Focus                             |
| ---------- | ---------------------------------------------------------------------- | ---------- | ------------ | --------------------------------- |
| Navigation | `Enter` / `F2` on an editable cell                                     | Edit       | nothing      | Editor, whole draft selected (E1) |
| Navigation | Completed primary press on the already active, focused editable cell   | Edit       | nothing      | Editor, whole draft selected (E2) |
| Edit       | `Enter`, not composing                                                 | Navigation | changed only | Same cell (by IDs)                |
| Edit       | `Escape`, not composing                                                | Navigation | nothing      | Same cell                         |
| Edit       | `Tab` / `Shift+Tab`                                                    | Navigation | changed only | Next / previous page stop         |
| Edit       | Focus leaves the editor for anything else (outside press, `focusCell`) | Navigation | nothing      | Wherever it went; not reclaimed   |
| Edit       | Edited row or column removed                                           | Navigation | nothing      | Recovered cell (or empty grid)    |
| Edit       | Edited cell's draft baseline changes, or it becomes read-only          | Navigation | nothing      | Same cell                         |
| Edit       | Rows or columns inserted or reordered                                  | Edit       | nothing      | Stays in the editor               |

### Identity and recovery {#grid-keyboard-identity-and-recovery}

- **Identity.** The active cell is a pair of a row ID and a column ID, not a
  DOM position or index. Row IDs follow DataTable's required `getRowId`
  convention ([Row identity](/specs/data-table#row-identity)); column IDs are
  the column definition IDs. Inserting or reordering rows or columns keeps the same cell
  active.
- **Recovery order.** One update can remove the active row, the active column,
  or both. Recovery resolves the row first, then the column, each against that
  axis's **pre-update** order (display order for rows, reading order for
  columns). On each axis:
  1. If the active ID survives, keep it.
  2. Otherwise take the next surviving ID after it in the pre-update order,
     else the previous surviving ID before it.
  3. If no pre-update ID on that axis survives (every old ID was replaced),
     take the first new ID in display order (rows) or reading order (columns).
- **One result.** The grid applies the final row and column pair once. It does
  not focus an intermediate cell between the row and column steps.
- **No data cell left.** If either axis is empty after the update, the grid
  becomes the named, focusable empty grid with an accessible empty state and
  an ordinary `Tab` exit.
- **Focus inside the grid.** When the active cell holds DOM focus and is
  replaced by recovery, focus moves to the recovered cell (or to the empty
  grid). When the active cell survives but its element is moved by the update
  (for example an accepted reorder) and the move drops DOM focus, the grid
  refocuses the same cell after the update.
- **Focus outside the grid.** When DOM focus is elsewhere, recovery and
  reordering only update the remembered entry target. The grid never moves DOM
  focus in that case, including after external data updates.
- **Empty to populated.** When the first data cell becomes available and the
  empty grid itself still holds DOM focus, real focus and the sole `Tab` stop
  move to the first body cell in reading order. If DOM focus has left the
  grid, that cell becomes the entry target and the user's focus stays where it
  is.

### Draft invalidation {#grid-draft-invalidation}

While an editor is open, each update to `data` or `columns` is checked against
the editing cell key before focus or recovery is applied:

- **Insertion or reorder** of rows or columns: the editor stays open with its
  draft, caret, and selection. If the browser drops focus when the row element
  moves, the grid refocuses the editor and restores its selection range; this
  internal blur is not "focus leaving the editor". A browser may end an active
  IME composition when an element moves; that never submits.
- **Removal** of the edited row or column: the draft is discarded without
  emitting, and [recovery](#grid-keyboard-identity-and-recovery) picks the new
  active cell; because the editor held focus, focus moves to the recovered cell
  (or the empty grid).
- **External value change**: if `toDraftText` of the edited cell's current
  value differs from the baseline captured at opening, the draft is discarded
  without emitting and focus returns to the same cell, which then announces
  its new value. Comparing the draft text rather than the raw value means a new
  row object with the same value does not invalidate the draft. Changes to
  other cells affect the draft only through `toDraftText`: with a callback
  that reads only `value` they never do, but a callback that also reads other
  `row` fields makes those fields part of the baseline, so changing them
  discards the draft.
- **Becoming read-only**: if `editable` becomes `false` for the edited cell,
  the draft is discarded the same way.

Invalidation is observed through Vue reactivity, as in DataTable: a new `data`
reference or a reactive change the accessor reads. In-place mutation of a
non-reactive row object is not observed.

### Loading, empty, disabled, read-only, and error states

- **Read-only** is per cell (`editable`), not a grid-wide state. Read-only
  cells stay in navigation.
- **Empty** is defined in [Identity and recovery](#grid-keyboard-identity-and-recovery)
  and [Semantics](#grid-keyboard-semantics).
- **Error** is the application's `cellErrors`. Errors and read-only state are
  independent: an error on a read-only cell is still shown.
- There is no grid-level `loading` or `disabled` prop in `0.3.0`. An
  application that must block edits while loading makes cells read-only.

### Async behavior

The grid has no async work. Saves are application-owned and may resolve out of
order; the application decides how to order them. An accepted save changes the
cell's draft text, so it discards a draft opened in that cell meanwhile
([Draft invalidation](#grid-draft-invalidation)). The example avoids both
problems: it makes the cell read-only until its save settles, so one cell never
has two saves in flight, and it applies each result to the current rows. Rows
reordered or removed while a save is pending follow the ordinary identity and
recovery rules. A `cellErrors` entry for a cell that no longer exists is
ignored.

## Consumer data

- **Shared conventions with DataTable.** `getRowId` is required in every
  build with no index fallback; `accessorKey` / `accessorFn` resolve values
  with the same precedence and the same `(row, index)` arguments; `cell`
  receives a context with the same `row`, `rowId`, `rowIndex`, `column`, and
  `getValue` fields; `meta` is opaque.
- **Read by reference.** `data` and `columns` are never cloned, deep-watched,
  or mutated. `previousValue` is the accessor result, passed by reference, so
  it is a reliable baseline only for primitive or replaced (immutable)
  values.
- **Display order is array order.** The grid renders rows in `data` order and
  columns in `columns` order. Ordering, including reordering after an accepted
  edit, is the application's.
- **Stable row IDs** across reorder and replacement are what make focus follow
  a cell. An application that mints new IDs on save loses focus recovery to
  the [recovery rules](#grid-keyboard-identity-and-recovery).
- **Draft text.** `toDraftText` must be pure and deterministic, because it is
  also the baseline for change detection and invalidation. Prefer a callback
  that formats only `value`; any other `row` field it reads becomes part of
  the invalidation baseline.
- **Selection** and other per-row application state (for example, which task's
  details are open) live in the application. The grid neither reads nor
  changes them.

## Accessibility contract

### Semantics and focus model {#grid-keyboard-semantics}

- **Named grid.** The grid has an accessible name and follows the APG data
  grid pattern (`grid`, `row`, `columnheader`, `rowheader`, `gridcell`).
- **One page `Tab` stop in navigation mode, roving `tabindex`.** Focus rests
  on the actual cell element, so exactly one data cell (the active cell) is in
  the page `Tab` sequence and every other cell is focusable only
  programmatically. The grid does not use `aria-activedescendant`, because
  "focus rests on the actual cell".
- **One page `Tab` stop in edit mode.** While an editor is open, the editor is
  the grid's only `Tab` stop and the active cell's `tabindex` is `-1`, so
  native `Tab` and `Shift+Tab` leave the grid instead of landing on the cell
  (E8). The cell's `tabindex` returns to `0` when the editor closes.
- **Data cells.** Every data cell participates in navigation, whether or not
  it is editable. A read-only data cell exposes `aria-readonly="true"`. An
  editable cell omits `aria-readonly` and has a labeled single-line editor
  that is mounted only in edit mode. "Data cell" and "body cell" mean the same
  thing in this specification.
- **Row headers.** A body cell that labels its row, such as Task, keeps its
  `rowheader` semantics and is a data cell for navigation. It participates in
  roving focus, including first entry, `Home`, and `Ctrl+Home` when it is the
  first column in reading order. `Enter` and `F2` on a read-only row header
  leave focus on it.
- **Cell content.** A cell holds display content or the specified single-line
  editor. A `controls` column holds links, buttons and other widgets instead
  ([Controls inside cells](#grid-cell-controls)).
- **Column headers.** Plain column headers provide the cell's column label
  and are never focused by grid navigation. They contain no controls, unless a
  column opts in with a [`headerCell`](#grid-header-controls). Then all headers take
  part in the arrow keys.
- **Empty grid.** With no data cell available, the grid element itself is
  named and focusable, exposes an accessible empty state, and is the page `Tab`
  stop. `Tab` and `Shift+Tab` leave it like any other single stop.
- **Visible focus.** The focused cell, and the empty grid when it holds focus,
  must show a visible focus indicator. Styling belongs to the themed layer;
  the headless contract only guarantees that the focused element is the real
  cell (or grid) so `:focus-visible` applies.

### Editor semantics {#grid-editor-semantics}

- The editor is a native `<input type="text">` rendered inside the editing
  cell, with an accessible name from `editorLabel` (default
  "Estimate, Build"), `autocomplete="off"`, `enterkeyhint="done"`, and the
  column's `inputmode`.
- The editor inherits the cell's text direction; the grid sets no `dir`.
- When the cell has a `cellErrors` entry, the editor has `aria-invalid="true"`
  and `aria-describedby` pointing at the cell's error text. When that entry
  carries `draftText`, the editor starts from it under the approved
  [Rejected draft text amendment](#grid-rejected-draft-amendment).
- Error text IDs come from the library's SSR-stable ID helper, so
  `aria-describedby` matches across server and client rendering.

### Keyboard interaction: navigation mode {#grid-keyboard-navigation-keys}

"Reading order" means the inline direction of the grid's writing mode: left to
right in LTR, right to left in RTL. "Displayed row" means the rows currently
rendered, in display order. Navigation changes focus only; it never edits,
selects, sorts, or changes the page.

| Key                     | Behavior                                                                                                                                                                                                                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Tab` (into the grid)   | First entry focuses the first data cell in reading order. Re-entry focuses the remembered active cell when it still exists (see [Identity and recovery](#grid-keyboard-identity-and-recovery)). With no data cell, focuses the named empty grid.               |
| `Shift+Tab` (into grid) | Same target as `Tab`: the grid has one stop, so reverse entry lands on the same remembered or first cell.                                                                                                                                                      |
| `Tab` / `Shift+Tab`     | From a focused cell or the empty grid, leave the grid in the corresponding direction. The active cell is remembered for re-entry.                                                                                                                              |
| `ArrowRight`            | Move to the physical right-hand neighbor in the same row. In RTL that is the previous cell in reading order. Stops at the boundary: in LTR, `ArrowRight` on Build's last cell, Estimate, keeps focus there.                                                    |
| `ArrowLeft`             | Move to the physical left-hand neighbor in the same row. In RTL that is the next cell in reading order. Stops at the boundary.                                                                                                                                 |
| `ArrowDown`             | Move one displayed row down in the same column. From Build's Estimate, reach the next task's Estimate if one exists; on the last row, focus stays.                                                                                                             |
| `ArrowUp`               | Move one displayed row up in the same column. On the first row, focus stays.                                                                                                                                                                                   |
| `Home`                  | First data cell of the current row in reading order (the rightmost cell in RTL).                                                                                                                                                                               |
| `End`                   | Last data cell of the current row in reading order (the leftmost cell in RTL).                                                                                                                                                                                 |
| `Ctrl+Home`             | First data cell of the whole grid in reading order (first row, first cell). The same chord on every platform, including macOS.                                                                                                                                 |
| `Ctrl+End`              | Last data cell of the whole grid in reading order (last row, last cell). The same chord on every platform, including macOS.                                                                                                                                    |
| `Page Down`             | Same column, forward by `max(1, count − 1)` rows, where `count` is the number of fully visible data rows ([Page size](#grid-keyboard-page-size)). Clamped to the last row.                                                                                     |
| `Page Up`               | Same column, back by the same step. Clamped to the first row.                                                                                                                                                                                                  |
| `Enter` / `F2`          | On an editable cell, open its labeled editor and move focus into it ([Edit mode](#grid-keyboard-edit-mode)). On a read-only cell, including a read-only row header, nothing opens and focus stays on the cell. Typing: see [`editOnType`](#grid-type-to-edit). |

Every movement key reveals its target as needed, so a cell reached by
`Page Down`, `Ctrl+End`, or an arrow key in a scrolled viewport is scrolled into
view. At every boundary (first and last row, first and last cell of a row) a
movement key leaves focus where it is; it never wraps to another row or leaves
the grid.

The grid handles `Ctrl+Home` and `Ctrl+End` with the `Ctrl` modifier on every
platform. It does not handle `Cmd` (Meta) chords such as `Cmd+ArrowUp` or
`Cmd+Home`; macOS and the browser keep them. This gives the grid one documented
shortcut pair and preserves native editor behavior.

#### Page size {#grid-keyboard-page-size}

At each `Page Up` or `Page Down` keypress, the grid counts the data rows that
are **fully visible** in the visible part of the grid body:

- The visible area is the grid's own scroll container when it has one, clipped
  by every enclosing scroll container and by the document viewport. When the
  page, not the grid, scrolls the grid, the visible area is the document
  viewport.
- Header rows are not counted, and neither is a row that is only partly visible
  (clipped by any of those boundaries, or under a header or
  [total](#grid-total-row-sticky) that sticks).
- The step is `max(1, count − 1)` rows in the same column, clamped at the first
  or last row, and the target is revealed.

A sliver of a row at an edge cannot inflate the step, and a row taller than the
visible area (count 0) still moves one row, so the key always makes progress
until the boundary.

#### Unhandled keys {#grid-keyboard-unhandled-keys}

In navigation mode the grid leaves `Space`, printable characters, `Delete`,
`Backspace`, `Escape`, and `Shift`+arrows unhandled. It does not call
`preventDefault()` for them, so their browser defaults (for example `Space`
scrolling the page) still apply, and an `Escape` in navigation mode still
reaches an enclosing dialog. They never change the active cell, open an
editor, or change the cell's value. In a grid with [`ranges`](#grid-ranges), `Shift`+arrows select cells and
`Escape` clears that selection first. Other keys not listed in the table are also
left to the browser. With [`editOnType`](#grid-type-to-edit), printable
characters, `Delete` and `Backspace` open the editor on an editable cell. While
a [control in a cell](#grid-cell-controls) has focus, its keys belong to it.

### Pointer activation {#grid-keyboard-pointer-activation}

- A completed primary click or tap on a body cell makes that cell the active
  cell and the remembered `Tab` target, including a read-only cell or row
  header. In navigation mode the cell receives DOM focus, so later keyboard
  navigation starts from it.
- A press that becomes a scroll, or a press that is canceled (for example
  `pointercancel`, or a release outside the cell), does not activate the cell
  and leaves the active cell unchanged.
- **Pointer entry into editing (E2).** A completed primary click or tap on the
  cell that is already the active, focused cell opens its editor when the cell
  is editable, with the whole draft selected. The first press on an inactive
  cell only activates it, so a mouse double-click and two separate taps both
  open the editor, and a single tap never surprises the user with a virtual
  keyboard. A press on a read-only active cell does nothing further.
- **Pointer dismissal (E5).** While an editor is open, a completed press
  anywhere outside the editor moves focus out of it, and the draft is
  discarded without emitting. Focus is **not** reclaimed: it stays where the
  press put it. If the press lands on another body cell of the same grid, that
  cell is then activated and focused by the ordinary rule above. If it lands on
  a non-focusable area, focus goes where the browser puts it (usually the
  document body), and the edited cell remains the remembered `Tab` target. A
  press that becomes a scroll does not move focus and does not discard.

### Keyboard interaction: edit mode {#grid-keyboard-edit-mode}

Edit mode starts from `Enter` or `F2` on an editable cell, or from a press on
the already active editable cell ([Pointer activation](#grid-keyboard-pointer-activation)).
On entry the editor receives real focus with its whole draft selected (E1),
and the editor owns the caret and IME.

| Key                      | Behavior                                                                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arrows, `Home`, `End`    | Native caret movement and text selection in the editor. The grid does not move between cells while editing.                                                               |
| Composition keys (IME)   | The editor owns IME composition. An `Enter` that confirms a composition must not also submit the edit.                                                                    |
| `Enter` (not composing)  | Closes the editor, restores focus to the cell, then proposes a changed draft once through `editRequest`. An unchanged draft proposes nothing.                             |
| `Escape` (composing)     | Belongs to the IME. The editor stays open, the draft keeps its value apart from the IME's own change, and no edit request is emitted.                                     |
| `Escape` (not composing) | Discards the draft and returns focus to the cell. The grid calls `preventDefault()` so an enclosing dialog does not also close (E10).                                     |
| `Tab` / `Shift+Tab`      | Proposes a changed draft once and leaves the grid in the corresponding direction by the browser's default focus move. The edited cell becomes the remembered active cell. |

Composition is detected with the library's existing `isImeComposing` check,
which also covers WebKit's confirming `Enter` keydown that arrives after
`compositionend`.

An `Escape` the IME uses, for example to cancel a composition, never discards
the draft. A later ordinary `Escape`, pressed while no composition is active,
discards the draft and restores focus to the cell.

If something cancels the `Tab` key, such as a focus trap with no other stop,
and focus stays in the editor, the editor closes and restores focus to the
cell, as `Enter` does. The draft was already proposed.

"Restores focus to the cell" means the cell identified by the same row and
column IDs. When the application accepts the edit and reorders the rows, focus
follows that cell to its new position (see
[Identity and recovery](#grid-keyboard-identity-and-recovery)). After a
rejected edit, the cell keeps the value in `data` and shows the application's
message ([Acceptance and rejection](#grid-acceptance-and-rejection)).

Focus leaving the editor by any other route (an outside press, `focusCell`,
the application focusing another control) discards the draft without emitting
and does not reclaim focus (E5). The window or tab losing focus is not focus
leaving the editor: the editor and draft remain when the user comes back.

### Assistive technology expectations {#grid-keyboard-at}

- Moving between cells announces the cell content with its column header, as
  the APG data grid pattern describes. Read-only cells announce their
  read-only state.
- Entering edit mode moves focus into a labeled input, so the editor's name and
  value are announced. Leaving edit mode returns focus to a real cell, except
  for `Tab` / `Shift+Tab` and outside focus loss, where focus is wherever the
  user sent it.
- A new `cellErrors` message is announced once through a polite status
  element rendered outside the grid element (a live region is not a valid
  child of `grid`). The message is also visible in the cell and referenced by
  `aria-describedby`, so it can be reviewed later. Errors already present at
  mount, including server-rendered ones, are not announced.
- Screen-reader table commands keep working because the grid exposes rows,
  column headers, and cells, not a flat list.
- Manual NVDA + Firefox and VoiceOver + Safari evidence is required before the
  grid is promoted to `stable`, per
  [assistive-technology-review.md](../standards/assistive-technology-review.md).
  Automated checks do not replace it.

## Rendering and customization

- **Markup.** `GhostDataGrid` renders a native `<table role="grid">` built from
  the existing `GhostTable` parts, followed by a visually hidden polite status
  element. The wrapper nesting is not public API; the roles, names, states,
  and styling hooks below are.
- **Display content.** `column.cell(context)` renders body cell content, with
  `editable` and `error` in the context. Without it, the cell shows
  `toDraftText(getValue(), row)`.
- **Styling hooks** (public, compatibility-reviewed like props):
  `data-part="grid"`, `"row"`, `"columnheader"`, `"cell"`, `"editor"`,
  `"cell-error"`, `"empty"`, and `"status"`; on cells, `data-active="true"` for
  the remembered active cell, `data-editing="true"` while its editor is open,
  `data-readonly="true"` for read-only cells, and `data-invalid="true"` for
  cells with a `cellErrors` entry. Consumer `class` and `style` merge; they are
  never overwritten. The approved
  [Column hooks amendment](#grid-column-hooks-amendment) adds
  `data-column-id` and `data-align` to header and body cells.
- **Scroll container.** The grid does not create a scroll container. An
  application that wraps it in one must give that wrapper `role="region"` and
  an accessible name, per the repository rule for scrollable regions; page
  size is measured through it ([Page size](#grid-keyboard-page-size)).
- **Lower level.** `useGhostDataGrid` for custom markup, under the constraints
  in [`useGhostDataGrid`](#useghostdatagrid).

### Customization scenarios {#grid-customization-scenarios}

Each task uses the public contract only; none relies on internal markup.

1. **Show a formatted value but edit the raw number.** Show "3 days" while the
   editor opens with "3". Use `cell` to render the display text and
   `toDraftText: (value) => String(value)` for the editor; the app parses
   `draftText` in `editRequest`.
2. **Lock some rows.** Tasks that are done must not be edited. Use
   `editable: (task) => !task.done`. Locked cells stay reachable, expose
   `aria-readonly="true"`, and ignore `Enter`, `F2`, and the second press, as
   the [navigation keys](#grid-keyboard-navigation-keys) already specify.
3. **Reject an edit with a reason.** The server refuses an estimate. Leave
   `data` unchanged and add a `cellErrors` entry with a full sentence; remove it
   on the next proposal for that cell. Focus already returned to the cell on
   `Enter`, so the announcement reaches the user without a focus change.
4. **Keep the grid sorted after a save.** Replace `data` with a reordered array
   in `editRequest`. Because the cell key survives, focus follows the edited
   cell after `Enter`; after `Tab`, only the remembered re-entry target
   follows, since focus is outside the grid
   ([Identity and recovery](#grid-keyboard-identity-and-recovery)).
5. **Jump to a cell from an outside control.** A "Go to first overrun" button
   calls the exposed `focusCell({ rowId, columnId })`. Focus enters the grid in
   navigation mode on that cell, which becomes the `Tab` stop; an open editor
   is discarded first (E5), and the editor never opens by itself. Rename or
   localize editor names, for example "Estimate for Build", with `editorLabel`.

## Environment behavior

### SSR and hydration

- Server markup is deterministic for a given `data`, `columns`, and
  `cellErrors`: the first data cell in reading order (the first column
  definition of the first row) has `tabindex="0"`, every other cell
  `tabindex="-1"`, or the empty grid has `tabindex="0"` and its empty state.
  Reading order does not depend on direction, so no direction measurement is
  needed on the server.
- No editor is ever server-rendered, and the status element renders empty.
  Server-rendered `cellErrors` produce visible text and `aria-describedby` with
  SSR-stable IDs and are not announced after hydration.
- Hydration never moves focus. Direction (for arrow mapping) and page size are
  read only at keypress, in the browser.

### Right-to-left

`ArrowLeft` / `ArrowRight` follow the physical neighbor using the grid
element's computed `direction` at keypress, so inherited `dir` works; `Home` /
`End` follow reading order. In the editor, the browser handles caret movement
and bidirectional text; the grid handles no arrow keys there.

### Mobile and touch

- Touch entry is the second completed tap on the active editable cell (E2).
  The editor must receive focus within the handling of that tap so mobile
  browsers open the virtual keyboard; the implementation mounts the editor and
  focuses it without waiting for a later task. A manual iOS Safari and Android
  Chrome check confirms the keyboard opens.
- `editorInputMode` selects the virtual keyboard; `enterkeyhint="done"` labels
  its return key, which sends `Enter` and proposes the draft.
- On open, the editor is revealed (`nearest` alignment) so a virtual keyboard
  resizing the viewport does not hide it.
- Scrolling with a touch press never activates a cell or discards a draft.
- **Known tradeoff:** on iOS, hiding the virtual keyboard from the accessory
  bar blurs the editor, which discards the draft under E5. Accepted for
  `0.3.0` at approval (see [Approval](#approval)).
- Target size and touch styling belong to the themed layer.

## Performance

- **Scale.** Fully mounted rows only: hundreds of rows and around ten columns
  (on the order of a few thousand cells). Larger data needs a
  [row window](#grid-row-window). The 10k-row DataTable comparison is separate benchmark
  work and does not apply here.
- **Identity indexing.** Row-ID and column-ID index maps are rebuilt in O(n)
  when the `data` or `columns` reference changes, so every movement key is
  O(1), and recovery is O(n) once per update, never per keypress.
- **Movement cost.** An arrow key updates the attributes of the mounted cells and
  renders the content of none. `cell` and `toDraftText` run again for a new `data` array.
  These and `headerCell` run again for a new column object, or a change of reactive state
  that they read. `cell` also runs again when `columns` or `cellErrors` changes, and `cell`
  and `headerCell` when a control is entered or left.
- **Editing cost.** The draft lives in the editor; typing re-renders no other
  cell. Invalidation evaluates `toDraftText` for the one editing cell per
  update.
- **Measurement.** Page size reads row geometry at keypress only, and only for
  rows near the visible area; there are no scroll or resize listeners.
- **No deep work.** No deep watchers on `data`, no copies of rows, and no
  per-cell reactive state beyond what rendering reads.

## Composition

- Reuses `DataTableRowId`, `DataTableGetRowId`, `DataTableRow`, and DataTable's
  accessor resolution (shared internally, not copied).
- Renders native table elements that carry the `GhostTable` classes
  (`ghost-table`, `ghost-table-row`, `ghost-table-cell` and the others), so
  table styling hooks stay consistent. It does not render the `GhostTable`
  part components, whose own `data-part` values would replace the grid's.
- Uses `isImeComposing` for composition-safe `Enter` and `Escape`, the
  library's SSR-stable ID helper for error descriptions, and
  `GhostVisuallyHidden` for the status element.
- Does **not** use `useGhostDataTable`: the grid has no sort, filter, page,
  selection, or expansion pipeline, and running one would duplicate ordering
  that the application owns.
- Does **not** use `useDismissableLayer`: the editor is not an overlay layer,
  and dismissal is defined by focus leaving the editor (E5), which also covers
  keyboard and programmatic focus moves that a pointer-outside listener would
  miss.

## Estimate-edit walkthrough {#grid-estimate-walkthrough}

The fixture is the [acceptance and rejection example](#grid-acceptance-and-rejection)
in LTR: rows Design (2), Build (3), Test (5), columns Task (row header,
read-only), Owner (read-only), and Estimate (editable). Outside the grid, the
application shows a "Details" panel whose selected task, Design, is
application state chosen with an ordinary control before the grid in page
order. The grid never reads or changes that state.

1. **Reach the cell.** `Tab` from the details control enters the grid on Task,
   Design (first entry). `ArrowDown` reaches Task, Build; `End` reaches
   Build's Estimate (3). `ArrowRight` on that last LTR column keeps focus
   there. `ArrowDown` would reach Test's Estimate; `ArrowUp` returns.
2. **Escape.** `Enter` opens the editor labeled "Estimate, Build" with "3"
   selected. Typing "8" replaces it; `ArrowLeft` and `Home` move the caret
   only. `Escape` discards; focus returns to Build's Estimate, which shows 3,
   and no `editRequest` is emitted. Design is still selected.
3. **Unchanged.** `F2` opens the editor; `Enter` without typing closes it and
   returns focus with no `editRequest`.
4. **Accept and reorder.** `Enter`, type "8", `Enter`. Focus returns to Build's
   Estimate, then `editRequest` is emitted once with `rowId: 'build'`,
   `columnId: 'estimate'`, `previousValue: 3`, and `draftText: '8'`. The
   application saves
   and replaces `data` as Design (2), Test (5), Build (8). Focus is on Build's
   Estimate in the last row, found by row and column ID; `ArrowUp` reaches
   Test's Estimate. Design is still selected in the details panel.
5. **Reject.** From the original data, the same edit is proposed and the
   application's save fails with a reason. `data` is unchanged, so Build's
   Estimate shows 3 with the visible message "Build estimate not saved: …",
   `data-invalid="true"`, the message in its description, and one polite
   announcement. Focus stayed on the cell. Reopening the editor starts from
   "3" with `aria-invalid="true"`. Design is still selected.
6. **Tab out and re-enter.** With the editor open and "8" typed, `Tab`
   proposes once and moves focus to the next control after the grid. After an
   accepted reorder, `Shift+Tab` back into the grid lands on Build's Estimate
   at its new position.
7. **Outside press.** With the editor open and "8" typed, clicking the details
   panel discards the draft without `editRequest`; focus stays in the panel,
   not on the cell. The next `Tab` into the grid lands on Build's Estimate.

## Test plan

These cases provide the keyboard, focus, editing, type, and SSR evidence
required for the implementation gate.

The fixture is a fully mounted, rectangular grid of tasks (for example Design,
Build, and Test) whose last column, Estimate, is editable and whose other
columns are read-only. Every Playwright case presses the documented key and
asserts real DOM focus (`toBeFocused()`) and accessible state, never only
`tabindex` values or pointer paths.

- **Framework-neutral unit tests (navigation helpers):** next-cell computation
  for every key in LTR and RTL, including all four boundaries; `Page Up` /
  `Page Down` steps for fully visible row counts of 0, 1, 2, and more
  (`max(1, count − 1)`), with clamping; the fully visible row count when the
  grid's scroll container is clipped by an enclosing scroll container or the
  document viewport, excluding headers and partly visible rows; row and
  column recovery against the pre-update orders (surviving ID kept, next
  survivor, then previous, then the first new ID when every old ID was
  replaced), with the row resolved before the column and one final pair; and
  the transitions to and from the empty grid.
- **Framework-neutral unit tests (editing):** "changed" is exact string
  inequality against `toDraftText(previousValue, row)` (trailing space counts
  as changed); invalidation decisions for insert, reorder, row removal, column
  removal, external value change (including a new object with the same value,
  which does not invalidate), and becoming read-only.
- **Vue component tests:** exactly one cell has `tabindex="0"` at any time and
  it is the remembered active cell; while editing, no cell has `tabindex="0"`
  and the editor is the only tabbable element; read-only cells expose
  `aria-readonly="true"`; editable cells mount a labeled editor only in edit
  mode, with the default and custom `editorLabel`; the empty grid is named,
  focusable, and exposes its empty state; a `rowheader` cell keeps its role and
  is part of roving focus; column headers contain no focusable controls;
  external data updates while focus is outside the grid do not move
  `document.activeElement`; `editRequest` payload and once-only emission for
  `Enter` and `Tab`; no emission for unchanged drafts, `Escape`, outside focus
  loss, `focusCell`, removal, and invalidation; `cellErrors` renders visible
  text, `aria-describedby`, `data-invalid`, `aria-invalid` on a reopened
  editor, and one status announcement per new entry; `data` and `columns`
  are not mutated (frozen fixtures); development warnings for a missing name,
  duplicate IDs, multiple row headers, and a missing `empty` slot.
- **SSR:** `renderToString` output for the fixture and for the empty grid
  matches the documented `tabindex` layout, contains no editor, and has
  matching error description IDs after hydration with no hydration warnings
  and no focus change. Reuse the `apps/nuxt-fixture` SSR app for one
  end-to-end hydration case.
- **Playwright keyboard and focus (`chromium-e2e`):**
  - `Tab` into the grid focuses the first data cell in reading order on first
    entry, which is the Task row header when it is the first column; `Tab`
    and `Shift+Tab` leave in the corresponding direction; re-entry from either
    side lands on the remembered cell, including a read-only one.
  - Every arrow key, including at the first and last row and the first and
    last cell of a row. In LTR, `ArrowRight` on Build's Estimate stays put and
    `ArrowDown` reaches the next task's Estimate.
  - Horizontal navigation in `dir="rtl"`: `ArrowLeft` / `ArrowRight` follow
    the physical neighbor, and `Home` / `End` follow reading order; in the RTL
    editor, arrows move the caret and not the active cell.
  - `Home`, `End`, `Ctrl+Home`, and `Ctrl+End`, with `Home` and `Ctrl+Home`
    reaching the Task row header. `Meta+Home`, `Meta+End`, `Meta+ArrowUp`,
    and `Meta+ArrowDown` do not move the active cell and are not
    default-prevented.
  - `Page Up` / `Page Down` in a scrolled grid viewport, asserting the step
    (`max(1, count − 1)` fully visible rows), clamping, and that the target is
    revealed.
  - **Clipped page:** `Page Up` / `Page Down` with the grid scrolled by the
    document and clipped by the document viewport and by an enclosing scroll
    container, with partly visible rows at both edges, asserting that clipped
    rows, slivers, and the header row are not counted; and with a row taller
    than the viewport, asserting that each press still moves one row until the
    boundary. Each press asserts the focused cell with `toBeFocused()`.
  - `Space`, a printable character, `Delete`, `Backspace`, `Escape`, and
    `Shift`+arrows in navigation mode leave focus on the same cell, open no
    editor, leave the value unchanged, and are not default-prevented.
  - `Enter` and `F2` open the editor on Estimate with the whole draft selected
    and the editor focused, and do nothing on a read-only cell or the read-only
    Task row header. While editing, arrows, `Home`, and `End` move the caret.
    An IME composition confirmed with `Enter` does not submit; the next
    `Enter` proposes the changed draft once and restores cell focus. An
    unchanged draft proposes nothing. `Escape` discards and returns focus.
  - **Composing `Escape`, then ordinary `Escape`:** with an IME composition
    active in Estimate's editor, `Escape` keeps the editor focused and open,
    keeps the draft apart from the IME's own change, and emits no edit request;
    a second `Escape` with no composition active discards the draft and
    returns focus to the Estimate cell. `Tab` and
    `Shift+Tab` propose once and leave the grid in the corresponding direction.
  - **Escape inside a dialog:** with the grid in a `GhostDialog`, `Escape` in
    the editor discards the draft and leaves the dialog open; a second
    `Escape` in navigation mode closes the dialog.
  - **The full [estimate-edit walkthrough](#grid-estimate-walkthrough):**
    Escape, unchanged submission, acceptance with reorder leaving focus on
    Build's Estimate in its new row, rejection keeping 3 with the message,
    description, and announcement, `Tab` out and re-entry after reorder, and
    an outside press that discards without moving focus to the cell. Every
    path asserts the application-owned Design selection is unchanged.
  - **Concurrent saves:** with the documented per-cell lock, the saving cell is
    read-only and shows both values, and no second proposal for it is sent until
    the first save settles. Other cells stay editable, and a save that settles
    while one of them is open keeps that draft. Two saves in different rows that
    settle in either order both appear in `data`. A rejected or failed save
    unlocks the cell, keeps its saved value and shows its error.
  - **Draft invalidation while editing:** inserting a row above and reordering
    rows keep the editor focused with its draft and selection; removing the
    edited row or column discards without emitting and focuses the recovered
    cell; an external value change to the edited cell discards and focuses the
    cell; with a value-only `toDraftText`, an external change to another cell
    keeps the draft, and with a `toDraftText` that reads that other field, the
    change discards it.
  - Removing the focused row and removing the focused column recover focus per
    [Identity and recovery](#grid-keyboard-identity-and-recovery); removing the
    last row leaves a named, focusable empty grid that `Tab` exits.
  - **Simultaneous row and column replacement:** one update that removes the
    focused cell's row and column moves focus once to the recovered pair
    (row first, then column, against the pre-update orders); an update that
    replaces every row ID or every column ID focuses the first new row or
    column; an update that empties either axis focuses the named empty grid.
    The same updates with focus outside the grid leave focus where it was and
    change only the re-entry target.
  - **Repopulation from empty:** with the empty grid focused, adding rows moves
    real focus to the first body cell in reading order, and that cell is the
    only `Tab` stop; with focus outside the empty grid, adding rows leaves focus
    where it was, and the next `Tab` into the grid lands on the first body cell.
  - An external update while focus is outside the grid leaves focus where it
    was and changes the re-entry target.
  - **Pointer activation, then keyboard:** clicking Build's Estimate, and
    separately tapping a read-only cell, focuses that cell; the next arrow key
    moves from it, and leaving and re-entering with `Tab` returns to it. A
    press that turns into a scroll, and a press canceled before release, leave
    the previous active cell and focus unchanged.
  - **Pointer and touch editing (Chromium with touch emulation, and WebKit):**
    the first tap on Build's Estimate only focuses it; the second tap opens
    the editor focused; a double-click opens it; a tap on another cell while
    editing discards and focuses that cell; a touch scroll while editing keeps
    the editor and draft; switching windows and returning keeps the draft.
- **axe:** zero `@axe-core/playwright` violations in navigation mode, edit
  mode, with a visible cell error, and in the empty grid.
- **Type tests (`*.test-d.ts`):** `TData` is inferred from `data`;
  `accessorKey` rejects non-keys; `getRowId` is required; `editable` and
  `toDraftText` callbacks receive `TData`; the `editRequest` handler receives
  `DataGridEditRequest` with `rowId: DataTableRowId`, `columnId: string`,
  `previousValue: unknown`, and `draftText: string`; `cellErrors` entries
  require `message`; `focusCell` accepts `DataGridCellKey` and returns
  `boolean`; no exported type uses `any`.
- **Manual:** iOS Safari and Android Chrome open the virtual keyboard on touch
  entry; NVDA + Firefox and VoiceOver + Safari before promotion to `stable`.
- **Regression:** the native DataTable keyboard fixture in
  `tests/e2e/ghost-data-table.spec.ts` (header sort buttons, checkboxes,
  expand buttons, focus on detail collapse) stays green unchanged, proving
  phase-one native semantics and `Tab` order are untouched.

## Documentation plan

Written with the implementation, after approval:

- `docs/components/data-grid.md`: purpose, when to use DataGrid instead of
  DataTable, generated props, events, slots, and exposed tables from the
  manifest, the keyboard tables for both modes, and the styling hooks.
- Executable examples under `examples/data-grid/`: a basic read-only grid, the
  estimate editor with acceptance and reorder, rejection with `cellErrors`,
  locked rows, and an RTL grid. The estimate example doubles as the
  walkthrough fixture.
- Accessibility guidance: naming the grid, writing complete error sentences,
  labeling editors with a row header or `editorLabel`, and naming a scroll
  wrapper.
- Edge-case guidance: stable row IDs across saves, why focus follows on
  `Enter` but not after `Tab`, out-of-order saves, and draft invalidation.
- The customization scenarios above, linked from the component page.
- A manifest at `packages/vue/manifests/ghost-data-grid.manifest.json`
  generated with `pnpm manifests:write`, and a roadmap row update.

## Compatibility and release impact

**Native DataTable phase one is unchanged.** `GhostDataTable`,
`GhostDataTableTable`, and `GhostDataTablePreset` keep native `<table>`
semantics, no `role="grid"`, no arrow-key cell movement, and the `Tab` order in
[Keyboard interaction](/specs/data-table#keyboard-interaction) and
[Keyboard, focus parity, RTL, touch, and motion](/specs/data-table#keyboard-focus-parity-rtl-touch-and-motion).
Nothing here is opt-in on `GhostDataTable`; it applies only to the separate
grid component this specification describes.

- All exports are new and additive. The reused DataTable types are not
  changed. The implementation ships as `experimental` in a minor
  `@ghostvue/vue` release with a Changeset.
- Focus movement, key handling, event timing (close-then-emit on `Enter`),
  `data-*` hooks, and the default editor label are public behavior from the
  first release; changing them later needs the same compatibility review as a
  prop rename.
- Later additions (custom editors, in-cell widgets, header controls, treegrid,
  virtualization, a `requestId`) are designed to be additive to this contract.

This specification is documentation only and needs no Changeset.

## Deferred: treegrid (hierarchy, expand and collapse) {#grid-keyboard-deferred-treegrid}

Not part of `0.3.0`. A separate design issue must answer at least:

1. Row focus versus cell focus: can a whole row hold focus (APG treegrid allows
   both), and how do `ArrowLeft` / `ArrowRight` choose between collapsing,
   expanding, moving to the parent row, and moving between cells?
2. Expand and collapse keys and their RTL mirroring, and whether `Enter` still
   means "edit" on an expandable row.
3. `aria-level`, `aria-setsize`, `aria-posinset`, and `aria-expanded`
   placement, and how `ArrowUp` / `ArrowDown`, `Page Up` / `Page Down`, and
   `Ctrl+Home` / `Ctrl+End` treat collapsed descendants.
4. Focus recovery when a collapse hides the active cell's row, and how that
   extends the removal rules above.
5. How a treegrid relates to DataTable's existing expansion detail rows, which
   are not tree children.
6. Lazily loaded children and their loading state.

## Deferred: virtualized rows {#grid-keyboard-deferred-virtualized-rows}

**Since built:** the [row window](#grid-row-window) answers the questions below.

It was not part of `0.3.0`; the flat grid above assumes every displayed row is
mounted. The
[DataTable virtualization specification](/specs/data-table-virtualization)
(#318) provides the hooks a later design should build on (see its
[Grid and treegrid navigation](/specs/data-table-virtualization#relationship-to-319-grid-and-treegrid-navigation)
and [Focus retention](/specs/data-table-virtualization#focus-retention-pinned-rows)).
That design must answer at least:

1. How `ArrowUp` / `ArrowDown`, `Page Up` / `Page Down`, and `Ctrl+Home` /
   `Ctrl+End` reach an unmounted row (for example through `scrollToRow(rowId)`
   before moving focus), and how the visible-page step is measured with
   variable row heights.
2. How the active cell's row stays mounted (focus pinning) while it is out of
   view, and how the remembered re-entry target survives being unmounted.
3. Whether recovery's "next surviving row" may be an unmounted row and must be
   mounted before focus moves.
4. `aria-rowcount` / `aria-rowindex` scope for the grid, aligned with the
   virtualization spec's V3 decision.
5. Confirmation that grid mode replaces the virtualization spec's `Tab`
   traversal and focus catcher, as that spec already anticipates.
6. How an open editor's row stays mounted, and whether draft invalidation
   treats unmounting as removal.

## Recorded keyboard decisions (`0.3.0`) {#grid-keyboard-decisions}

On 2026-11-30, zprue743 decided G1–G10 in review on
[PR #625](https://github.com/zprue743/ghostvue/pull/625) for the `0.3.0` flat,
fully mounted estimate editor. The sections above already state each decision;
this list records where.

1. **G1: Modifier on macOS.** `Ctrl+Home` / `Ctrl+End` on every platform;
   `Cmd` chords stay with macOS and the browser
   ([Navigation mode](#grid-keyboard-navigation-keys)).
2. **G2: Page size.** `max(1, count − 1)` fully visible data rows, measured at
   each keypress in the clipped visible area
   ([Page size](#grid-keyboard-page-size)).
3. **G3: Unlisted keys.** `Space`, printable characters, `Delete`,
   `Backspace`, and `Shift`+arrows stay unhandled in navigation mode; `Enter`
   and `F2` are the keyboard paths into editing
   ([Unhandled keys](#grid-keyboard-unhandled-keys)). An app can opt in to more
   with [`editOnType`](#grid-type-to-edit) and [`ranges`](#grid-ranges).
4. **G4: In-cell controls.** Display content and the single-line editor only;
   embedded widgets are deferred ([Non-goals](#non-goals)). A column can now opt
   in with [`controls`](#grid-cell-controls).
5. **G5: Header controls.** Plain column headers; any sorting control sits
   outside the grid in page `Tab` order ([Non-goals](#non-goals),
   [Semantics](#grid-keyboard-semantics)). A column can now opt in to controls in its
   header with [`headerCell`](#grid-header-controls).
6. **G6: Row headers.** A `rowheader` body cell takes part in roving focus
   ([Semantics](#grid-keyboard-semantics)).
7. **G7: Combined removal.** Row first, then column, against the pre-update
   orders, applied once
   ([Identity and recovery](#grid-keyboard-identity-and-recovery)).
8. **G8: Empty to populated.** Focus moves to the first body cell only when the
   empty grid still holds focus
   ([Identity and recovery](#grid-keyboard-identity-and-recovery)).
9. **G9: IME `Escape`.** A composing `Escape` belongs to the IME; a later
   ordinary `Escape` discards the draft ([Edit mode](#grid-keyboard-edit-mode)).
10. **G10: Pointer activation.** A completed primary click or tap activates and
    focuses a body cell; scrolls and canceled presses do not
    ([Pointer activation](#grid-keyboard-pointer-activation)).

**Resolved: spec placement (G11).** On
[PR #625](https://github.com/zprue743/ghostvue/pull/625), zprue743 chose to keep
this contract in this GhostDataGrid specification, separate from the
approved DataTable specification.

## Approved editing decisions (`0.3.0`) {#grid-editing-decisions}

zprue743 approved E1–E10 as written on 2026-11-30 (see [Approval](#approval)).
Each is stated in the sections above. They were reconciled with G1–G10: no
editing rule adds a navigation-mode key, changes the single `Tab` stop, or
changes pointer activation of an inactive cell.

1. **E1: Entry selection.** `Enter`, `F2`, and pointer entry open the editor
   with the whole draft selected, so typing replaces and arrows move the
   caret natively ([Edit mode](#grid-keyboard-edit-mode)).
2. **E2: Pointer and touch entry.** A completed press on the already active,
   focused editable cell opens the editor; the first press only activates it
   (consistent with G10)
   ([Pointer activation](#grid-keyboard-pointer-activation)).
3. **E3: Close, then emit, on `Enter`.** Focus returns to the cell before
   `editRequest`, so an accepted reorder in the handler moves an already
   focused cell ([Events](#events-callbacks-slots-and-exposed-methods)).
4. **E4: Changed means different text.** Exact string inequality against the
   opening text; no trimming or parsing by the grid
   ([Events](#events-callbacks-slots-and-exposed-methods)). The approved
   [Rejected draft text amendment](#grid-rejected-draft-amendment) keeps the
   stored value's text as this baseline when an editor opens from `draftText`,
   and in that session also counts a draft that differs from `draftText` as
   changed.
5. **E5: Focus loss discards.** Any focus move out of the editor other than
   `Enter`, `Escape`, or `Tab` / `Shift+Tab` (an outside press, including on
   another cell, `focusCell`, or app focus) discards without emitting and does
   not reclaim focus; window blur keeps the draft
   ([Edit mode](#grid-keyboard-edit-mode)).
6. **E6: Rejection is app-controlled.** `cellErrors` drives visible text,
   `aria-describedby`, `data-invalid`, and one polite announcement; reopening
   starts from the current value
   ([Acceptance and rejection](#grid-acceptance-and-rejection)). The approved
   [Rejected draft text amendment](#grid-rejected-draft-amendment) refines
   this for entries that carry `draftText`.
7. **E7: Draft invalidation.** Insert and reorder keep the draft; removal,
   external value change, and becoming read-only discard it without emitting
   ([Draft invalidation](#grid-draft-invalidation)).
8. **E8: Editor is the only `Tab` stop while editing.** The cell leaves the
   `Tab` order and `Tab` is not default-prevented
   ([Semantics](#grid-keyboard-semantics)).
9. **E9: No `requestId` in `editRequest`.** The payload is exactly
   `{ rowId, columnId, previousValue, draftText }`; ordering concurrent saves
   is the application's, with a documented per-cell save queue
   ([Async behavior](#async-behavior)). Since 2026-12-25 the documented example
   locks the saving cell instead of queueing; the decision is unchanged.
10. **E10: `Escape` scope.** Edit-mode `Escape` is default-prevented so an
    enclosing dialog stays open; navigation-mode `Escape` is left to the page
    ([Unhandled keys](#grid-keyboard-unhandled-keys)).

## Approval {#approval}

On 2026-11-30, zprue743 approved the whole specification, including E1–E10
and the proposed answers to the review questions that were open in the
frontmatter. The approval is recorded in [PR #649](https://github.com/zprue743/ghostvue/pull/649). It is a design approval
only; it is not merge approval of any implementation or a release inclusion
decision. Implementation may start against this contract.

Resolved review questions:

1. **`requestId` in `editRequest` (E9).** No. The payload stays
   `{ rowId, columnId, previousValue, draftText }`, and the application orders
   concurrent saves with the documented per-cell guard. A grid-minted
   `requestId` can be added later without breaking this payload.
2. **Reopening after a rejection (E6).** Reopening the editor on the same cell
   always starts from the current value; a rejected draft is not offered again.
3. **iOS keyboard dismissal.** Accepted for `0.3.0`: hiding the virtual
   keyboard from the accessory bar blurs the editor and discards the draft
   under E5, as described in [Mobile and touch](#mobile-and-touch).

## Themed recipe stylesheet amendment (approved) {#grid-themed-recipe-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-16.** The amendment text merged in
> [PR #878](https://github.com/zprue743/ghostvue/pull/878) is accepted as written. Approval
> narrowed the [non-goal](#non-goals) as stated below. This is design approval
> only: it assigns no implementation release and is not merge approval of any
> implementation.
>
> This amendment adds an opt-in recipe
> stylesheet in `@ghostvue/themes` for the headless grid, following the
> opt-in recipes approved for the other headless composites (see the
> [Gantt](/specs/gantt#gantt-themed-recipe-amendment),
> [board](/specs/board#board-themed-recipe-amendment) and
> [query builder](/specs/query-builder#query-builder-themed-recipe-amendment)
> amendments). The [non-goal](#non-goals) now reads: "A themed `GhostDataGrid` component in `@ghostvue/themes`.
> No themed wrapper is planned; an opt-in recipe stylesheet for the headless
> grid is approved separately." Nothing in the approved public API above
> changes, and `@ghostvue/vue` needs no change for the recipe.

On a page themed with `@ghostvue/themes`, the grid is already partly themed.
It renders the `GhostTable` class hooks ([Composition](#composition)), so the
always-loaded table recipe gives it muted header text over a bottom border,
row borders, cell padding that follows `data-ghost-density`, and
forced-colors borders. What no recipe styles is everything that belongs to
the grid itself:

- The focused cell falls back to the browser's default focus outline. Only
  the `data-grid/estimate-editor` example adds its own
  (`outline: 2px solid currentColor`); `basic`, `locked-rows`,
  `rejected-edit` and `rtl` carry no CSS at all.
- The editor is an unstyled native text input inside a themed cell, with the
  browser's border, background and height, so opening it on a single-line
  row can make the row taller.
- An invalid cell has no treatment beyond its error text, and that text runs
  inline after the value unless the app sets it on its own line.
- The empty state is an unstyled cell.

Each of these is short to style but easy to get wrong per palette, mode and
density: the focus ring needs 3:1 contrast against the cell in every palette, an
error must not rely on color alone, and the editor's own styling must not make a
single-line row taller at any density. That is the case for a small recipe
instead of another copied block. A docs-only styled example was considered and
rejected: it leaves every themed app to copy the same accessibility-relevant
rules, which is the copy-paste the other opt-in recipes removed. Folding the
rules into the always-loaded table recipe was also rejected: it would change
rendering for apps that already style grid focus inside a theme scope, for
example by adding an outline beside an app's own box-shadow ring.

### Contract {#grid-recipe-contract}

- **File.** Source `packages/themes/src/ghost-data-grid.css`, published as
  `@ghostvue/themes/recipes/data-grid.css`. It is opt-in: it is not
  concatenated into `default.css` and the all-in `@ghostvue/themes` import
  does not load it, so apps that already style the grid see no change until
  they import it. It needs a palette and `base.css`, as every recipe does,
  and builds on the table recipe (`recipes/table.css`, part of
  `default.css`); an app that imports recipes one by one imports both.
- **Opt-in build path.** The file is added to the existing opt-in list
  (`themesOptInCssRecipes` in `packages/vue/registry/primitives.registry.json`),
  which keeps it out of `default.css` and out of the every-recipe check in
  `themes-css-imports.test.ts`.
- **No new API.** No component, export, prop, slot, part, attribute or custom
  property is added. The recipe styles only the documented
  [styling hooks](#rendering-and-customization). This amendment documents
  the `GhostTable` classes the grid already renders (`ghost-table` on the
  grid, `ghost-table-head`, `ghost-table-body`, `ghost-table-row`,
  `ghost-table-header-cell` and `ghost-table-cell`) as stable hooks, because
  the grid's table styling depends on them. Markup an app builds with
  `useGhostDataGrid` gets no recipe styling unless it renders the same
  classes and hooks on its own elements.
- **Scope.** The grid has no wrapper root and no `data-ghost-*` marker of its
  own, so every selector starts at a theme scope (`.ghost-theme` or
  `.ghost-themed-scope`) followed by `.ghost-table[data-part='grid']`. The
  class keeps it apart from `GhostLineChart`, whose `grid` part is a `div`
  without it. Outside a theme scope the recipe does nothing. The status
  element is visually hidden and gets no rule.
- **Cascade.** Every rule sits in the `ghostvue-theme` layer and every
  complete selector is wrapped in `:where()`, as in the other recipes, so any
  consumer rule wins and an app's existing grid CSS keeps working when it
  adds the import.
- **Tokens.** Colors read semantic tokens only, so color modes and every
  `defineTheme` palette apply without mode branches. Sizes read `space.*`,
  `focus.ring.*` and `border.*`, so `data-ghost-density` keeps working
  through the table recipe's padding. Logical properties make `dir="rtl"`
  mirror.
- **Every state is visible.**
  - **Focus.** A focused cell (`[data-part='cell']:focus-visible`) gets the
    token focus ring, drawn inside the cell with a negative offset so a
    neighboring cell or an app's scroll region never clips it.
    An empty grid makes the `<table>` itself the `Tab` stop, so a focused
    empty grid (`[data-part='grid']:focus-visible`) gets the same ring.
    `data-active` without focus gets no treatment: it marks the remembered
    `Tab` stop, not focus.
  - **Editing.** The `data-editing` cell keeps the same ring through
    `:focus-within`, so focus never seems to vanish when the editor opens.
    The editor fills the cell's content box and inherits its font and line
    height, with no border, padding or background of its own, so the
    editor's styling does not make a single-line row taller at any density.
    The guarantee is limited to that: opening the editor replaces the
    cell's display content with a single-line input (the two are exclusive
    in the markup), so a row whose height comes from wrapping or multi-line
    display content can get shorter while editing. Keeping such a row's
    height would need a component change, which this amendment does not
    propose. The editor deliberately does not carry the `ghost-input` class:
    the input recipe's control height and border would grow the row. Known
    tradeoff: the inherited small type size is under 16 CSS pixels, so iOS
    Safari zooms the page when the editor takes focus; the guide notes it,
    and an app that wants to avoid the zoom raises the grid's font size.
  - **Invalid.** A `data-invalid` cell gets an inline-start border of at least 2
    CSS pixels in `--ghost-border-danger`, which is meant for non-text
    indicators (the `status.danger.border` token is a soft tint, about 1.3:1 on
    a light surface). The cell's inline-start padding shrinks by the same width,
    so the cell's content does not shift. The `cell-error` text sits on its own
    line in the danger text color at the extra-small type size. The visible
    sentence is the primary cue, so the state never relies on color alone.
  - **Read-only.** Read-only cells keep the same text color and surface as
    editable cells, because their values must stay as legible. Editable
    cells (`[data-part='cell']:not([data-readonly])`) show a text cursor on
    hover. `aria-readonly` conveys the state to assistive technology.
  - **Empty.** The `empty` cell gets muted text, padding and centered
    content.
- **Narrow layouts.** The grid creates no scroll container. Apps keep
  wrapping it in a named, focusable region, as the guide shows; the table
  recipe's `ghost-table-scroll-container` class already styles such a
  wrapper. Cells set `block-size: 24px` as a minimum (in a table, a cell's
  block size acts as its minimum height) at every density, so the second
  tap that opens the editor has a 24×24 target.
- **Forced colors.** Under `forced-colors: active` the focus ring on a cell
  and on a focused empty grid uses `Highlight`, and the invalid border uses
  `CanvasText` at the same width, so focus and errors stay visible after
  fills are dropped.
- **Print.** No print block beyond hiding the focus ring. The grid has no
  scroll container and no fills, so the
  [theme print defaults](../themes/default.md#print) are enough; the invalid
  border and error text print as foreground.
- **Motion.** The recipe does not animate.

### Evidence {#grid-recipe-evidence}

- Visual reference tests of the `data-grid/estimate-editor` fixture with the
  recipe at each density, in light and dark, at 1280 and 390 CSS pixels, in
  `dir="rtl"` and under forced colors, with a focused cell, an open editor,
  an invalid cell with its error, read-only rows and a focused empty grid.
- A browser test that opening the editor does not make a single-line row
  taller at any density, and that the focus ring on a cell and on a focused
  empty grid is not clipped by a neighboring cell or the app's scroll
  region.
- An axe scan of the themed grid with the editor closed and open, and a
  check in every flagship palette and mode that the focus ring and the
  invalid border each have at least 3:1 contrast against the cell.
- A static test that every rule is in the `ghostvue-theme` layer with zero
  specificity, and a test that a consumer rule with a single class selector
  overrides a recipe declaration.
- A bundle budget entry for `recipes/data-grid.css`, set by the
  `pnpm size:write` rule (measured gzip plus 10%, rounded up to the next 100
  bytes). The recipe is expected to stay under 800 bytes of minified gzip; a
  larger
  measurement needs review against this amendment. A minor Changeset for
  `@ghostvue/themes`.
- Docs: the guide leads its [styling section](/components/data-grid#styling)
  with the import, the estimate example uses the recipe instead of its own
  CSS, and the consumer CSS stays documented as the path for apps that do not
  use `@ghostvue/themes`.

## Rejected draft text amendment (approved) {#grid-rejected-draft-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-23.** The amendment text merged in
> [PR #951](https://github.com/zprue743/ghostvue/pull/951), after an independent
> review, is accepted as written, including the proposed answers to the review
> questions. **Implemented**: `DataGridCellError.draftText` ships in
> `@ghostvue/vue` with a minor Changeset. This is design approval only: it
> assigns no implementation release and is not merge approval of any
> implementation.
>
> The application may hand a rejected draft back through its own `cellErrors`
> entry, and the grid does not remember drafts itself. The amendment adds one
> optional field to an exported type, so the implementation carries a minor
> Changeset for `@ghostvue/vue`.

### Problem {#grid-rejected-draft-problem}

[E6](#grid-editing-decisions) and the second
[resolved review question](#approval) say that reopening the editor after a
rejection starts from the current value. Feedback from an app built on
`0.7.0` shows what that costs when the rejected text was almost right. In a
budget grid, a user types `6*3000` as a price; the application cannot parse a
formula and rejects it with a `cellErrors` entry. `Enter` reopens the editor
at the stored `1980.00`, so the user has to recall and retype what they
entered. In a long free-text note, one invalid character means retyping the
whole note.

The application already has the rejected text: it is the `draftText` of the
`editRequest` it rejected. What it lacks is a way to tell the grid to reopen
from it.

### Public API {#grid-rejected-draft-api}

One optional field on `DataGridCellError`. The `cellErrors` prop of
`GhostDataGrid` and the `cellErrors` option of `useGhostDataGrid` keep their
type, so both entry points get it. No prop, event, slot, exposed member,
attribute or `data-*` hook is added, and `DataGridCellContext.error` stays the
message only.

```ts
/** App-controlled rejection or validation message shown on one cell. */
export interface DataGridCellError extends DataGridCellKey {
  /** Complete, localized sentence. Shown visibly and announced once. */
  message: string
  /**
   * Text the editor opens with while this entry is present, usually the
   * rejected `DataGridEditRequest.draftText`. Read only when the editor opens,
   * used exactly as given (not trimmed, not passed through `toDraftText`), and
   * never announced. When absent, the editor opens from the current value.
   * @default undefined
   */
  draftText?: string | undefined
}
```

The grid stores nothing new. The text lives in the application's entry, and
the rule that the grid never owns data still holds: the grid never adds,
changes or clears a `cellErrors` entry, and never writes `data`.

### Reopen rule {#grid-rejected-draft-reopen}

- **Opening.** Every way of opening the editor (`Enter`, `F2`, a completed
  press on the active cell, a double-click) looks up the cell's `cellErrors`
  entry when the editor opens. It uses the same entry whose message the cell
  shows: the first entry with the cell's row ID and column ID. If that entry
  has a string `draftText`, the editor's text starts as that string. The
  empty string counts as present and opens an empty editor. Otherwise the
  editor starts from `toDraftText(value, row)`, exactly as today.
- **Selection.** The whole draft is selected, as for every opening
  ([E1](#grid-editing-decisions)). `ArrowLeft`, `ArrowRight`, `Home` and `End`
  collapse the selection natively, so the user can move to the typo without
  replacing the text.
- **Read once.** The entry is read only at opening. Adding, changing or
  removing the entry or its `draftText` while the editor is open does not
  change the draft or the caret; `aria-invalid` and the description still
  follow the entry as today. Reopening the cell that is already being edited
  keeps its draft, as today.
- **Baselines do not move.** `previousValue` and the baseline text are still
  captured from the current value (`toDraftText(previousValue, row)`), not from
  `draftText`. So:
  - "Changed" ([E4](#grid-editing-decisions)) is still measured against the
    stored value. `Enter` or `Tab` on the reopened draft without typing
    proposes the rejected text again (a retry), with `previousValue` set to
    the stored value.
  - In a session that opened from `draftText`, a draft that differs from that
    opening text also counts as changed. Replacing the rejected text with the
    stored value's text therefore proposes once, with `draftText` equal to the
    stored value's text, so the application can accept it and remove the
    entry. This is how a user gives up on a rejected draft. A session that did
    not open from `draftText` compares against the stored value only, as
    today.
  - [Draft invalidation](#grid-draft-invalidation) still compares against the
    stored value's text. An external change to the stored value discards the
    open draft even when it came from `draftText`.
- **No entry, no memory.** Once the application removes the entry, or
  replaces it with one without `draftText`, the next opening starts from the
  current value. The grid has no other record of the rejected text.
- **Ignored entries.** An entry for a missing cell is ignored, as today. An
  entry with `draftText` on a read-only cell shows its message, but the editor
  never opens, so `draftText` has no effect.
- **Custom markup.** The rule is part of `useGhostDataGrid`: the editor input
  that receives `getEditorProps()` starts with `draftText` under the same
  conditions, so custom markup that follows the
  [composable contract](#useghostdatagrid) behaves the same. The bag still
  carries no `value` for the application to bind.

### `Escape` and other discards {#grid-rejected-draft-escape}

`Escape` (not composing) discards the session's draft, whether it is the
reopened `draftText` or text typed over it, and returns focus to the cell. It
restores the cell's display of the stored value from `data`, which the editor
replaced while it was open, and nothing else: it never emits, never changes
`data`, and does not clear or edit the `cellErrors` entry. While the entry
still carries `draftText`, the next opening starts from that `draftText`
again, not from the text typed before `Escape`. Focus loss
([E5](#grid-editing-decisions)) and invalidation discard the same way. An
`Escape` that belongs to an IME composition is unchanged.

### Announcement {#grid-rejected-draft-announcement}

- **Status element.** A new entry is still identified by row ID, column ID
  and message, and is announced once through the polite status element.
  `draftText` is not part of that identity and is never sent to the status
  element: adding, changing or removing only `draftText` announces nothing.
- **Opening the editor.** As today, focus moves into the labeled editor, so
  its name ("Estimate, Build") and value are announced, with
  `aria-invalid="true"` and the entry's message as its description. The value
  is now the rejected text rather than the stored value, and the message is
  what tells the user it was not saved. Guidance for applications: write the
  message so it says the text was not saved and why, for example "Price not
  saved: enter a number, not a formula." The grid adds no announcement of its
  own on opening.
- **Navigation mode.** The cell still shows and announces the stored value
  with the message as its description, so the user can hear the stored value
  before reopening.
- **Retry.** When a retry is rejected again with the same message and the
  application replaces the entry in the same tick, the entry is not new and
  the status element announces nothing, as today when the same invalid text
  is typed twice. Focus has returned to the cell, whose description still
  carries the message. An application that removes the entry, waits for a
  save, and adds it back is announced again.

### Relation to the approved answer {#grid-rejected-draft-relation}

This refines E6 and the second resolved review question ("Reopening the editor
on the same cell always starts from the current value; a rejected draft is not
offered again") without changing the default. It also refines
[E4](#grid-editing-decisions), only for a session that opened from
`draftText`: there, a draft that differs from the opening text counts as
changed as well ([Reopen rule](#grid-rejected-draft-reopen)). The grid still
never offers a rejected draft on its own. Only an application that sets
`draftText` changes where its editor reopens, and every entry without it
behaves exactly as approved. E6, the
[Rejection](#grid-acceptance-and-rejection) bullet and the [Editor
semantics](#grid-editor-semantics) point here. So does E4: its "opening text"
is the stored value's text, so an untouched reopened draft is a changed draft,
and in such a session a draft that differs from `draftText` is one too. The
recorded approval text is left as it was.

Alternative rejected by the maintainer: the grid remembers the last rejected
draft per cell itself. That makes the grid own cross-session state, needs grid
rules for when to forget it (acceptance, external change, removal, remount),
and gives the application no way to inspect or clear it, which conflicts with
the rule that the application owns rejection.

### Application responsibilities {#grid-rejected-draft-app}

- **Set it with the rejection.** Copy the rejected request's `draftText` into
  the entry. Leave it out for rejections where the typed text is not worth
  keeping, for example a conflict where the user should start from the new
  stored value.
- **Clear it with the entry.** Remove the entry (or its `draftText`) when the
  application accepts a value for that cell or applies an external change to
  it. Otherwise the editor reopens from text that no longer matches the
  stored value; because the baseline is the new stored value, `Enter` would
  then propose that stale text.
- **Accept the stored value back.** After a rejection that carried
  `draftText`, a request whose text parses to the stored value means the user
  gave up on the rejected text. Remove the entry; the save can be skipped.
- **Concurrent saves.** The grid uses whatever entry is present when the
  editor opens. Ordering rejections and acceptances for one cell stays the
  application's, as in the documented per-cell lock.

### Compatibility {#grid-rejected-draft-compatibility}

- The field is optional and additive. Entries without `draftText` behave
  exactly as today, and no existing type, prop or event changes. The
  implementation needs a minor Changeset for `@ghostvue/vue`; the component is
  `beta`.
- **Upgrade hazard.** `DataGridEditRequest` also has a `draftText` field. An
  application that builds entries by spreading the request, such as
  `{ ...request, message }`, already carries `draftText` in its entries; the
  type check does not flag the spread. After upgrading, that application's
  editors reopen from the rejected text. The Changeset and the guide must say
  so, and show building entries from `rowId`, `columnId` and `message` to keep
  the old behavior.
- SSR, hydration, RTL, touch and performance are unaffected: the editor is
  never server-rendered, and the entry is read once per opening.
- This amendment is documentation only and needs no Changeset.

### Review questions {#grid-rejected-draft-question}

Resolved 2026-12-23: both proposed answers are accepted as written.

#### Abandoning a rejected draft {#grid-rejected-draft-abandon}

`Escape` emits nothing, and `GhostDataGrid` exposes no editing state, so the
application gets no signal that the user gave up on the rejected text. While
the entry carries `draftText`, each opening offers it again, and only a
proposal the application accepts ends that. A user who decides the stored
value was right replaces the rejected text with the stored value and presses
`Enter`.

- **Proposed answer: emit that proposal.** In a session opened from
  `draftText`, a draft that differs from the opening text counts as changed
  ([Reopen rule](#grid-rejected-draft-reopen)), so retyping the stored value
  emits one `editRequest` whose `draftText` is the stored value's text, and
  the application accepts it and removes the entry. This refines
  [E4](#grid-editing-decisions) for these sessions only. Handlers already
  receive proposals that parse to the stored value, because E4 compares text
  (`3 ` against `3`), so the cost is a save the application may skip.
- **Alternative: keep E4 as it is.** Retyping the stored value proposes
  nothing. Observable consequence: the message stays and every opening offers
  the rejected text again until the user saves a different value and then
  changes it back, or the application removes the entry from a control of its
  own outside the grid. The message can already stay this way today, but
  today the editor reopens from the stored value.

#### Selection when reopening {#grid-rejected-draft-selection}

The draft opens wholly selected, as every opening does under E1, so a user who
reopens a long rejected note and starts typing replaces all of it.

- **Proposed answer: keep E1.** Every opening behaves the same, and the
  selected text is announced with the editor's value. `ArrowRight` or `End`
  puts the caret at the end without changing the text.
- **Alternative:** open with the caret at the end when the text comes from
  `draftText`. Observable consequence: typing right after reopening appends
  instead of replacing, but the same keys behave differently depending on
  whether the cell has a rejected draft, unlike every other opening under E1.

### Evidence {#grid-rejected-draft-evidence}

The implementation PR adds:

- **Unit tests (edit model):** opening with an entry's `draftText` starts the
  draft at exactly that string, including `''` and surrounding spaces;
  without it, from `toDraftText`; the first matching entry wins; an unchanged
  reopened draft proposes once with the rejected text and the stored
  `previousValue`; a draft edited back to the stored text proposes once with
  that text, and proposes nothing in a session without `draftText`; an
  external value change discards a draft opened from `draftText`; changing or
  removing the entry while editing leaves the draft unchanged; after removal,
  reopening starts from the current value; read-only and missing cells ignore
  `draftText`.
- **Vue component tests:** the same opening rule through `GhostDataGrid` and
  through `useGhostDataGrid`'s `getEditorProps()`; the reopened editor has
  `aria-invalid="true"` and the message as its description; `Enter` and `Tab`
  on the reopened editor without typing each emit one `editRequest` with the
  rejected text and the stored `previousValue`; adding, changing and removing
  the entry while its editor is open leave the input's value and selection
  range unchanged while `aria-invalid` and the description follow the entry;
  after `focusCell` or an outside press discards the session, the next
  opening starts from `draftText` again; adding an entry with `draftText`
  announces its message once; changing only `draftText` announces nothing;
  `Escape` emits nothing and leaves `cellErrors` and `data` unchanged (frozen
  fixtures).
- **Type test:** `draftText` is an optional `string | undefined` on
  `DataGridCellError`, an entry with `draftText: undefined` type-checks under
  `exactOptionalPropertyTypes`, and entries without it still type-check.
- **Keyboard walkthrough (Playwright, `chromium-e2e`)** on the updated
  `data-grid/rejected-edit` fixture (Design 2, Build 3; estimates of 1 to 10
  days), asserting real focus with `toBeFocused()`, the editor value and ARIA
  state at each step:
  1. `Tab` enters on Task, Design; `ArrowDown` and `End` reach Build's
     Estimate (3). `Enter`, type `12`, `Enter`: focus returns to the cell,
     one `editRequest` with `draftText: '12'`; the application rejects with
     "Build estimate not saved: enter 1 to 10 days." and `draftText: '12'`.
     The cell shows 3 with the message, one polite announcement.
  2. `Enter` opens "Estimate, Build" with `12` wholly selected and
     `aria-invalid="true"`. `Escape` returns focus to the cell, which shows
     3; no `editRequest`.
  3. `F2` opens with `12` again. `End`, `Backspace` leaves `1`; `Enter`
     proposes `draftText: '1'` with `previousValue: 3`; the application
     accepts and removes the entry. The cell shows 1 with no message.
  4. `Enter` opens with `1`, the current value. `Escape` closes.
  5. `Enter`, type `12`, `Enter` again, so the application rejects it with
     `draftText: '12'`. A completed press on the focused Build's Estimate
     opens the editor with `12` wholly selected, as `Enter` does.
  6. Give up: type `1`, the stored value, over the selection; `Enter` emits
     one `editRequest` with `draftText: '1'` and `previousValue: 1`; the
     application removes the entry. Focus is on the cell, which shows 1 with
     no message. `Enter` opens with `1`; `Enter` again emits nothing.

  The new test is added to the manifest's automated keyboard evidence for
  `Enter`, `F2` and `Escape`, so `pnpm keyboard-evidence` covers it. The axe
  scan gains the reopened, invalid editor.

- **SSR:** an entry with `draftText` server-renders the same markup as one
  without, with no editor and no hydration warning.
- **Docs:** the `data-grid/rejected-edit` example sets `draftText` from the
  rejected request; the guide's [Accept or reject an
  edit](/components/data-grid#accept-reject) section explains reopening from
  `draftText`, clearing it on acceptance, and the spread hazard above, and
  says that `Enter` or `Tab` on the reopened text without typing proposes it
  again; the guide's [Edit a cell](/components/data-grid#editing) section
  defines "changed" against the stored value's text instead of "that starting
  text", and adds that after reopening from `draftText` a draft that differs
  from it counts as changed too; the spec's acceptance-and-rejection example
  keeps the default, so both paths stay documented. The manifest and generated
  API tables are regenerated, and the Changeset is minor for `@ghostvue/vue`.
- **Manual:** no new manual check before `stable`; the existing NVDA + Firefox
  and VoiceOver + Safari review includes reopening a rejected edit.

## Column hooks amendment (approved) {#grid-column-hooks-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-24.** The amendment text merged in
> [PR #990](https://github.com/zprue743/ghostvue/pull/990), after an independent
> review, is accepted as written, including the proposed answers to the review
> questions. **Implemented**: the column hooks and `align` ship in
> `@ghostvue/vue`, and the alignment and error rules in `@ghostvue/themes`,
> each with a minor Changeset. This is design approval only: it assigns no
> implementation release and is not merge approval of any implementation.
>
> The amendment adds one styling hook, one optional column field with its
> reflected hook, a documented way to size columns, and a recipe rule that
> keeps a long cell error from widening its column. The implementation carries
> minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`.

### Problem {#grid-column-hooks-problem}

Feedback from an app built on `0.7.0` shows that the grid gives column
styling nothing to hold on to:

- `DataGridColumnDef` has no alignment or width field. Header cells carry
  only `data-part` and a `ghost-table-*` class, and body cells add the state
  hooks; neither carries a column identifier. To right-align a numeric column the app
  wraps every value in a `<span>` through `cell` and aligns the header with an
  `:nth-child()` rule, which styles the wrong column as soon as the column
  order changes.
- The grid has no width input. With the table recipe the grid fills its
  container (`inline-size: 100%`), and automatic table layout gives spare width
  to columns in proportion to their widest content. A `cellErrors` sentence is
  usually the widest content in its column, so adding an error widens that
  column and shifts every other column; removing it shifts them back.

This amendment fixes both with hooks on the existing cells. It changes no
role, name, state, key, focus rule or event.

### Public API {#grid-column-hooks-api}

One optional field on `DataGridColumnDef` and one exported type alias, both
from `@ghostvue/vue`. The `columns` prop of `GhostDataGrid` and the `columns`
option of `useGhostDataGrid` keep their type, so both entry points get the
field. No prop, event, slot, exposed member, part or custom property is added.

```ts
/** Inline alignment of a column's header and body cells, in logical terms. */
export type DataGridColumnAlign = 'start' | 'end'

export interface DataGridColumnDef<TData> {
  // …existing fields unchanged…
  /**
   * Inline alignment of this column's header and body cells. Reflected as
   * `data-align` on those cells; the grid itself applies no style, and the
   * data grid recipe turns it into `text-align`. `start` and `end` follow the
   * grid's direction, so `end` is the right edge in LTR and the left edge in
   * RTL. Changes appearance only, never reading order or semantics.
   * @default undefined (no `data-align`; cells keep the inherited alignment)
   */
  align?: DataGridColumnAlign | undefined
}
```

`DataGridColumnAlign` follows the `DataGridEditorInputMode` precedent of a
named alias for a column field's union. `| undefined` lets an application pass
a computed value under `exactOptionalPropertyTypes`, as the
[rejected draft text](#grid-rejected-draft-api) field does.

### Styling hooks {#grid-column-hooks-hooks}

Both hooks go on every `columnheader` cell and every body cell (`gridcell`
and `rowheader`), and nowhere else: not on the `empty` cell (it spans every
column), the rows, the editor, the `cell-error` text or the status element.

| Hook             | Value                                                         | Present when                                     |
| ---------------- | ------------------------------------------------------------- | ------------------------------------------------ |
| `data-column-id` | The column's `id`, exactly as given: not trimmed or prefixed. | Always, on header and body cells.                |
| `data-align`     | `start` or `end`, copied from `column.align`.                 | Only when `column.align` is `'start'` or `'end'` |

- **Pure hooks.** Neither hook changes behavior. Navigation, editing, focus
  recovery and announcements still use the grid's internal cell keys, never
  these attributes, and the grid adds no inline style for them.
- **Follows the column.** Both are derived from the column definition at
  render time, so they move with a column when `columns` is reordered,
  appear when a column is inserted and update when `align` changes on a
  replaced column definition. The grid reads `columns` by reference and
  never mutates it, as [Consumer data](#consumer-data) already says.
- **Unknown values.** A JavaScript caller that passes any other `align`
  value, such as `'right'` or `'center'`, gets no `data-align` attribute and
  no warning; the type is the guard. `center` is left out on purpose: it is
  rarely right for data, and adding it later is additive.
- **Same name as the board.** `GhostBoard` already renders `data-column-id`
  on its columns with the raw column ID. The grid uses the same name and
  encoding, so one convention covers both.
- **Custom markup.** `useGhostDataGrid`'s `getCellProps(cell)` includes both
  hooks, so custom markup that spreads the cell bag gets them. The composable
  has no header bag, and this amendment adds none: custom markup already
  renders its own header cells from `columns`, so it adds
  `:data-column-id="column.id"` and, when set, `:data-align="column.align"`
  itself. The guide's custom markup section shows that, and says the recipe
  styles header alignment only when the header carries the hook.
- **Manifest.** `styling.attributes` in the `GhostDataGrid` manifest gains
  `data-column-id` (free value: the column ID) and `data-align` (`start`,
  `end`). Both are public and compatibility-reviewed like props.

### Column IDs in attribute values {#grid-column-hooks-escaping}

- **Markup.** The ID is bound as an ordinary Vue attribute. Server rendering
  escapes it as an attribute value, and the browser sets it with
  `setAttribute`, so an ID containing quotes, `<`, `&` or spaces cannot break
  the markup or inject content. The grid does not slugify or encode it, so a
  selector written against the column's `id` matches.
- **Selectors.** The grid never builds a CSS selector or a `querySelector`
  call from a column ID, and the implementation must keep it that way; if it
  ever needs one, it uses `CSS.escape`. Application CSS quotes the value
  (`[data-column-id='unit-price']`); an ID with a quote, a backslash or a
  newline needs CSS escaping, and selectors built in script from IDs that come
  from user data must use `CSS.escape`. The guide recommends simple,
  developer-chosen IDs for columns that CSS targets.
- **Not an ID reference.** `data-column-id` is not an `id`, is not used in any
  `aria-*` reference and need not be unique on the page. Two grids with the
  same column IDs are valid; the application scopes its selectors with a
  class on each grid (consumer `class` lands on the `<table>`).

### Alignment in the recipe {#grid-column-hooks-alignment}

The [data grid recipe](#grid-recipe-contract) adds rules for the hook. Its
scope, layer, zero specificity and load order are unchanged, so any consumer
rule still wins.

- `[data-part='columnheader'][data-align='end']` and
  `[data-part='cell'][data-align='end']` get `text-align: end`;
  `[data-align='start']` gets `text-align: start`, which is what the table
  recipe already sets, so with both recipes it changes nothing. It matters
  without the table recipe, where browsers center header cells, including the
  row header column. An application rule that sets `text-align` on the cells
  beats both values, like any consumer rule. Header rules follow the recipe's
  child-combinator shape through `.ghost-table-head > .ghost-table-row`, as
  the body rules do through `.ghost-table-body`.
- **Editor.** The editor takes `text-align: inherit`, so its text opens on
  the same edge as the value it replaces and does not jump. The browser
  places the caret; the grid handles no arrow keys in the editor.
- **Error text.** The `cell-error` sentence keeps `text-align: start` in an
  end-aligned cell. A wrapped sentence aligned to the end edge is harder to
  read, and the sentence is prose, not a number to compare down the column.
  See the [review question](#grid-column-hooks-error-alignment).
- **Block content.** `text-align` moves inline content and is inherited, so
  text inside a plain block from a `cell` render hook follows it. The items
  of a flex or grid container, and a box with its own width, are not moved by
  it; such content aligns itself (for example `justify-content: flex-end` on
  a flex container), and the guide says so next to the `cell` option.
- **Invalid border.** The danger border stays on the inline-start edge in
  every alignment; nothing else about the invalid treatment changes.
- **No numeric styling.** `align` means alignment only. The recipe does not
  add `font-variant-numeric: tabular-nums` or any other number styling; an
  app that wants it targets `[data-column-id]` (the guide shows it).
- **Without the recipe.** The headless grid ships no styles, so `data-align`
  alone changes nothing. The guide's [consumer CSS](/components/data-grid#consumer-css)
  example gains the same three declarations (`text-align` on the cell and
  header, `inherit` on the editor, `start` on the error text).
- **Direction, forced colors, print.** Logical values mirror under
  `dir="rtl"` with no extra rule. `text-align` survives forced colors and
  print, so neither block changes.

Why a field and not only CSS on `data-column-id`: alignment has to be
coordinated across four elements (header, value, editor and error text) and
is direction-sensitive, which is exactly the kind of rule the recipe exists to
get right once. Column definitions are often generated from a schema that
knows a column is numeric but not the app's CSS, and a field gives
`GhostDataTable` a name to share later (see
[Relation to GhostDataTable](#grid-column-hooks-data-table)). An app can still
align with CSS on `data-column-id` alone.

### Column width {#grid-column-hooks-width}

**Documented CSS on `[data-column-id]`, no `width` field.** The
application sets the width on the column's header cell, which is in the
grid's first row:

```css
.budget-grid [data-part='columnheader'][data-column-id='amount'] {
  inline-size: 8rem;
}
```

- **Automatic layout (default).** A header cell's `inline-size` is that
  column's preferred content width; the cell's padding is added to it. The
  browser can still widen the column to fit content that cannot wrap, narrow
  it when the grid is narrower than the widths ask for, or give it spare
  width when every column has a width and the table is wider than their sum.
  Leaving at least one column without a width gives it the spare space.
- **Exact widths.** For widths that content never changes, the application
  sets `table-layout: fixed` on the grid through its own class. Browsers
  apply fixed layout only to a table that has an inline size. The table
  recipe gives the grid `inline-size: 100%`; an application without the
  recipe sets an inline size in the same rule. Fixed layout takes column
  widths from the first row, which is why the hook is on the header cells.
  Content wider than a fixed column wraps or overflows within the cell, as
  the application's cell CSS decides.
- **Scoped styles.** In `<style scoped>`, the application reaches the header
  cells through a wrapper with `:deep()`, as the guide's consumer CSS already
  does.
- **Units.** The guide uses `rem` or `ch`, so widths grow with text size and
  200% text zoom does not clip values in a fixed layout.
- **Recipe.** The recipe sets no width. The grid still adds no scroll
  container; a grid wider than its container scrolls in the application's
  named region, as today.

Reasons for CSS over a field:

- It needs no new API: `data-column-id` is needed for alignment and for
  column-specific styling anyway, and width is a layout decision that belongs
  in CSS.
- Media and container queries, `min()` and `clamp()` work, so widths can
  change at narrow sizes without script.
- No inline `style` attribute. A field would have to reach CSS through an
  inline custom property in server markup, which a strict Content Security
  Policy without `'unsafe-inline'` for style attributes blocks. Other
  components already render inline custom properties, so this cost is not
  new, but the grid has none today. The [slider spec](/specs/slider) removed
  inline sizing so that author classes and media queries win; a custom
  property read by a zero-specificity recipe rule keeps that, so this is a
  reason about markup, not about the cascade.
- A headless app would still need CSS to read the value, so a field saves
  nothing outside the recipe.
- The [styling architecture](../architecture/styling.md#styling-hooks) asks
  for styling through hooks and CSS, not per-part style props.

**Alternative recorded: `width?: string` on the column,** rendered as
`style="--ghost-data-grid-column-width: 8rem"` on the header cell and read by
the recipe (`inline-size: var(--ghost-data-grid-column-width, auto)`).
Observable gains: the width is typed and travels with generated column
definitions, needs no selector escaping and works from scoped styles without
`:deep()`. Costs: the inline style and CSP issue above, one value per column
(responsive widths still need CSS on the header cell, which keeps winning), a
new public custom property, and no effect without the recipe. It can be added
later on top of `data-column-id` without breaking anything if the CSS route
proves too awkward.

**Alternative rejected: a `<colgroup>` with one `<col>` per column.** It adds
markup and still needs cell hooks for alignment, because `<col>` takes only
width, background, border and visibility.

### A long cell error stays inside its column {#grid-column-hooks-error-wrap}

No API change. The recipe's `cell-error` rule (already a block on its own
line) stops the sentence from contributing to its column's width and lets it
wrap at any point if it must:

- The sentence takes the cell's width instead of adding its own, for example
  with the technique the recipe already uses for the editor (`inline-size: 0`
  with `min-inline-size: 100%`). The observable result below is the contract;
  the declarations are the build's choice.
- `overflow-wrap: anywhere`, so a long unbroken token, such as a URL or an
  ID, breaks inside the cell instead of overflowing it.

Observable result: the sentence adds nothing to any column's width in
automatic or fixed layout, so adding, changing or removing a `cellErrors`
entry does not move the columns. One exception is not caused by the sentence:
the invalid border of a cell in the first column lies half on the table's
edge, so an error there narrows the columns by half that border's width in
total, 1 CSS pixel with the default tokens. The sentence wraps within the
width the header and values give the column, and
the row grows taller instead. In a narrow column the sentence can wrap to
several lines; an application that wants more room sets a width. The guide's
consumer CSS example gains the same two declarations. This part needs none of
the API above and can ship in its own recipe change.

### Accessibility {#grid-column-hooks-a11y}

- **Semantics unchanged.** No role, accessible name, description, state or
  `aria-*` attribute is added or changed. `text-align` and widths change
  only where text is drawn, not the DOM order, so reading order, the
  browse-mode table reading, column header association and the editor's
  name ("Estimate, Build") stay the same.
- **Keyboard unchanged.** No element becomes focusable, and arrow keys still
  follow the physical neighbor using the computed `direction`
  ([Right-to-left](#right-to-left)). Alignment never moves a cell.
- **Alignment carries no meaning.** It is presentation only, so nothing
  relies on it as a cue.
- **Error text.** The sentence stays visible and wraps rather than being
  clipped, so it remains readable at 400% zoom and with increased text
  spacing; `aria-describedby` is unchanged.
- **Magnification.** In a wide grid, an end-aligned value can sit far from
  its row header. The guide suggests giving numeric columns a width instead
  of letting them stretch, which keeps values near their labels.

### Environment {#grid-column-hooks-environment}

- **SSR and hydration.** Both hooks are pure functions of `columns`, so the
  server renders the same attributes the client hydrates, with no
  measurement and no mismatch. Recipe and consumer CSS keyed on them apply
  before hydration, so there is no flash.
- **RTL.** Logical `start` and `end` resolve against the grid's direction,
  including an inherited `dir`.
- **Touch and performance.** Unaffected: two static attributes per cell,
  computed with the existing cell bag, no observers or measurement.

### Relation to GhostDataTable {#grid-column-hooks-data-table}

`GhostDataTable` currently renders no column identifier and no alignment hook
on its cells, and its guide tells apps to end-align a numeric column with
`text-align: end` on the header cell and its values, plus
`justify-content: flex-end` on that header's sort button. This amendment does
not change `GhostDataTable`; the [non-goal](#non-goals) that excludes any
change to it stands.

The names are intended to be shared so the two do not drift: if
`GhostDataTable` gains column hooks, it should use `data-column-id` with the
raw column ID, `data-align` with `start` and `end`, and an `align` field of
the same union on `DataTableColumnDef`, with the same logical meaning. That
needs its own amendment to the [data table specification](/specs/data-table),
which would also decide how `data-align='end'` moves the sort button. Moving
the union to a shared type, if the table adopts it, is a type-only change.

### Out of scope {#grid-column-hooks-out-of-scope}

- **Footer or totals row.** The grid has no footer, so applications show
  totals outside it. A totals row raises its own questions (`tfoot` or
  another row, navigation and `Tab` order, editing, announcements) and is a
  separate decision for the maintainer; this amendment does not propose one.
  The [total row amendment](#grid-total-row-amendment) answers it.
- Custom editors, in-cell buttons and header controls stay
  [non-goals](#non-goals).
- Column resizing by the user came later, with [column widths and pins](#grid-widths-and-pins). A
  `className` column field and `center` alignment are not proposed.

### Compatibility {#grid-column-hooks-compatibility}

- Additive. Existing column definitions render the same markup plus
  `data-column-id`; no existing hook, type, prop or event changes.
- **Visible change for existing apps.** With the recipe imported, a cell error
  stops widening its column and wraps instead, so rows with errors can get
  taller. The editor now takes its cell's alignment, so in a column the app
  already end-aligns with its own CSS, the editor text moves to the end edge.
  An app with CSS that selects on `[data-column-id]` for its own purposes
  inside the grid would start matching; this is unlikely, and the Changeset
  names the new attribute.
- **Changesets for the build.** Minor for `@ghostvue/vue` (the `align` field,
  `DataGridColumnAlign`, and the `data-column-id` and `data-align` hooks) and
  minor for `@ghostvue/themes` (alignment rules and the error wrap in
  `recipes/data-grid.css`). The `@ghostvue/vue` entry tells apps to replace
  wrapper spans and `:nth-child()` rules with `align` and `[data-column-id]`.
  The component stays `beta`.
- This amendment is documentation only and needs no Changeset.

### Review questions {#grid-column-hooks-questions}

Resolved 2026-12-24: both proposed answers are accepted as written.

#### Width input {#grid-column-hooks-width-question}

- **Proposed answer:** documented CSS on `[data-column-id]`, no field
  ([Column width](#grid-column-hooks-width)).
- **Alternative:** a `width` field reflected as a custom property.
  Observable consequence: widths live in column definitions and need no
  selector, but SSR markup carries inline styles, a strict CSP blocks them,
  and responsive widths still need CSS.

#### Error text alignment in an end-aligned cell {#grid-column-hooks-error-alignment}

- **Proposed answer:** the sentence stays start-aligned while the value is
  end-aligned, so wrapped prose has an even starting edge.
- **Alternative:** the sentence inherits `end`. Observable consequence: value
  and message share an edge, but a wrapped message is ragged on its start
  side.

### Evidence {#grid-column-hooks-evidence}

The build PR adds:

- **Vue component tests:** every header and body cell, including the row
  header column, carries `data-column-id` equal to its column's `id`, and the
  `empty` cell, editor and error text do not; an ID with spaces, quotes, `<`
  and `&` round-trips exactly through `getAttribute`; `data-align` is present
  only for `'start'` and `'end'`, on header and body cells, and absent for
  `undefined` and for an unknown value supplied by an untyped JavaScript
  fixture; reordering,
  inserting and replacing columns moves and updates both hooks with their
  column; frozen `columns` fixtures prove the grid does not mutate them;
  `getCellProps` returns both hooks for custom markup.
- **SSR test:** server markup contains both hooks with the escaped ID, and
  hydration logs no mismatch.
- **Type test:** `align` accepts `'start'`, `'end'` and `undefined` under
  `exactOptionalPropertyTypes` and rejects `'right'`; column definitions
  without it still type-check; `DataGridColumnAlign` is exported.
- **Recipe tests** in `ghost-data-grid-theme-css.test.ts`: the new rules are
  in the `ghostvue-theme` layer with zero specificity and use logical values
  only, and a consumer single-class rule overrides them.
- **Browser tests (Playwright):** in the new example, the end-aligned
  column's header text and values share their right edge in LTR and their
  left edge under `dir="rtl"`; opening the editor in that column keeps the
  text on the same edge; adding and removing a long `cellErrors` sentence,
  including an unbroken 80-character token, on a cell outside the first
  column leaves every column's measured width unchanged in automatic and
  fixed layout, the same change on a first-column cell moves no column by
  more than 1 CSS pixel, and the sentence stays inside its cell. Arrow keys
  still move by physical neighbor in both directions with real focus asserted.
- **Axe** on the new example with an error shown and the editor open and
  closed. **Visual references** of the new example with the recipe, light and
  dark, LTR and RTL, at 1280 and 390 CSS pixels, with baselines created only
  through `pnpm test:visual:docker`.
- **Styling hooks test:** both attributes are listed in the manifest. While
  `GhostDataGrid` stays pending in `component-styling-hooks.test.ts`, the
  manifest entries are checked by the component tests above.
- **Docs:** a new `data-grid/column-layout` example (manifest example ID)
  with an end-aligned numeric column, a fixed-width column and a long error,
  using `align` and `[data-column-id]` CSS with no wrapper spans or
  `:nth-child()` rules; the guide's column options table gains `align`; the
  styling hooks table and the generated table gain both hooks; a "Column
  width" passage shows automatic and fixed layout, the inline size that fixed
  layout needs without the table recipe, the `rem`/`ch` advice and selector
  quoting; the consumer CSS example gains the alignment and error
  wrap declarations; the custom markup section shows the header attributes.
  `pnpm manifests:write` and `pnpm docs:api:write` regenerate the manifest and
  tables.
- **Manual:** no new manual assistive-technology check; the existing NVDA +
  Firefox and VoiceOver + Safari review before `stable` covers reading an
  end-aligned column.

## Cell entry amendment (approved) {#grid-cell-entry-amendment}

> [!NOTE]
> **Approved 2026-12-25** by @zprue743 in [PR
> #1111](https://github.com/zprue743/ghostvue/pull/1111). Each part ships as its
> own change. **Implemented**: [type to edit](#grid-type-to-edit) and
> [controls inside cells](#grid-cell-controls). The approval covers the two additions below, not the
> [ideas left on hold](#grid-cell-entry-on-hold).

### What was considered {#grid-cell-entry-considered}

Eleven data grid ideas were reviewed together, because approving them one by one
would turn a small editable grid into a spreadsheet. The review found one fix,
in other components, and recommends two additions:

1. [Triggers that keep their `tabindex`](#grid-trigger-tabindex) (fix).
2. [Type to edit and clear](#grid-type-to-edit).
3. [Controls inside cells](#grid-cell-controls): buttons, links, selects,
   checkboxes and date pickers. This also covers most requests for more editor
   types.

Both additions are opt-in. A grid that uses neither keeps today's keys, events
and markup.

**Size.** Measured in one throwaway prototype, gzip. The last row also holds the
[query builder additions](/specs/query-builder#query-values-considered), which
were in the same prototype.

| Entry                    | Today     | Prototype | Budget    |
| ------------------------ | --------- | --------- | --------- |
| `GhostDataGrid`          | 6.15 kB   | 6.88 kB   | 6.30 kB   |
| `@ghostvue/vue` in total | 225.33 kB | 226.91 kB | 226.00 kB |

Both budgets rise. Each change sets the new number from its own measurement and
stays within 0.1 kB of this table, or explains why not.

### Triggers that keep their `tabindex` (fix) {#grid-trigger-tabindex}

> **Shipped separately** as a defect fix. It is not part of the approval.

`GhostSelectTrigger`, `GhostPopoverTrigger`, `GhostDialogTrigger`,
`GhostDrawerTrigger` and `GhostCollapsibleTrigger` dropped a `tabindex` given to
them on their default native button and on a component host. They now keep it on
every host, as [`GhostDropdownMenuTrigger`](/specs/dropdown-menu) does, so that a
widget that manages focus can take the trigger out of the `Tab` order. Without a
`tabindex` from the app, their markup does not change.

`Tab` past the end of a popover rendered outside its place, or out of an open
select list, continues from the trigger's position, also when the trigger is not
a `Tab` stop.

This is useful by itself, and controls in cells need it: in the prototype, the
select triggers of all other rows stayed in the `Tab` order.

### Type to edit and clear {#grid-type-to-edit}

#### Today's behavior {#grid-type-to-edit-today}

`Enter`, `F2` or a second press opens the editor. Printable keys, `Delete` and
`Backspace` do nothing in navigation mode ([G3](#grid-keyboard-decisions)), so
replacing a value takes one more key than in a spreadsheet.

#### Contract {#grid-type-to-edit-contract}

One prop on `GhostDataGrid`, and the same option on `useGhostDataGrid`:

| Prop         | Type      | Default | Notes                                                                     |
| ------------ | --------- | ------- | ------------------------------------------------------------------------- |
| `editOnType` | `boolean` | `false` | A printable key, `Delete` or `Backspace` on an editable cell starts edit. |

With `editOnType`, in navigation mode on an editable cell:

- **A printable key** opens the editor. The draft is that character, with the
  caret after it, so the rest of the word continues the draft. The character
  arrives exactly once, also when typing fast.
- **`Delete` and `Backspace`** open the editor with an empty draft.
- **Composition.** A dead key, or a key that an input method takes, opens an
  empty editor, and the composition runs in it. A dead key followed by a letter
  gives the composed character.
- **Nothing is proposed by opening.** `Enter` and `Tab` propose, `Escape`
  restores the cell, and focus loss discards, as today
  ([E3–E5](#grid-editing-decisions)). The baseline for "changed" is still the
  text that `toDraftText` returns, not the empty draft, so `Delete` then `Enter`
  proposes `''` for a cell that had text.
- **A rejected draft** ([`draftText`](#grid-rejected-draft-amendment)) is
  replaced like any other text. `Enter` and `F2` still reopen it.
- **Left alone:** `Space`, `Shift+Delete`, `Shift+Backspace`, and any chord with
  `Ctrl`, `Meta` or `Alt`. A character typed with `AltGraph` counts as
  printable. On macOS a character that needs Option does not, because apps use
  Option chords. `Enter` opens the editor for it. Read-only cells and
  [cells with controls](#grid-cell-controls) ignore all of these keys. The grid
  cancels only the keys it uses.

It is off by default because an app may use single letters as shortcuts for the
active row. Such a shortcut has to skip events that are `defaultPrevented`
before the app turns `editOnType` on. A touch keyboard does not open for a cell,
so nothing changes on touch.

Screen readers hear the labeled editor take focus, as with `Enter`. The app
should mention the keys where it describes its grid.

#### Invariants and evidence {#grid-type-to-edit-evidence}

| Invariant                                                                                   | Violating example                                           | Evidence                                                                      |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Typing "hello" on a cell proposes "hello".                                                  | Firefox gives "ello", or the second key replaces the first. | Browser, three engines: type without delay, then `Enter`                      |
| `Escape` after typing or `Delete` leaves the value and emits nothing.                       | The cell stays empty.                                       | Unit and browser                                                              |
| `Delete` then `Enter` emits one request with `draftText: ''` and the old `previousValue`.   | `Delete` alone emits, or nothing is emitted.                | Unit                                                                          |
| An input method composes in the editor from its first key.                                  | The first key is lost, or appears twice.                    | Browser: Chromium composition; manual: Japanese and a dead key in each engine |
| Chords, `Space` and read-only cells behave as they do today, and the event is not canceled. | `Ctrl+C` opens an editor.                                   | Unit: `defaultPrevented` is `false`                                           |
| Without `editOnType`, no key changes.                                                       | A page shortcut on `e` opens an editor after an upgrade.    | The existing unhandled-key tests, unchanged                                   |

### Controls inside cells {#grid-cell-controls}

#### Today's behavior {#grid-cell-controls-today}

A cell holds display content or the text editor
([G4](#grid-keyboard-decisions)). A button rendered by `column.cell` appears,
but it adds a `Tab` stop in every row, and `Enter` on the cell does not reach
it. Apps therefore put actions and choices, such as a status, outside the grid.

#### Contract {#grid-cell-controls-contract}

```ts
export interface DataGridColumnDef<TData> {
  // …
  /**
   * The column's cells hold controls that the app renders in `cell`.
   * Such a column has no text editor, and `editable` is ignored.
   * @default false
   */
  controls?: boolean
}

export interface DataGridCellContext<TData> {
  // …
  /** Bind as `tabindex` on every control in a `controls` cell. */
  controlTabindex: 0 | -1
}

export interface UseGhostDataGridReturn<TData> {
  // …
  /** For custom markup: the value of `controlTabindex` for a cell. */
  getControlTabindex: (cell: DataGridCellKey) => 0 | -1
}
```

A control is a native button, input, select, textarea or link, or an element
with its own `tabindex`. The app owns each one: its name, its value and what it
does. Its event updates `data` directly, and there is no `editRequest`.

```ts
const columns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'title', rowHeader: true },
  {
    id: 'actions',
    header: 'Actions',
    controls: true,
    cell: ({ row, rowId, controlTabindex }) => [
      h(
        GhostButton,
        {
          tabindex: controlTabindex,
          'aria-label': `Archive ${row.title}`,
          onClick: () => archive(rowId),
        },
        () => 'Archive',
      ),
      h(
        GhostButton,
        {
          tabindex: controlTabindex,
          'aria-label': `Delete ${row.title}`,
          onClick: () => remove(rowId),
        },
        () => 'Delete',
      ),
    ],
  },
]
```

**Keyboard.** Arrow keys still move over the cell as one stop. The cell is
"entered" while one of its controls has focus.

| Key                        | On the cell                                                                           | On a control in the cell                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `Enter` / `F2`             | Focuses the first control that `Tab` can reach in an entered cell. Does not press it. | Belongs to the control. The `Enter` that entered the cell never presses it, also while it is held down                 |
| `Escape`                   | Unhandled, as today                                                                   | Returns focus to the cell and cancels the key, unless the control used it or has a popup open, which it closes instead |
| `Tab` / `Shift+Tab`        | Leaves the grid                                                                       | Next or previous control in the cell; after the last or first one, leaves the grid                                     |
| Arrows, `Home`, `End` etc. | Move between cells                                                                    | Belong to the control                                                                                                  |
| Other keys                 | Unhandled, also with `editOnType`                                                     | Belong to the control                                                                                                  |

- **One `Tab` stop.** At rest the active cell is the grid's only `Tab` stop and
  every `controlTabindex` is `-1`. In an entered cell the cell itself is `-1`
  and its controls are `0`. `Shift+Tab` from the first control therefore leaves
  the grid. Leaving the cell by any route ends this, and `Tab` into the grid
  lands on the cell again.
- **A cell with no such control**, for example because all are disabled, keeps
  focus on `Enter` and `F2`.
- **Pointer.** A press on a control works at once and makes its cell the active
  cell. A press elsewhere in the cell activates the cell, as today. In a browser
  that does not focus a pressed button, the cell becomes the active cell and
  focus goes where the browser puts it.
- **Popups.** Focus that moves to a popup rendered outside the cell leaves the
  cell. When the popup closes and returns focus to its trigger, the cell is
  entered again. If an action in the popup removes the row, there is no trigger
  to return to, so the app moves focus, for example with `focusCell` on a
  neighboring row.
- **Focus is not lost.** If the focused control is removed or becomes disabled,
  focus returns to its cell. If the row or column goes away, focus follows
  [Identity and recovery](#grid-keyboard-identity-and-recovery). If the row
  moves, the control keeps focus. If the app moved focus itself, for example to
  a dialog, the grid leaves it there. The grid sees a control go away or become
  disabled when it renders the cell again. It does not see state inside the
  app's own component, and in custom markup it sees changes of `data` and
  `columns` only. There the app calls `focusCell`, or keeps the control
  focusable with `aria-disabled` while it saves.
- **`focusCell`** focuses the cell, not a control.
- **Semantics.** The cell keeps its `gridcell` or `rowheader` role and has no
  `aria-readonly`, because the grid does not know whether its controls change
  anything. It keeps `data-readonly` for styling, and `isEditable` and
  `context.editable` are `false`, because it has no text editor. A `cellErrors`
  entry is shown and announced as today. The app links it to its control with
  `aria-invalid`, using `context.error`.
- **Development warnings.** One when a column sets both `controls` and
  `editable`, and one when a control in a cell that is not entered can be
  reached with `Tab`, which means `controlTabindex` is missing.

**Which controls fit.** Native controls, `GhostButton`, `GhostLink`,
`GhostCheckbox`, `GhostSwitch`, `GhostNumberInput`, `GhostSelect`,
`GhostCombobox`, `GhostDatePicker` and `GhostDropdownMenu` put a given
`tabindex` on the element that takes focus. `GhostSlider` and `GhostTagsInput`
manage their own and are not supported in a cell.

A checkbox column takes `F2` and then `Space`. That is one key more than a
checkbox grid with its own rules, and it keeps one rule for every cell.

#### Invariants and evidence {#grid-cell-controls-evidence}

| Invariant                                                                                                     | Violating example                                           | Evidence                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| At rest, `Tab` crosses the grid in one step, whatever its cells hold.                                         | Fifty rows with two buttons add 100 stops.                  | Browser, three engines: buttons, select, checkbox and date picker columns                                                       |
| `Enter` enters without pressing; a second `Enter` presses once.                                               | Entering the cell deletes the row, or holding `Enter` does. | Browser: count activations, with key repeat; `GhostNumberInput` gets focus in its input, not its minus button                   |
| `Tab` past the last control, or `Shift+Tab` before the first, leaves the grid.                                | Focus lands on a control in another row.                    | Browser, three engines                                                                                                          |
| `Escape` closes an open list first, then returns to the cell, and an enclosing dialog stays open.             | One `Escape` closes the dialog.                             | Browser: select, and a popover rendered in place, in a cell inside a dialog                                                     |
| Deleting the row from its own button focuses the cell that takes its place.                                   | Focus falls to `<body>`.                                    | Browser: delete a middle row, the last row, and the only row                                                                    |
| A control that disables itself while saving returns focus to the cell; a reorder leaves focus on the control. | Arrow keys stop working after "Archive".                    | Browser                                                                                                                         |
| A dialog opened from a cell gets focus, and closing it returns to the button.                                 | The grid takes focus back.                                  | Browser: dialog, dropdown menu and popover, with `Tab` out of the popover; a menu action that deletes its row, with `focusCell` |
| Column types accept `controls`, and `controlTabindex` is `0 \| -1`.                                           | `tabindex: string`.                                         | Type fixture                                                                                                                    |
| Server and client render the same `tabindex` values.                                                          | A hydration warning on every control.                       | SSR fixture                                                                                                                     |
| Screen readers announce the cell, then the control with its name.                                             | The control is read without the row it belongs to.          | Manual: NVDA with Firefox and VoiceOver with Safari, before the feature is called stable; not yet done                          |

**Already observed.** The prototype ran in Chromium, Firefox and WebKit with
typing, clearing, protected cells, chords, entry, held `Enter`, `Tab` in both
directions, removal, disabling, reordering, a select, a checkbox and pointer
presses. All of them behaved as written here, with the trigger fix applied to
the select. The prototype entered the first enabled control, which is the minus
button of a number input; the contract corrects that. Composition ran in
Chromium only. Date pickers, popups outside the cell, touch and screen readers
were not tried.

### Ideas left on hold {#grid-cell-entry-on-hold}

The approval of this amendment does not cover these. Each needs its own decision.

| Idea                                  | Why it waits                                                                                                                                                                                                                   |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cell ranges, copy, paste and fill     | Since built: [Cell ranges](#grid-ranges). It waited because a range needs its own selection state, `Shift` keys, drag, announcements and a request that carries many cells. It was the largest step, so it was designed alone. |
| Undo and redo                         | Covered: the app owns the data, so it owns the history. It handles `Ctrl+Z` with a `keydown` listener on the grid, restores `previousValue` and calls `focusCell`. A guide section shows it.                                   |
| Multi-line and other built-in editors | A `controls` cell can open a popover with a textarea. A second built-in editor would add its size to every grid.                                                                                                               |
| Hiding and reordering columns         | Covered: the grid shows `columns` in the order given. The [column layout helper](/specs/data-table#column-layout-helper) also accepts grid columns.                                                                            |
| Resizing columns                      | On hold with the [data table](/specs/data-table#table-additions-on-hold), so that both get one design. Widths are [CSS by column id](#grid-column-hooks-width) today.                                                          |
| Pinned columns and a sticky header    | Covered: `position: sticky` on `[data-column-id]` and on the header, with `scroll-padding` on the scroll container so that the focused cell is never underneath. A guide section shows it.                                     |
| Sorting and filtering in headers      | Since built: [Header controls](#grid-header-controls). It waited because headers would become focus targets, which changes the first `Tab` stop and `Ctrl+Home` for every grid. A control outside the grid sorts `data` today. |
| Rows that are not mounted             | Since built: [Row window](#grid-row-window). It waited for one shared set of rules for long lists.                                                                                                                             |
| Rendering only the visible columns    | On hold with the data table. Hiding columns lowers the number of cells first.                                                                                                                                                  |
| Formulas                              | Covered: `accessorFn` computes a value from the row. A formula language is a product of its own.                                                                                                                               |

### Documentation plan {#grid-cell-entry-documentation}

- `examples/data-grid/cell-controls.vue`: a status select, a done checkbox and
  Archive and Delete buttons, with the text editor beside them.
- `editOnType` on in one existing editing example, with a visible line that
  names the keys.
- Guide sections for undo, and for a sticky header with a pinned column.
- The guide's keyboard table gains the control rows. Its note that cells hold
  display content only is replaced.

### Compatibility {#grid-cell-entry-compatibility}

- Additive, with a minor Changeset for each part. `controlTabindex` is a new
  required member of `DataGridCellContext`, which the grid creates. A test that
  builds such a context by hand adds it.
- An app that already renders controls in cells sees no change until it sets
  `controls`. To move over, it sets `controls: true` and binds
  `controlTabindex`.
- As each part ships, G3 and G4, the non-goals for embedded widgets, type-to-edit and
  clear-on-`Delete`, and [Unhandled keys](#grid-keyboard-unhandled-keys) point
  here. G5 stays.

### Decisions for maintainer review {#grid-cell-entry-decisions}

Resolved 2026-12-25: accepted as written.

1. **GC1: type to edit is opt-in.** Not chosen: on by default, because it would
   take letters from page shortcuts in apps that upgrade.
2. **GC2: `Delete` opens an empty editor.** Not chosen: clearing the cell at
   once, because a single key would then change data with no way back.
3. **GC3: `Enter` enters a cell, arrows stay in the control.** Not chosen:
   placing focus on a cell's only control directly, because a select or a number
   input uses the arrow keys that would leave the cell.
4. **GC4: the app binds `controlTabindex`.** Not chosen: the grid writing
   `tabindex` into rendered content, because Vue would write its own value back
   on the next render.
5. **GC5: no new editor types.** Choices, dates and checkboxes are controls that
   the app renders.

## Spreadsheet work amendment (approved) {#grid-spreadsheet-amendment}

> [!IMPORTANT]
> **Approved 2026-12-27** by @zprue743 in
> [PR #1322](https://github.com/zprue743/ghostvue/pull/1322), for 0.10.0.
> Each part ships as its own change. [Header controls](#grid-header-controls) are implemented in
> [PR #1360](https://github.com/zprue743/ghostvue/pull/1360), [column widths and pins](#grid-widths-and-pins) in
> [PR #1363](https://github.com/zprue743/ghostvue/pull/1363), [cell ranges](#grid-ranges) in
> [PR #1384](https://github.com/zprue743/ghostvue/pull/1384), and the [row window](#grid-row-window) in
> [PR #1394](https://github.com/zprue743/ghostvue/pull/1394). It answers the
> [ideas left on hold](#grid-cell-entry-on-hold) by the last amendment.

### What was considered {#grid-spreadsheet-considered}

| Idea                                         | Proposal                                                                                                                                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cell ranges with copy, cut and paste         | **Add** as a [separate composable](#grid-ranges).                                                                                                                                          |
| Sorting and filtering in headers             | **Add** [header controls](#grid-header-controls), off by default.                                                                                                                          |
| Resizing and pinning columns                 | **Add** [with the data table](#grid-widths-and-pins), one design for both.                                                                                                                 |
| Rows that are not mounted                    | **Add** as a [separate composable](#grid-row-window), by the [shared contract for long lists](/plans/shared-row-virtualization#shared-contract).                                           |
| Fill handle                                  | **Covered by ranges.** Copy one cell, select a range and paste: every cell gets the value, by keyboard or pointer, as one change.                                                          |
| Undo and redo                                | **An example.** The app owns the data and so the history. The [guide](/components/data-grid#undo) has undo. It gains redo and the undo of a whole paste.                                   |
| Sticky header, reordering and hiding columns | **Exists**: CSS in the [guide](/components/data-grid#sticky), and the [column layout helper](/specs/data-table#column-layout-helper).                                                      |
| Formulas                                     | **Left out.** A formula language, with references, cycles and errors, is a product of its own. `accessorFn` calculates a value from its row, and the app can calculate the rest in `data`. |
| Rendering only the visible columns           | **Left out**, as for the [data table](/specs/data-table#report-layout-considered). Unmounted rows lower the number of cells first.                                                         |

A grid that uses none of this keeps its markup, keys and events.

**Size.** These are estimates in compressed size, not measurements. Each build
measures, and stops to ask if it needs more. The two large additions are imports
of their own, so that a small grid does not carry them.

| Entry                             | Budget today | Estimate                                                                                             |
| --------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------- |
| `GhostDataGrid`                   | 7.10 kB      | At most 1.6 kB more: header controls, widths, pins and the hooks for the two below                   |
| `useGhostDataGridRanges` (new)    | None         | About 2 kB. Measured: 2.89 kB                                                                        |
| `useGhostDataGridRowWindow` (new) | None         | About 2.5 kB, most of it the window code that the data table's viewport also uses. Measured: 3.87 kB |

**Measured** for the header controls: `GhostDataGrid` grows from 7.03 to 7.35 kB, and its
limit from 7.10 to 7.40 kB. With widths and pins it is 8.29 kB, with a limit of 8.40 kB. That
leaves about 0.35 kB of the 1.6 kB for the hooks that cell ranges and the row window need. The data table and
its preset do not grow.

**Measured** for cell ranges: their hooks take `GhostDataGrid` from 8.29 to 8.55 kB, with a limit of 8.60 kB. The
composable adds 2.89 kB to a grid that uses it, about 0.9 kB more than estimated. Most of that is dragging past
an edge in any container that scrolls, also beside a pinned column, pen input, clipboard events that do not arrive at the
focused cell in Firefox, and the rules for headers. The lead of the 0.10.0 work accepted this and the new limits
in [PR #1384](https://github.com/zprue743/ghostvue/pull/1384), under the go-ahead of @zprue743 of 2026-12-29.

**Measured** for the row window: its hooks take `GhostDataGrid` from 8.55 to 8.94 kB, with a limit of 8.95 kB. The
composable adds 3.87 kB to a grid that uses it, about 1.4 kB more than estimated. The reason is the code that it shares with long
comboboxes, trees and Gantt charts. The estimate counted the window code of the data table, and the shared code also measures the rows and
keeps the reader's place. The lead of the 0.10.0 work accepted this and the new limits in
[PR #1394](https://github.com/zprue743/ghostvue/pull/1394), under the same go-ahead.

The [recipe](#grid-recipe-contract) grows from 654 to 892 bytes, with a limit of 900. That is more than the
800 bytes that its contract expects. The bytes give pinned cells a solid background,
borders that stay with the cell and a line at the edge where other cells go under them, and
make room for the handle. The look of selected cells takes it to 976 bytes, with a limit of 1,000.

### Cell ranges, copy and paste {#grid-ranges}

#### User task {#grid-ranges-task}

A planner selects twelve estimates, copies them into a spreadsheet, corrects them there
and pastes them back. The app checks all twelve and saves them together, or none.
Today every value is typed on its own.

#### Contract {#grid-ranges-contract}

```ts
const ranges = useGhostDataGridRanges({
  onEditRequest: ({ edits }) => saveAll(edits),
  onReject: (message) => showBesideTheGrid(message),
})
```

```vue
<GhostDataGrid :ranges="ranges" :data="tasks" :columns="columns" … />
```

`ranges` is a new optional prop of `GhostDataGrid` and option of `useGhostDataGrid`. One
object serves one grid.

```ts
interface UseGhostDataGridRangesOptions {
  /** A paste or a cut, once, with every cell whose text changes. */
  onEditRequest?: (request: DataGridRangeEditRequest) => void
  /** Why a paste or a cut changed nothing, as a finished sentence. */
  onReject?: (message: string) => void
  messages?: MaybeRefOrGetter<Partial<GhostDataGridRangesMessages> | undefined>
}

interface DataGridRangeEditRequest {
  readonly source: 'paste' | 'cut'
  /** Row by row. Each has the shape that `editRequest` has for one cell. */
  readonly edits: readonly DataGridEditRequest[]
}

interface DataGridRange {
  /** Where the selection started, and the active cell, which is its other corner. */
  readonly anchor: DataGridCellKey
  readonly active: DataGridCellKey
  /** What it covers, in display order. */
  readonly rowIds: readonly DataTableRowId[]
  readonly columnIds: readonly string[]
}

interface UseGhostDataGridRangesReturn {
  /** `null` while no more than the active cell is selected. */
  range: ComputedRef<DataGridRange | null>
  /** Selects a rectangle. Focus outside the grid stays. `false` if a corner does not exist. */
  selectRange: (anchor: DataGridCellKey, active: DataGridCellKey) => boolean
  clearRange: () => void
  /** What copying would put on the clipboard. */
  getText: () => string
  /**
   * Does what pasting this text would do. `false` if it is rejected, which calls
   * `onReject`, or if there is no text or no active cell, which does not.
   */
  pasteText: (text: string) => boolean
}

interface GhostDataGridRangesMessages {
  rangeSelected: (rows: number, columns: number) => string
  copied: (cells: number) => string
  pasteTooLarge: string
  editProtected: string
}
```

**Selecting**

| Input                                                                                    | Behavior                                                                                               |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `Shift` + arrow, `Home`, `End`, `Page Up` or `Page Down`, and `Ctrl+Shift+Home` or `End` | Moves the active cell as the key does without `Shift`, and selects from the anchor to it.              |
| The same keys without `Shift`                                                            | As today. The range is gone.                                                                           |
| `Shift` + click                                                                          | Selects from the anchor to the pressed cell. Does not open an editor.                                  |
| Drag with a mouse or pen                                                                 | Selects from the pressed cell to the one under the pointer, and scrolls near an edge.                  |
| `Escape` with a range                                                                    | Clears it, keeps the active cell, and does not close a dialog around the grid. The next `Escape` does. |
| `Enter`, `F2` or typing                                                                  | Clears the range and edits the active cell, as today.                                                  |

- Focus moves with the active cell, so the grid scrolls and reads it as always, and there
  is still one Tab stop.
- `Cmd` works like `Ctrl` for copy, cut and paste, because the browser decides on those keys.
- On touch, dragging scrolls. An app that needs ranges there, or for people who cannot drag or press `Shift`,
  offers buttons that call `selectRange`, `getText` and `pasteText`. The guide has them.
- **When data changes.** If the rows and columns from corner to corner are no longer the same in the
  same order, the range is cleared, and the active cell follows its
  [usual rules](#grid-keyboard-identity-and-recovery). New values in the same cells keep the range, and so does focus that leaves the grid, for example to a Copy button. So a range never covers a cell that the person did not select.

While a header or a [total](#grid-total-row-amendment) is active, none of the following uses the remembered data cell. The
[rules for it](#grid-total-row-ranges) came later.

**Copying.** `Ctrl+C` copies the range, or the active cell. The format is text
with tabs between cells and line breaks between rows, which spreadsheets read and write. A
cell with a tab, a line break or a quotation mark is quoted as they do it. The text of a cell is what
its editor would open with (`toDraftText`), also in columns that cannot be edited, so that
copying and pasting back changes nothing. If the person has selected text on the page, the browser copies
that instead.

**Pasting.** `Ctrl+V` starts at the range's first cell, or at the active cell.

- A single value fills the whole range. Anything else is pasted once, whatever the size
  of the range.
- The grid makes one `onEditRequest` with the cells whose text differs, by the same comparison as
  [for one cell](#grid-editing-decisions). Without a difference there is no request.
- If any target cell cannot be edited, or lies past the last row or column, **nothing** is
  pasted, and the grid says why. It never adds rows.
- The app parses, checks and stores the values, as for `editRequest`. To reject them it
  changes nothing and sets `cellErrors`.
- Afterwards the pasted cells are the range.

**Cutting.** `Ctrl+X` copies and then requests an empty text for every cell. If a cell
cannot be edited, it copies and changes nothing. If the browser refuses to write to the
clipboard, nothing is requested, so no value is lost.

In an open editor and in a [control](#grid-cell-controls) all of these keys belong to that field.

**Saying why.** The grid says why a paste or a cut changed nothing in its status element, which is
visually hidden. `onReject` gets the same sentence, so that the app can show it. See the
[amendment](#grid-ranges-on-reject).

#### Accessibility {#grid-ranges-accessibility}

The grid has `aria-multiselectable="true"`, and every body cell has `aria-selected`. It is
`true` only within a range, so moving around does not say "selected" at every step.
The status element says the size once the range stops changing, for example "3 rows, 2 columns
selected", and what was copied or rejected. The recipe marks the range with more than color, also in forced colors.

#### Evidence {#grid-ranges-evidence}

| Must hold                                                                                                     | Would break it                               | Evidence                                                                                                 |
| ------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Keys, `Shift` + click and dragging select the same rectangle, growing and shrinking, in both text directions. | A range that shrinks leaves cells marked.    | Browser, three engines                                                                                   |
| Tabs, quotation marks, line breaks and empty cells survive copy and paste.                                    | One cell becomes two.                        | Unit test in both directions; browser with the real clipboard; manual: Excel, Google Sheets, LibreOffice |
| Pasting over a protected cell changes nothing.                                                                | The cells before it are changed.             | Unit test and browser                                                                                    |
| Cutting without clipboard access keeps the values.                                                            | The cells are empty and nothing was copied.  | Unit test: the clipboard write fails                                                                     |
| One paste is one request and one undo.                                                                        | Twelve requests.                             | Browser: the example with undo                                                                           |
| A sort clears the range and keeps the active cell.                                                            | The range covers other rows.                 | Browser                                                                                                  |
| Copy, cut and paste reach a cell without selected text.                                                       | A browser sends no event there.              | Browser, three engines, before anything else is built                                                    |
| A drag and `Shift` do what they did in a grid without `ranges`.                                               | `Shift+ArrowDown` selects after the upgrade. | Browser: the same presses without `ranges`                                                               |
| A person who sees the page learns why a paste or a cut changed nothing, and nobody hears it twice.            | Nothing happens on the page.                 | Unit test: one call for each refusal, none after a paste; browser: the example                           |
| The size of the range is spoken once.                                                                         | Every cell on the way is.                    | Manual: NVDA with Firefox and VoiceOver with Safari                                                      |

**Clipboard events, tried before the build.** In Chromium, Firefox, Playwright's WebKit and Safari 27.2 on macOS 15,
all three events arrive without selected text, and the clipboard can be read and written in them without a
question to the person. Chromium, WebKit and Safari send them to the focused cell. Firefox sends them to
where the text cursor last was, for example the element that was clicked before. So while
focus is in the grid, it listens on the document and looks at which cell has focus. No browser is limited to the buttons.

**Found in the build:**

- `useGhostDataGridRanges` has no type parameter. The first version of the sample had one, but none of its types
  depends on the row.
- WebKit drops a line break at the very end when text is pasted into a text field. A copied range that ends
  with an empty cell loses that cell on the way through a field, but not between grids.
- A press on a cell, and selecting by key, clears text that was selected on the page earlier. Otherwise `Ctrl+C` would
  copy that text, because it goes first.
- An empty clipboard, or one that only holds a picture, pastes nothing. It does not clear the cells.
- Dragging over a cell selected no text before `ranges` either, because the grid cancels that press. So there was
  nothing to preserve, and a test shows that a grid without `ranges` still does the same as before.
- While a drag is close to a pinned column, it scrolls back to the columns that lie under it. That holds for
  `pinnedColumns` and for a column that the app's own CSS makes sticky.
- Space between the cells (`border-spacing`, which browsers add to an unstyled table) is not an edge. A pointer that
  rests beside it selects no further cell.
- A drag with `Shift` goes on from the anchor, as a click with `Shift` does.
- After a paste of several values, the first pasted cell is active and the last one is the anchor.
- A press with the secondary button inside the range keeps it. Otherwise an app's context menu could only copy one cell.
- `selectRange` is for controls outside the grid. A press on one inside makes its cell or header active, and that
  clears the range. So does a menu that gives focus back to its button in a header. When focus is on a cell or header
  while code selects a range, it goes to the range's active cell.
- The server rendered nothing for a cell with an empty text, and Vue then reported a mismatch in the browser. That was so
  before `ranges` too, and is fixed here.
- While a header is active, the rules of the [total row amendment](#grid-total-row-ranges) apply: nothing is copied, cut or
  pasted, and `Shift` selects nothing.

**Not checked by hand yet:** copying to and from Excel, Google Sheets and LibreOffice, a real pen, and how NVDA with
Firefox and VoiceOver with Safari speak a range. Listen for "not selected" at every step, too: each cell has
`aria-selected="false"`.

#### Not included {#grid-ranges-not-included}

- **Several ranges at once**, whole rows or columns by key, and `Ctrl+A`, which selects the page's text.
- **Clearing a range with `Delete`.** `Ctrl+X` does it and leaves a copy.
- **A fill handle** and continued series, such as dates. Pasting one value fills a range.
- **Protection against formulas in copied text.** The app decides, as in the
  [CSV export](/plans/csv-export), because changed text would not paste back the same. The guide says so.

#### Amendment (approved): showing why nothing was pasted (2026-12-29) {#grid-ranges-on-reject}

> [!NOTE]
> **Approved for `0.10.0` on 2026-12-29** in
> [PR #1384](https://github.com/zprue743/ghostvue/pull/1384), on behalf of @zprue743, who asked on that day for
> 0.10.0 contracts to go ahead without a separate approval. An independent review came first. Design approval only.

The approved contract says why a paste was refused only in the visually hidden status element. A person who looks at the
page presses `Ctrl+V` and sees nothing happen.

Decision: **`onReject?: (message: string) => void`**, an option of `useGhostDataGridRanges`.

- It is called once for every paste or cut that changes nothing because the copied cells do not fit, or because a cell
  cannot be edited, even if its text would stay the same. That includes `pasteText` from a button, and any paste or cut
  in ranges without `onEditRequest`.
- It gets the finished sentence, `pasteTooLarge` or `editProtected` in the app's language, at the moment the grid
  announces it. The `onReject` of a file upload gets a list of rejections, each with its file, a `reason` and a
  `message`, because one intake can fail in several ways. A paste has one reason, so the sentence is enough.
- It is not called when a paste or a cut is accepted, also if nothing differs, when there is no text to paste, when the
  browser refuses the clipboard, or when the app itself rejects values with `cellErrors`.
- The app shows the text near the grid and removes it at the next edit. A paste of the same values makes no call, so the
  text stays until then. It must not put it into a live region, or it is spoken twice. A GhostVue toast is one. The guide
  says all of this, and its example does it.

Not chosen:

- **Showing the status element.** It also says "3 rows, 2 columns selected" after every selection, and the grid has no
  place for text of its own.
- **A reason code** beside the text. Nothing needs it so far, and it can be added as a second argument.

### Header controls {#grid-header-controls}

#### User task {#grid-header-controls-task}

A planner sorts by estimate or filters by owner from the column's own heading, without
leaving the grid. Today such a control sits outside ([G5](#grid-keyboard-decisions)).

#### Contract {#grid-header-controls-contract}

```ts
interface DataGridColumnDef<TData> {
  // …
  /** Content of the header cell. Replaces the text of `header`, which stays its name. */
  headerCell?: (context: DataGridHeaderCellContext<TData>) => VNodeChild
  /** The current sort, for `aria-sort`. The app orders `data`. */
  sort?: 'asc' | 'desc' | 'none'
}

interface DataGridHeaderCellContext<TData> {
  column: DataGridColumnDef<TData>
  label: string
  /** Bind as `tabindex` on every control. */
  controlTabindex: 0 | -1
}

interface UseGhostDataGridReturn<TData> {
  // … for custom markup
  getHeaderCellProps: (columnId: string) => Record<string, unknown>
  getHeaderControlTabindex: (columnId: string) => 0 | -1
}
```

As soon as one column has a `headerCell`, the header row takes part in the arrow keys:

| Key                                             | Behavior                                                                                                        |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `ArrowUp` in the first row                      | Goes to the header of that column. `ArrowDown` goes back to the first row, or to the empty grid.                |
| `ArrowLeft`, `ArrowRight`, `Home`, `End`        | Move along the header row, including headers without controls.                                                  |
| `Enter`, `F2`, `Escape`, `Tab`                  | As for [controls in a cell](#grid-cell-controls): enter, enter, go back, next control and then out of the grid. |
| `Ctrl+Home`, `Ctrl+End`, `Page Up`, `Page Down` | Stay among the data cells. From a header, `Ctrl+Home` goes to the first data cell.                              |

- The first Tab stop of a grid with rows is still its first data cell.
- `activeCell` still names the last active data cell while a header has focus. `focusCell`
  goes to data cells only.
- The header's name is `header`, whatever the controls are called (`aria-label`).
- The app sorts with `sortDataTableRows` and `filterDataTableRows` from `@ghostvue/core/table`, so
  the order is the same as in a data table.
- Pressing a header control closes an open editor and drops its draft, as leaving it always does.
- If a filter removes the active row, focus stays on the header control, and the remembered
  cell moves by the [usual rules](#grid-keyboard-identity-and-recovery). If no row is left, the header
  stays reachable: it is the Tab stop if it was active, and otherwise `ArrowUp` in the empty grid goes to it.
- A range never includes headers. What copying and pasting do while a header is active is
  [settled with the total row](#grid-total-row-ranges).

#### Evidence {#grid-header-controls-evidence}

| Must hold                                                      | Would break it                                 | Evidence                                            |
| -------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------- |
| `Tab` crosses the grid in one step at rest.                    | Every sort button is a stop.                   | Browser, three engines                              |
| Mixed numbers and text have the order of the data table.       | `10` comes before `2`.                         | Browser: sort by keyboard and compare               |
| Filtering to nothing and back by keyboard never loses focus.   | Focus falls to the page.                       | Browser: a filter in a popover                      |
| Sorting keeps focus on the button.                             | Focus follows a row.                           | Browser                                             |
| Without `headerCell`, `ArrowUp` in the first row does nothing. | A plain heading takes focus after the upgrade. | Existing tests                                      |
| The heading, its sort and its control are spoken.              | "Estimate Sort Filter Estimate" in every cell. | Manual: NVDA with Firefox and VoiceOver with Safari |

**Found in the build:** a sticky header lies inside a `scroll-padding-block-start` that the
app sets for it. In Chromium and WebKit, moving along the headers then scrolls the rows. The guide's
CSS now puts a `scroll-margin` on the cells instead.

**Not checked by hand yet:** how NVDA with Firefox and VoiceOver with Safari speak the heading, its
sort and its control.

**Not included:** built-in sorting. The app already owns the order, and a sorted grid that is
being edited needs its decision on when a changed row moves.

### Column widths and pins {#grid-widths-and-pins}

`GhostDataGrid` gets `columnWidths` and `pinnedColumns` with the
[contract of the data table](/specs/data-table#column-widths-and-pins). The same resizer part goes into a
`headerCell`:

```ts
{
  id: 'task',
  header: 'Task',
  headerCell: ({ column, label, controlTabindex }) => [
    label,
    h(GhostDataTableColumnResizer, {
      columnId: column.id,
      label: `Width of ${label}`,
      tabindex: controlTabindex,
      widths: layout.value.widths,
      'onUpdate:widths': setColumnWidths,
    }),
  ],
}
```

What differs in a grid:

- The handle is a header control and no Tab stop of its own: `ArrowUp` to the header, `Enter`,
  and then the arrows change the width.
- Pinned cells are focus targets like all others. `ArrowRight` goes from a pinned cell to the next column and
  scrolls it into view. The grid sets `scroll-margin-inline` on the other cells, so
  the active cell is never under a pinned one, whichever element scrolls.
- "More than half" is measured on the element that scrolls: the [row window's](#grid-row-window),
  or else the closest ancestor that scrolls sideways.
- CSS widths and CSS pins by `[data-column-id]` keep working for a grid without the two props.

| Must hold                                                                      | Would break it                                 | Evidence                                        |
| ------------------------------------------------------------------------------ | ---------------------------------------------- | ----------------------------------------------- |
| An open editor and its draft survive a resize, a pin and a move of its column. | The draft is lost, or lands in another column. | Browser: change the props while editing         |
| The active cell is fully visible after every arrow key.                        | It lies under the pinned column.               | Browser: LTR and RTL, both edges, sticky header |
| At 320 px every cell can be reached and read.                                  | Pinned columns cover the active cell.          | Browser                                         |

**Found in the build:** a control in a cell has no scroll margin of its own. So when `Tab` moves to a control, the grid
scrolls its whole cell into view. A disabled handle ignores `tabindex: controlTabindex`, or it would be
a stop in its header.

**Not checked by hand yet:** how NVDA with Firefox and VoiceOver with Safari speak the handle in a header.

**Already observed** in a throwaway page in Chromium: with `scroll-margin-inline-start` a cell that was
covered comes fully into view. Focus alone did not move it, so the grid's own scrolling, which it does today, is needed.

### Row window {#grid-row-window}

This lifts [Deferred: virtualized rows](#grid-keyboard-deferred-virtualized-rows).

#### User task {#grid-row-window-task}

A planner edits a list of 10,000 tasks with the same keys as in a short one.

#### Contract {#grid-row-window-contract}

```ts
const rowWindow = useGhostDataGridRowWindow({ rowHeight: 40 })
```

```vue
<GhostDataGrid
  :row-window="rowWindow"
  :viewport-attrs="{ class: 'tasks' }"
  :data="tasks"
  …
/>
```

| Option            | Type                    | Default      | Contract                                                        |
| ----------------- | ----------------------- | ------------ | --------------------------------------------------------------- |
| `rowHeight`       | `number`                | **required** | Height of a row in pixels, or a guess in `measured` mode.       |
| `rowHeightMode`   | `'fixed' \| 'measured'` | `'fixed'`    | `measured` for rows that wrap or show an error below the value. |
| `overscan`        | `number`                | `5`          | Rows mounted past each edge of the visible ones.                |
| `initialRowCount` | `number`                | `20`         | Rows in the server's HTML.                                      |

The names and meanings are those of the [data table](/specs/data-table-virtualization). The composable
returns `scrollToRow(rowId, { align })`, which moves no focus and returns `false` for an unknown row.

With a `rowWindow` the grid puts its table into a scrolling element, `[data-part="viewport"]`. The new prop
`viewportAttrs` gives it a `class` and `style`, and the app gives it a height. All other attributes stay on
the grid. The row window works in `GhostDataGrid`. Custom markup with `useGhostDataGrid` keeps mounting all rows.

The answers to the open questions:

1. **Keys** reach every row with one press, mounted or not. The grid finds the row in the data, scrolls, mounts and
   focuses it. A page is the number of fully visible rows less one, counted from the row heights and not from the page's elements.
2. **The active row stays mounted**, also when it is scrolled away and when focus is elsewhere. `Tab` back
   into the grid goes to it and shows it.
3. **Recovery** can choose a row that was not mounted. The grid mounts it before it moves focus.
4. **Counts.** `aria-rowcount` is all rows and the header, and each row has its `aria-rowindex` in the whole list. A
   [total row](#grid-total-row-accessibility) counts too.
5. **`Tab`** works as in any grid. The table viewport's own handling of `Tab` is not used.
6. **An open editor stays** with its draft when it is scrolled away, because its row is the active one. A row
   that is not mounted is not a removed row.

- **Place.** When rows are added, removed or moved above the visible ones, the first visible row stays where it is. The grid
  cannot tell a sort from another change, so it keeps the place then too. An app that wants the top after a sort calls `scrollToRow`.
- **Controls in cells.** Scrolling away from an entered cell keeps its row and its focus. A popup in any other row closes when its row goes.
- **Ranges** cover unmounted rows. Copying and pasting use the data.
- **`cellErrors`** of unmounted rows are announced as today. The app can go there with `focusCell`, which mounts the row and then moves focus before the next frame.

**Details added with the build:**

- `rowHeight` and `overscan` can also be refs or getters. `scrollToRow` also returns `false` before the grid is mounted.
- `rowWindow` is read in the first render. A later change has no effect and logs GHOST166.
- A grid that nothing limits in height mounts every row and logs GHOST164. In `fixed` mode a row of another height logs
  GHOST165. In both modes a row counts with its padding and border.
- A header that sticks counts as covering the rows, whichever element has the `position: sticky`: the first visible row is the
  one below it, and the active row, `focusCell` and `scrollToRow` come to rest there.
- The scrolling element has `role="region"` and the name of the grid, per the repository rule for scrollable regions. It has
  `tabindex="-1"`, because Firefox makes an element that scrolls a Tab stop.
- Putting focus back after a change of the data does not scroll, except to a cell that takes over from one in view.
- Without a layout, as in jsdom, every row is mounted.
- The [recipe](#grid-recipe-contract) gives the cells borders of their own in a row window, as for pinned columns, because
  collapsed ones would scroll away from a header that sticks.

The work follows the [shared contract](/plans/shared-row-virtualization#shared-contract), uses the internal window code of the data
table, and shares the calculation of the place with the other long lists of 0.10.0. Whichever is built first adds it.

#### Evidence {#grid-row-window-evidence}

The [shared cases](/plans/shared-row-virtualization#contract-evidence) in three engines, and:

| Must hold                                                                             | Would break it                                 | Evidence                                                           |
| ------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------ |
| The same keys end on the same cell with and without a row window.                     | `Page Down` skips rows.                        | Browser: both grids side by side, fixed and measured               |
| `Ctrl+End` in 10,000 rows focuses the last cell, with few rows mounted.               | Focus falls to the page, or all rows mount.    | Browser: count the rows                                            |
| An editor with a draft survives scrolling away and rows inserted above.               | The draft is dropped or saved.                 | Browser                                                            |
| Removing the active row far from view, without focus in the grid, does not scroll it. | The page jumps.                                | Browser                                                            |
| Server and client render the same first rows.                                         | A hydration warning.                           | SSR test                                                           |
| Without a `rowWindow`, no wrapper and no row counts are added.                        | CSS that expects the table as the root breaks. | Existing snapshots                                                 |
| Position and count are spoken.                                                        | "Row 7 of 20".                                 | Manual: NVDA with Firefox and VoiceOver with Safari. Not done yet. |

**Not included:** loading rows from a server while scrolling. Finding text in the page and printing reach only the mounted rows. The
guide says so.

### Documentation plan {#grid-spreadsheet-documentation}

- New examples: a grid with ranges, undo and redo, and buttons for copy and paste; one with
  sort and filter in the headers, widths and a pinned column; and one with 10,000 rows.
- The guide's keyboard table gains the new rows. Its CSS for a pinned column stays for grids that do not resize.

### Compatibility {#grid-spreadsheet-compatibility}

- Additive. Each of the four parts is its own change with a minor Changeset. Widths need the header controls and the
  table's resizer first.
- A grid without `ranges` or `rowWindow` keeps its markup, keys, pointer behavior and events.
- New exports: the two composables with their option and result types, `DataGridRange`, `DataGridRangeEditRequest`,
  `GhostDataGridRangesMessages` and `DataGridHeaderCellContext`. `messages` gets the key `dataGridRanges` in
  `GhostConfigProvider`.
- `UseGhostDataGridReturn` gains two members, which only matters to code that builds one by hand.
- `rowWindow` differs from the preset's `virtualization` prop on purpose. The preset always carries the window code. Here
  only the grids that import it do.
- When a part ships, its [non-goals](#non-goals), G3, G5, the deferral and the [list of ideas on hold](#grid-cell-entry-on-hold)
  point here.

### Approved decisions {#grid-spreadsheet-decisions}

@zprue743 approved these on 2026-12-27.

1. **GS1: ranges and the row window are imports that the app passes in.** Not chosen: plain props such as
   `rangeSelection`. They would add about 4.5 kB to every grid.
2. **GS2: a paste is all or nothing.** Not chosen: pasting what fits, because the person would have to find
   out what is missing.
3. **GS3: a change in order clears the range.** Not chosen: keeping the corners, because the range would
   then cover other rows, and the next paste would change them.
4. **GS4: headers join the arrow keys only if a column has header controls**, and the first Tab stop stays the
   first data cell.
5. **GS5: the row window keeps the place after every change**, sorting included, like the long trees
   proposed for the same release.
6. **GS6: no fill handle, no formulas, no unmounted columns, and undo stays with the app.**

## Total row amendment (approved) {#grid-total-row-amendment}

> [!IMPORTANT]
> **Approved for 0.10.0, and implemented** in [PR #1405](https://github.com/zprue743/ghostvue/pull/1405).
> @zprue743 approved the direction on 2026-12-27: values from the app, read-only, in a
> `<tfoot>`, reachable with the arrow keys, and in the same shape as the
> [data table's total row](/specs/data-table#total-row). On 2026-12-29 they let the 0.10.0 contracts go
> ahead without a separate approval of each text. This one was accepted under that after an
> independent review, in [PR #1374](https://github.com/zprue743/ghostvue/pull/1374). It answers the question that the
> [column hooks amendment](#grid-column-hooks-out-of-scope) left open.

### User task {#grid-total-row-task}

A planner changes estimates and reads the new sum below the column. Today the app shows the
sum outside the grid, where it lines up with nothing and the arrow keys do not reach it.

### Contract {#grid-total-row-contract}

```ts
interface DataGridColumnDef<TData> {
  // …
  /** Content of this column's cell in the total row. For display only. */
  footerCell?: (context: DataGridFooterCellContext<TData>) => VNodeChild
}

interface DataGridFooterCellContext<TData> {
  column: DataGridColumnDef<TData>
  /** Every row in `data`, in its order, mounted or not. */
  rows: readonly DataTableRow<TData>[]
}

interface UseGhostDataGridReturn<TData> {
  // … for custom markup
  getFooterCellProps: (columnId: string) => Record<string, unknown>
}
```

```ts
const columns: DataGridColumnDef<Task>[] = [
  {
    id: 'task',
    header: 'Task',
    accessorKey: 'task',
    rowHeader: true,
    footerCell: () => 'Total',
  },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    align: 'end',
    editable: true,
    footerCell: ({ rows }) =>
      rows.reduce((sum, { row }) => sum + row.estimate, 0),
  },
]
```

- **When it is there.** While at least one column has a `footerCell` and `data` has a row, the grid adds a
  `<tfoot>` with one row and a cell for each column. Cells without a `footerCell` are empty. The empty
  grid has no total row.
- **The app calculates.** The grid adds nothing up and formats nothing. A function that takes
  `{ rows }` works in both tables. If the app filters `data`, `rows` holds what is left. A total from a
  server, or one over hidden rows, comes from the app's own state.
- **It is current.** `footerCell` runs again when `data`, `columns` or `getRowId` changes, or something else that it
  reads. It does not run when a person moves, types, scrolls or resizes, or for a new `cellErrors`, so a sum over 10,000
  rows costs nothing per key. An open draft does not count until the app has accepted it. The guide says to keep `columns` and
  `getRowId` out of the template, because a function written there is a new one each time the app renders.
- **It is not data.** It cannot be edited, has no row id, and never appears in `activeCell`, `editRequest`,
  `cellErrors` or `focusCell`.
- **Display only.** A link or button in a `footerCell` is not supported, also in a `controls` column. It would add a `Tab` stop.
- **Layout.** The cells follow `align`, [widths and pins](#grid-widths-and-pins). They have
  `data-part="footer-cell"`, `data-column-id` and, if set, `data-align` and `data-pinned`. The row
  has `data-part="row"`, like the header's.
- **Custom markup** with `useGhostDataGrid` renders the `<tfoot>` under the same condition, and spreads
  `getFooterCellProps` on each of its cells.

### Keyboard, pointer and focus {#grid-total-row-keyboard}

| Input                                    | Behavior                                                                                          |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `ArrowDown` in the last row              | Goes to the total of that column. There, `ArrowDown` does nothing.                                |
| `ArrowUp` in the total row               | Goes back to the last row, whichever rows are in view.                                            |
| `ArrowLeft`, `ArrowRight`, `Home`, `End` | Move along the total row, including its empty cells.                                              |
| `Ctrl+Home`, `Ctrl+End`                  | Go to the first and the last data cell, also from the total row.                                  |
| `Page Down`                              | Stops at the last data row. In the total row it does nothing.                                     |
| `Page Up` in the total row               | Goes up by a page, counted from the total row, and never above the first data row.                |
| `Enter`, `F2`, `Delete` and typing       | Do nothing, as in a read-only cell.                                                               |
| `Tab`, `Shift+Tab`                       | Leave the grid. The next `Tab` into it goes back to the total cell.                               |
| Click or tap                             | Makes the total cell active. An open editor closes and drops its draft, as for any press outside. |

- The first Tab stop of a grid is still its first data cell. There is one Tab stop at any time.
- As with [headers](#grid-header-controls), `activeCell` still names the last active data cell while a total has
  focus, and so does `data-active`.
- A change to `data` leaves focus on the total. If its column goes, focus moves along the row by the
  [usual rule](#grid-keyboard-identity-and-recovery). If the total row goes, focus moves to the remembered data cell, or
  to the empty grid. If focus is elsewhere, only the Tab stop changes.

### In view {#grid-total-row-sticky}

- **With a [row window](#grid-row-window)** the row is always mounted and stays at the bottom of the viewport
  (`position: sticky`). It has the height of its content and not `rowHeight`. The active cell, a control or editor in it, and the targets of `focusCell` and `scrollToRow` come to rest
  above it.
- **Without one** it is the last row of the table. The guide has the CSS that makes it stick, with a
  `scroll-margin-block-end` on the body cells and what they hold. It is not `scroll-padding` on the container, because the total
  cells would lie inside that padding and moving along them would scroll the rows.
- **[Page size](#grid-keyboard-page-size).** A data row that lies under a sticky total does not count as visible, whichever of
  the two makes it stick. Since the build the same holds for a sticky header. Until then `Page Down` could skip rows
  under it.

### Accessibility {#grid-total-row-accessibility}

- The row has `role="row"`, and its cells `role="gridcell"` with `aria-readonly="true"`. In the `rowHeader` column the
  cell is the `rowheader`, if it has a `footerCell`. So a screen reader can say "Total" and "Estimate" with the sum,
  as it says the task and "Estimate" with a value. The app writes that word there. The grid adds
  no text of its own that would need a translation. Without a `rowHeader` column that has a `footerCell`, nothing names the
  row, and a sum sounds like one more record. The guide says to have one.
- **A new sum is not announced.** The grid cannot tell which change matters, and after each edit the
  person would hear it over the cell that they return to. An app that wants it spoken writes it into a status element
  of its own. The guide shows it.
- With a row window, `aria-rowcount` includes the total row, and its `aria-rowindex` is the last one. This adds to
  [that section's answer 4](#grid-row-window-contract). Without a row window there are no counts, as today.

### Ranges, copying and export {#grid-total-row-ranges}

These rules add to the approved [cell ranges](#grid-ranges), also where they name headers.

- A range never includes a total, and going to a total clears the range, as any move without `Shift` does.
- `Shift` + a movement key among the data cells stops at the first and the last data row. On a total or a header it moves as without `Shift` and
  selects nothing. In a grid without `ranges` it stays [unhandled](#grid-keyboard-unhandled-keys).
- A total and a header are no anchor. `Shift` + click on a data cell while one of them is active only activates that cell, and
  `Shift` + click on one of them is a plain click. A drag that starts on one selects nothing.
- A drag that reaches a sticky total or header acts as at the edge of the viewport: it scrolls, and selects as far as the last row that
  is visible beside it. Over a total or a header that does not stick, it selects as far as the nearest data row.
- **Copy, cut and paste never use the remembered data cell while a total or a header is active.** That cell can be far out of view. It holds for the keys and
  for `getText` and `pasteText`, so also for an app's buttons. The exception is while `range` is not `null`, which only `selectRange` can
  cause then. Then they use that range.
  - A total is then one cell that cannot be edited. Copying gives its text as shown, cutting copies it and changes nothing,
    and pasting is rejected with the message for such cells. An empty total copies nothing.
  - On a header nothing is copied or requested. `getText` returns an empty text and `pasteText` returns `false`.
- Pasting past the last row is rejected, as without a total row.
- The grid has no CSV export. In the [recipe](/plans/csv-export) a file holds records, so the total is not in it:
  whoever adds up the column in a spreadsheet would count it twice.

### Size {#grid-total-row-size}

The table holds the estimates, from a throwaway build on top of the widths and pins that has the row, its keys and focus, the page size and
the stored result of `footerCell`. It had nothing for ranges or the row window, which did not exist then. The build
measures, and stops to ask if it needs more. This is room of its own, not taken from what the ranges and the row window have.

| Entry                              | Before    | Prototype | Estimate             |
| ---------------------------------- | --------- | --------- | -------------------- |
| `GhostDataGrid`                    | 8.29 kB   | 8.57 kB   | At most 0.35 kB more |
| `@ghostvue/themes` `data-grid.css` | 892 B     | 932 B     | At most 60 B more    |
| `useGhostDataGridRowWindow`        | Not built | Not built | About 0.1 kB more    |
| `useGhostDataGridRanges`           | Not built | Not built | About 0.15 kB more   |

Built, on top of the ranges and the row window: `GhostDataGrid` grows from 8.95 to 9.29 kB. About 0.03 kB of that is a
fix for grids without a total row, where `Page Down` and `Page Up` skipped rows under a sticky header. The recipe grows by 28 B, the
row window by 0.09 kB and the ranges by 0.15 kB.

It is built into the grid. As an import of its own it would have to repeat the cell, pin and focus code.

### Evidence {#grid-total-row-evidence}

| Must hold                                                                                                              | Would break it                                             | Evidence                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Every key of the table above ends on the cell it names, in both text directions.                                       | `Ctrl+End` lands on a total.                               | Browser, three engines                                                                           |
| The total row is no Tab stop until it was active, and there is only one stop.                                          | `Tab` stops twice in the grid.                             | Browser, three engines                                                                           |
| An accepted edit changes the sum. An open or rejected draft does not.                                                  | The old sum stays.                                         | Browser: edit and reject                                                                         |
| Moving, typing, scrolling, a new width and a new cell error do not call `footerCell`.                                  | A long grid lags on every arrow.                           | Vue test: count the calls. Browser: scroll a row window                                          |
| Focus on a total survives a sort, an added and a removed row, and a removed column.                                    | Focus falls to the page.                                   | Browser                                                                                          |
| Removing the last row, or the last `footerCell`, moves focus from the total to the empty grid or the data cell.        | Focus falls to the page.                                   | Browser                                                                                          |
| Moving to and along a sticky total does not scroll the rows, from any scroll position.                                 | The rows jump.                                             | Browser, three engines: the guide's CSS and a row window                                         |
| The active cell and its control or editor are fully above a sticky total, and `Page Down` skips no row.                | The total covers them.                                     | Browser, three engines: the guide's CSS and a row window                                         |
| Total cells stay in line with their columns when widths and pins change, and lie above the cells under them.           | A pinned column shows through the total.                   | Browser: scroll both ways, LTR and RTL                                                           |
| Copy, cut and paste on a total or a header never read or change the remembered cell, by key, `getText` or `pasteText`. | `Ctrl+X` on a total empties an estimate out of view.       | Browser: every shortcut and an app's buttons, on a total and a header                            |
| `Shift` + click after a total selects nothing, and a drag onto a sticky total selects only rows that came into view.   | 10,000 rows are selected, and the next paste changes them. | Browser: 10,000 rows with a row window                                                           |
| The largest `aria-rowindex` equals `aria-rowcount`.                                                                    | "Row 10,002 of 10,001".                                    | Browser: the [shared cases](/plans/shared-row-virtualization#contract-evidence) with a total row |
| Server and client render the same total row.                                                                           | A hydration warning.                                       | SSR test                                                                                         |
| A grid without `footerCell` has no `<tfoot>`, and `ArrowDown` in the last row stays there.                             | An empty row after the upgrade.                            | Existing snapshots and tests                                                                     |
| "Total", the column and the sum are spoken.                                                                            | A number without a name.                                   | Manual: NVDA with Firefox and VoiceOver with Safari                                              |

**Already observed** with the prototype in Chromium, with a sticky header, a pinned column and a sticky total: the movement keys of the
table above ended where it says. `Page Down` skipped no row. Moving along the total row in the middle of the list scrolled sideways only. Focus stayed on the
total through a reversed list, and went to the empty grid when the last row was removed. Twenty moves did not call
`footerCell`. Firefox and Safari were not tried.

**With the build:** every row above except the last has its automated test. The browser cases are in
`tests/e2e/data-grid-total.spec.ts`, and those for three engines pass in all of them. The count of rows has cases of its own there, not the
shared ones. Nobody has listened to a total with a screen reader yet.

### Documentation plan {#grid-total-row-documentation}

- One of the editing examples, the budget, has a total row with a new sum after each accepted edit.
- A guide section for `footerCell`, the CSS that makes the row stick, and a spoken sum. The keyboard table gains the new rows.

### Compatibility {#grid-total-row-compatibility}

- Additive, with a minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`. A grid without a `footerCell` keeps its markup, keys and events.
- New export: the type `DataGridFooterCellContext`. `UseGhostDataGridReturn` gains one member, which only matters to code that
  builds one by hand.
- It is built after the [ranges and the row window](#grid-spreadsheet-amendment), because they change the same files. The rules for them here apply to
  whichever of them has shipped.

### Decisions {#grid-total-row-decisions}

1. **GT1: `footerCell` on the column, as in the data table.** Not chosen: a slot or a separate `totals` prop, because an app would
   learn two shapes for the same thing.
2. **GT2: the arrow keys reach the row, and `Ctrl+End` does not.** `Ctrl+End` keeps the meaning it has in a grid without a total,
   and `ArrowDown` is then one more key. Not chosen: a second Tab stop.
3. **GT3: the whole row takes part, empty cells too.** Not chosen: skipping them, because `ArrowDown` in a column without a total
   would then change the column or do nothing.
4. **GT4: a new sum is silent.** Not chosen: a live region, for the reasons [above](#grid-total-row-accessibility).
5. **GT5: a total can be copied alone, as shown, and is in no range and no file.** Not chosen: totals in a range, because the text is
   formatted for reading and would not paste back as a number.
