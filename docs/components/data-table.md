# GhostDataTable

`GhostDataTable` adds sorting, filtering, pagination, row selection, and
expandable detail rows to a native [table](./table.md). For a styled table,
import it and its preset renderer from `@ghostvue/themes`. You own the row data
and fetching. The table owns the interaction state and accessible markup.

Teams that bring their own design system can compose the same behavior from
`@ghostvue/vue`; see [Advanced: headless composition](#advanced-headless-composition).
For a complete billing workflow with filters, a drawer, and toasts, open the
[Billing & Invoices showcase](../examples/billing.md).

The phase-one architecture is recorded in
[ADR 0014](../adr/0014-datatable-phase-one-architecture.md). The full contract
is the [GhostDataTable specification](/specs/data-table).

## Prerequisites

`GhostDataTable` builds on these components. Read their pages for the parts
you compose:

- [`GhostTable`](./table.md) for the native table, its parts, and
  `contain-horizontal` scrolling.
- [`GhostPagination`](./pagination.md) for the pager.
- [`GhostCheckbox`](./checkbox.md) for row and select-all checkboxes.
- [`GhostInput`](./input.md) for search and filter fields.
- [`GhostEmptyState`](./empty-state.md) for the no-results row.

Every table needs its rows in `data`, its column definitions in `columns`, and
a `getRowId` function. The row id keys selection, expansion, and stable
rendering, and there is no index fallback. The library never clones,
deep-watches, or mutates your rows.

## Review invoices

<GhostExample id="data-table/themed-invoices" />

The example imports every component from `@ghostvue/themes`. It opens on
page 1 with the two past-due invoices selected, so the bulk action bar offers
**Mark paid** straight away, and the first past-due invoice expanded to show its
detail row. Try it:

- **Search.** Type a customer, invoice number, or status. When nothing
  matches, the empty state keeps the header row and the footer offers **Clear
  search**, which restores the rows and returns focus to the field.
- **Sort.** Focus a column heading's sort button and press `Enter` or `Space`
  to cycle ascending, descending, and unsorted. Amounts sort as numbers and due
  dates as ISO dates, while cells show formatted currency and dates.
- **Act on a selection.** **Mark paid** updates the selected unpaid invoices,
  marks the table busy with `loading` while the save runs, then deselects the
  invoices it saved. Rows you select during the save stay selected. The
  footer's polite status reports the result.
- **Open a detail.** Each row's expand button shows a detail row with its own
  actions.

`defineDataTableColumns<Invoice>()` builds typed columns. Each column's
`accessorKey` is checked against the row type and sets the column's value
type, so renaming a row field breaks the column at compile time. Pass the same
column array to the renderer, and the cell slot named after each column id
receives a typed value. In the example, the amount cell formats its value as
currency because the compiler knows it is a number. A cell slot wins over the
column's cell renderer, which wins over the plain value.

The themed table offers a compact size, a bordered card surface, and sticky
column headings that pin to the nearest scroll container, each set by a prop in
the table below. Both renderers can also
keep a wide table inside a named horizontal scroll region. The example names
its region "Invoice table", so on a phone the table scrolls inside that region
instead of the page.

The preset renders a labelled global search field, a selection column with a
select-all checkbox, an expansion column with labelled expand buttons and
detail rows, sort buttons, and an empty-state row when nothing matches. Its
props name the empty state, the search field, the selection and expansion
column headers, and each selection and expand control, so every label can be
localized. Its slots
replace a column's cells, the detail row, the toolbar, or the search field.
The example replaces the search field to keep a ref to it, so **Clear search**
can focus it. Disabled and loading state come from the parent table. The
[preset API](#preset-api) lists each prop and slot.

<!-- @generated docs-api:themes/ghost-data-table begin -->

<!-- Source: packages/themes/manifests/ghost-data-table.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostDataTable` API, which it forwards:

| Prop           | Type                | Default   | Description                                                              |
| -------------- | ------------------- | --------- | ------------------------------------------------------------------------ |
| `size`         | `'sm' \| 'md'`      | `"md"`    | Cell and control density.                                                |
| `variant`      | `'plain' \| 'card'` | `"plain"` | Container surface.                                                       |
| `stickyHeader` | `boolean`           | `false`   | Pins column headings to the block start of the nearest scroll container. |

<!-- @generated docs-api:themes/ghost-data-table end -->

### Preset layout slots

Use `layoutSlots` to opt in to individual regions on either preset. For
example, `:layout-slots="['bulkActions', 'footer']"` reserves those two names
for layout on that preset. Column slots keep their existing names and cell
props by default. When a column shares an enabled name, customize its cells
with the column's `cell` renderer.

The preset has two kinds of toolbar slot. `#toolbar` is always on and renders
before the search field and the table. `#toolbarStart` and `#toolbarEnd` render
only when their names are listed in `layoutSlots`. Without the opt-in, a
`<template #toolbarEnd>` is read as the cell slot of a column with the id
`toolbarEnd`, so nothing appears. `vue-tsc` reports it, because the slot gets
cell props until the name is enabled. The opt-in keeps a column id such as
`footer` from ever colliding with a layout region.

```vue
<template>
  <!-- invoices, columns, and exportRows come from your own script setup. -->
  <GhostDataTable
    :data="invoices"
    :columns="columns"
    :get-row-id="(row) => row.id"
    aria-label="Invoices"
  >
    <GhostDataTablePreset :columns="columns" :layout-slots="['toolbarEnd']">
      <template #toolbarEnd>
        <GhostButton @click="exportRows">Export</GhostButton>
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
</template>
```

- `#toolbarStart` and `#toolbarEnd` put controls on either side of the search
  field. The field remains its own keyboard stop.
- `#bulkActions="{ selectedRowIds, selectedCount, clearSelection }"` appears
  while rows are selected. The count includes selections on other manual
  pages. Clearing the selection from inside the bar returns focus to the
  select-all checkbox when available. With
  [query-wide selection](#select-all-matching) the bar also gets `selection`,
  `excludedCount`, `selectedCountKind`, `canSelectAllMatching`, and
  `selectAllMatching`, and it stays open for any `query` selection. Keep one
  mounted button whose label switches between the opt-in and **Clear
  selection** so focus never moves; if the focused opt-in unmounts instead,
  focus moves to the first control in the bar.
  For a bar that stays in view, or for a table without the preset, use
  [`GhostFloatingActionBar`](./floating-action-bar.md).
- `#footer="{ pagination, pageCount, rowCount, setPageIndex }"` can host a
  pager or query-wide row count. `pagination.pageIndex` is 1-based, so the
  first page is `1`. `setPageIndex` uses the root's normal pagination write
  and emits one request in manual pagination.
- `#emptyDescription` and `#emptyActions` fill the description and actions
  of the empty-state row while no rows render. The title still comes from
  `emptyTitle` at `emptyHeadingLevel`, so the row keeps one heading. Both
  render inside the row's single full-width cell, so a button there is an
  ordinary Tab stop after the column headers.
- `#expandIndicator="{ expanded }"` replaces the `▸` / `▾` glyph (or, in the
  themed preset, the painted chevron) inside each row's expand button.
  `expanded` changes with the button's `aria-expanded`. The preset wraps the
  artwork in an `aria-hidden` `data-part="expand-indicator"` span, so the
  button keeps its `rowExpansionLabel` name. Without the opt-in, a column with
  the id `expandIndicator` keeps its cell slot.

## Replace the expand mark {#expand-indicator}

<GhostExample id="data-table/expand-indicator" />

The themed preset paints a chevron in each expand button. It points to the
inline end while the row is collapsed and down once it expands. This example
lists `expandIndicator` in `layoutSlots` and draws a plus/minus instead:

```vue
<GhostDataTablePreset :columns="columns" :layout-slots="['expandIndicator']">
  <template #expandIndicator="{ expanded }">
    <svg viewBox="0 0 16 16" focusable="false">
      <path d="M3 8h10" />
      <path v-if="!expanded" d="M8 3v10" />
    </svg>
  </template>
</GhostDataTablePreset>
```

The artwork is decorative. The button's name still comes from
`rowExpansionLabel`, and `aria-expanded` still carries the state. Paint the
artwork in `currentColor` so it follows the button's text, disabled, and
forced-colors colors.

## Clear filters from the empty state {#empty-state-actions}

<GhostExample id="data-table/empty-clear-filters" />

The example lists `toolbarEnd`, `emptyDescription`, and `emptyActions` in
`layoutSlots`; without that opt-in those templates would not render (see
[Preset layout slots](#preset-layout-slots)). It opens on a search for **Lumen** with **Past due only**
checked, which matches nothing, so the empty row names the active filters and
offers **Clear filters**. Pressing it empties the search, unchecks the status
filter, and brings every invoice back.

The button lives in the empty row, so it unmounts as soon as rows return.
The click handler waits for the next render and moves focus to the search
field instead of leaving it on the page. Keep a ref to the field through the
`#search` slot, as the example does, or focus another control that stays
mounted.

## Filter by issue date {#date-range-filter}

<GhostExample id="data-table/toolbar-date-range" />

The example turns on the `toolbarEnd` layout slot and puts two labelled
`GhostDatePicker` fields, **Issued from** and **Issued to**, in
`#toolbarEnd`, with **Apply** and **Clear dates**. The preset's search field is
off (`:show-global-filter="false"`), so the date range is the only filter. Try
it:

- **Inclusive range.** Enter Nov 14, 2026 to Nov 24, 2026 and press
  **Apply**. Both bounds match, so the two invoices issued on Nov 14 and the
  one issued on Nov 24 stay. The same date in both fields keeps that day only.
- **Open-ended range.** Leave one field empty. A start date alone keeps
  invoices issued on or after it; an end date alone keeps those issued on or
  before it.
- **Clear.** Empty both fields and press **Apply**, or press **Clear dates**.
  Every invoice comes back. A start after the end disables **Apply** and says
  why, instead of applying a range that matches nothing.

The pieces split ownership as follows:

- **You pass every row.** `data` is the complete invoice list. The table
  filters it locally, so never slice rows yourself to apply a range.
- **The controls own the drafts.** Each picker's `v-model` holds an
  unapplied date. Typing or picking a date changes nothing in the table until
  **Apply**.
- **The column owns the match.** The issue-date column's `filterFn` receives
  the committed value and replaces the default text matcher for that column.
  The example commits `{ from, to }` as ISO dates, with `null` for an open
  bound, and compares them as strings, which sorts calendar days in order.
- **The root commits.** **Apply** calls `setColumnFilter('issued', value)` on
  the table's [template ref](#template-ref), which updates its column filters.
  With manual filtering, that change also emits `stateChange`; this example
  filters locally, so no request is made. When both bounds are empty it
  commits `undefined`, which removes the filter.

The footer's polite status reads the applied range from the table's column
filters model, so it announces each applied range, not every draft edit. With
manual filtering, the same filter entry reaches your server in the
`stateChange` query, and the server applies the range instead of `filterFn`.

## Filter from a column header {#header-filter}

<GhostExample id="data-table/header-date-range" />

With several filters, a toolbar turns into a form whose fields people have to
match to columns. A filter button in the header sits where they are looking.
Press the button beside **Issued**, choose a range and press **Apply**. Focus
goes back to the button, and its name now says which range is on.

`header-controls` lists the columns that get a control, and `#headerControl`
renders it, beside the label or sort button:

```vue
<GhostDataTablePreset :columns="columns" :header-controls="['issued']">
  <template #headerControl="{ columnId, label, disabled }">
    <InvoiceFilter
      :column-id="columnId"
      :label="`Filter ${label}`"
      :disabled="disabled"
    />
  </template>
</GhostDataTablePreset>
```

- **Commit through the root.** Call `setColumnFilter` on the table's
  [template ref](#template-ref), as in the [toolbar example](#date-range-filter).
  Filtering never changes the sort, and using the control never sorts.
- **Name the control after the column.** Build its name from `label`, and add
  the active filter: "Filter Issued, Nov 14, 2026 to Nov 24, 2026". The table gives
  the header cell the plain label as its name, so a screen reader does not repeat the
  filter with every cell of the column.
- **Use one button that opens a popover.** Each control is a Tab stop between
  the sort button and the next column. Give `GhostPopoverContent` the `portal`
  prop, or a table that scrolls sideways cuts it off.
- **Follow `disabled`.** It is `true` while the table is disabled.
- **The name is reserved.** Once `header-controls` lists a column, `#headerControl` is no
  longer the cell slot of a column with the id `headerControl`. That column then renders
  through its `cell` function. Without the prop, nothing changes.

In a [manual composition](#full-composition-b) you write the `<th>` yourself.
Keep `aria-sort` on it, put the control beside the sort button and not inside it, and
set `aria-label` on the `<th>` to the column's label.

## Filter by values with counts {#filter-choices}

<GhostExample id="data-table/header-filter-choices" />

Open the filter beside **Status**: each choice says how many rows it has. Pick **Paid**, and
the filter beside **Region** lists only regions with paid invoices.

`getDataTableFilterChoices` from [`@ghostvue/core/table`](../tooling/core.md#table-filter-choices)
reads the values of one column from your data and counts them. It counts the rows that all
_other_ filters leave, because a column that counted its own filter would lose every choice
but the picked one:

```ts
const choices = computed(() =>
  getDataTableFilterChoices(invoices, columns, 'status', {
    columnFilters: columnFilters.value,
    globalFilter: search.value,
  }),
)
// { values: [{ value: 'Open', count: 2 }, …], missing: 1 }
```

- **Compare whole values.** The table's own filter finds text inside a value, so "Paid" also
  matches "Unpaid". Give the column a `filterFn` like the one in the example, or the count
  and the table disagree.
- **`missing` counts the rows without a value.** The example shows them as
  **No status**. Use a value of your own for that choice.
- **Keep a picked choice listed**, even when another filter leaves no row with it. Otherwise nobody can
  turn it off. The example adds it with 0 rows.
- **Read it only while the filter is open.** A `computed` that only the popover's content uses
  does not run while the popover is closed.
- **Say the count in the name**, such as "Paid, 48 rows". The number beside the label
  is then hidden from screen readers.
- **Group values with an accessor.** Dates count as one value only when they are the same
  moment. A column of months needs an accessor that returns the month.
- **For a range**, `range` holds the smallest and the largest number.
- **With server data**, the browser knows one page. Let the server count, with the same
  function if it has the rows.

The filter itself is yours. See [Filter from a column header](#header-filter) for its
name, its Tab stop and `portal`.

## Paginate long lists {#pagination}

The first example already pages through its footer slot. `pageIndex` is
1-based: the first page is `1`, like [`GhostPagination`](./pagination.md), and
unlike the 0-based page index in TanStack Table. Bind the pager to the
pagination state, page count, and page setter that the footer slot provides,
not to the length of your own rows. The pager then follows the filtered count
(or the server's row count) and shows page 1 of 1 when nothing matches.

When the page count shrinks, the root clamps the page index to the last page. A
local filter keeps the current page and clamps; it does not jump to page 1.
For a pager outside a renderer, see
[Pagination in a manual composition](#manual-pagination).

To show every matching row at once, set `:enable-pagination="false"` on a
local table. The root then renders the whole filtered and sorted set as one
page, reports page 1 of 1, and ignores the `pagination` v-model, so leave the
pager out. Turning pagination back on returns to the stored page. A server
table (`manual-pagination`) ignores the option, because `data` is already one
server page. Rendering thousands of rows is slow; for a large set, wrap the
table in a viewport as shown in [Scroll a large data set](#large-data-sets).

## Scroll a large data set {#large-data-sets}

<GhostExample id="data-table/virtual-ledger" />

Pagination stays the default and is the better choice for tables that
screen-reader users read row by row. When users need one scrolling list (an
audit log, a ledger, a server page of a few thousand rows), put the table in a
`GhostDataTableViewport`. The viewport becomes the table's vertical scroll
container and mounts only the rows near the visible area plus a small
`overscan`. Spacer rows keep the full scroll height, so the scrollbar and
`End` reach the true end. Sorting, filtering, selection, and expansion still
work on the whole set; selecting all 10,000 rows mounts none of them.

```vue
<GhostDataTable
  :data="ledger"
  :columns="columns"
  :get-row-id="(row) => row.id"
  :enable-pagination="false"
  aria-label="Ledger entries"
>
  <GhostDataTableViewport :row-height="40" style="block-size: 32rem">
    <GhostDataTableTable :columns="columns" />
  </GhostDataTableViewport>
</GhostDataTable>
```

- **Bounded size.** Give the viewport a `block-size`, a `max-block-size`, or
  a bounded flex or grid track. A viewport that grows to fit its content
  mounts every row and logs a development warning.
- **Row CSS.** In the default `'fixed'` mode every data row must be exactly
  `rowHeight` CSS pixels: set `block-size` on rows and keep text from
  wrapping. Use `table-layout: fixed` with explicit column widths, so column
  widths do not change as different rows mount, and leave no space between
  rows (`border-collapse: collapse`). Content that can wrap needs
  `row-height-mode="measured"`: rows are measured after they mount, cached by
  row id, and rows above the view are corrected without moving what you see.
  Detail rows are always measured. Prefer immutable row updates in measured
  mode.
- **What scrolls.** The header scrolls with the body. For a sticky header,
  set `th { position: sticky; inset-block-start: 0 }` and give the viewport
  `scroll-padding-block-start` equal to the header height, so a focused row
  never hides under it. Keep search fields, toolbars, live regions, and pagers
  outside the viewport.
- **Manual compositions.** Render `virtualItems` from the viewport's slot
  instead of `rows`, bind `headerRowProps` on the header row and
  `tableRootProps` on `GhostTable`, and render each spacer item as
  `<GhostTableRow v-bind="item.spacerProps"><GhostTableCell :colspan="…" /></GhostTableRow>`.
  Take these from the viewport's slot, not the root's: only the viewport's
  values are windowed on the server and in the first client render. A table
  with a `<tfoot>` passes `footer-row-count` and binds `getFooterRowProps(k)`
  on each footer row.
- **Position summary.** The root's `virtualRange` (`visibleStart`,
  `visibleEnd`) and `rowCount` drive a visible "Rows 41–60 of 10,000"
  summary outside the viewport.
- **Scroll position.** A new sort, filter, or page starts at the first row; a
  `data` refresh for the same query, expansion, and selection keep the
  position. The viewport ref exposes `scrollToRow(rowId, { align })`,
  `scrollToOffset(px)`, `getScrollOffset()`, and the current `range` for
  restoring a position yourself: save the offset in fixed mode, or a row id in
  measured mode.
- **Server pages.** With `manual-pagination`, the viewport windows the loaded
  page only and never fetches.
- **One scroll container.** The viewport scrolls both axes, so leave
  `containHorizontal` off on the table inside it. A nested `GhostTable` scroll
  container adds a second scroll region and Tab stop and logs a development
  warning.
- **Horizontal writing mode only.** Virtualization windows the vertical axis.
  A viewport with a vertical `writing-mode` (`vertical-rl`, `vertical-lr`,
  `sideways-*`) is not supported and logs a development warning.

### Keyboard and screen readers {#large-data-sets-a11y}

<GhostExample id="data-table/virtual-audit-log" />

The table stays a native `<table>` with native `Tab` order. The viewport is a
named, focusable region (`role="region"`, `tabindex="0"`) so keyboard users
can scroll it, and it is the first stop of the table. `Tab` and `Shift+Tab`
visit every control in display order, as if every row were mounted: when the
next control is in a row that is not mounted, the viewport mounts the row and
focuses the control. `Shift+Tab` from the control after the table enters at
the last control, not at a mounted row in the middle. A focused row stays
mounted while it scrolls out of view, so focus is never lost; if the row
leaves the set (a filter, a new page), focus moves to the viewport.

When only some rows have controls, pass `row-has-tabbable`: a cheap, pure
function that says whether a row renders a control with an effective
`tabindex` of `0` right now. With it, `Tab` jumps straight to the next row
with a control. Without it, the viewport mounts unmounted rows to look, up to
`tab-search-limit` empty rows per press; a longer run takes another press, and
rows it found empty are remembered. Call `invalidateTabbableCache(rowIds?)`
on the viewport ref when a row starts or stops rendering a control for a
reason other than a change to `data`, the columns, or expansion. Do not use a
positive `tabindex` inside the viewport.

The table reports every row's position with `aria-rowcount` on the table and
`aria-rowindex` on each mounted row, counting the header, open detail rows,
and footer rows. Screen readers that support them announce "row 1,042 of
10,001". Browse mode reads the DOM, so it reaches mounted rows only and
leaves the table after the last one; the viewport makes no live
announcements while scrolling. Offer search and filters so users can narrow a
large set, and keep the position summary visible. Unmounted rows are not
printed or found by the browser's find in page.

### Virtualize the preset {#large-data-sets-preset}

<GhostExample id="data-table/themed-virtual-invoices" />

Scroll down, open an invoice, then choose **Back to invoices**. The list
returns to the same place with focus on the invoice you opened.

`GhostDataTablePreset` takes the same settings through its `virtualization`
prop. The preset wraps only its table in a viewport; the search field,
toolbar, live regions, and footer stay outside the scroll region. Give the
viewport its bounded size and class through `viewportAttrs`, which accepts
`class` and `style` only. The viewport's name falls back to the root's
`aria-label`, so name the root or pass `virtualization.label`.

```vue
<GhostDataTable
  :data="invoices"
  :columns="columns"
  :get-row-id="(row) => row.id"
  :enable-pagination="false"
  aria-label="Invoices"
>
  <GhostDataTablePreset
    ref="preset"
    :columns="columns"
    :virtualization="{
      rowHeight: 40,
      viewportAttrs: { class: 'invoice-viewport', style: { blockSize: '32rem' } },
    }"
  />
</GhostDataTable>
```

#### With a theme {#large-data-sets-preset-themed}

The themed preset takes the same `virtualization` prop and brings the row and
table CSS, so you set only the height of the viewport:

- **Fixed rows** are exactly `rowHeight` tall in both sizes, with one line of
  text and an ellipsis when it does not fit. `rowHeight` must be larger than the
  tallest control in a row: more than 36 px for the selection checkbox (40 px in
  the `spacious` density), and more than 44 px where touch is the main pointer. A
  development warning names a row that does not fit.
- **Measured rows** (`rowHeightMode: 'measured'`) wrap their text and keep the
  padding of the table's size.
- **`stickyHeader`** on the root pins the headings inside the viewport and
  keeps a revealed or focused row below them, also when a heading wraps.
- **Column widths** are yours. The table layout is fixed, so set a width on the
  header cell, which carries its column's id. The width stays with the column
  when it moves. On a phone, give the table a `min-inline-size` and the viewport
  scrolls sideways:

```css
.invoices :deep(th[data-column-id='amount']) {
  inline-size: 7rem;
}
.invoices :deep(.invoice-viewport table) {
  min-inline-size: 40rem;
}
```

A table you compose yourself in a `GhostDataTableViewport` keeps its own CSS.

#### Without a theme {#large-data-sets-preset-headless}

<GhostExample id="data-table/virtual-preset-invoices" />

With `@ghostvue/vue` alone, the row and table CSS rules above still apply. For a
sticky header, the preset sets `--ghost-data-table-header-height` on the
viewport and keeps it current. Use it as the viewport's
`scroll-padding-block-start`.

#### Return to a row {#large-data-sets-preset-return}

The ref of the preset, with or without a theme, exposes `scrollToRow`,
`scrollToOffset`, `getScrollOffset`, and `invalidateTabbableCache`, which call
the viewport's members. Use them to restore the position when a user comes back
to the list. The table does not move focus itself: focus your own control in the
row after `await nextTick()`, or the scroll region when `scrollToRow` returns
`false` because the row is gone.

- **Fixed rows.** Save `getScrollOffset()` before leaving, for example in the
  router's history state, and call `scrollToOffset(saved)` once the preset
  ref is set again. The full scroll range exists from the first render, so
  the offset lands exactly.
- **Measured rows.** A remounted viewport has no measured heights yet, so an
  offset lands near the saved row rather than on it. Save the first visible
  row's id and call `scrollToRow(id, { align: 'start' })` instead.
- **Without `virtualization`** the preset has no scroll container: the page
  scrolls it. `getScrollOffset()` returns `0`, `scrollToRow()` returns
  `false`, and the others do nothing; none of them scrolls the page. A
  development warning flags the first such call.
- Turning `virtualization` off and on mounts a new viewport at the top; the
  preset never carries an offset across the change.

### Virtualize a layout without the root {#large-data-sets-standalone}

Tables built on `useGhostDataTable` without `GhostDataTable` use
`useGhostDataTableVirtualizer(table, options)`. It runs the same viewport, so
windowing, Tab order across unmounted rows, and reverse entry behave the same.
Pass the same `columns` you gave `useGhostDataTable`: replacing that array is
how the virtualizer learns that rows may wrap differently, so replace it
rather than editing it in place.

```vue
<script setup lang="ts">
const table = useGhostDataTable({
  data,
  columns,
  getRowId,
  enablePagination: false,
})
const {
  viewportProps,
  setViewportElement,
  focusCatcherProps,
  virtualItems,
  headerRowProps,
  rowCountProps,
  getRowVirtualProps,
} = useGhostDataTableVirtualizer(table, {
  columns,
  rowHeight: 40,
  label: 'Ledger entries',
})
</script>

<template>
  <div
    :ref="setViewportElement"
    v-bind="viewportProps"
    style="block-size: 32rem"
  >
    <table v-bind="rowCountProps">
      <thead>
        <tr v-bind="headerRowProps">
          <!-- headers -->
        </tr>
      </thead>
      <tbody>
        <template v-for="item in virtualItems" :key="item.key">
          <tr v-if="item.type === 'spacer'" v-bind="item.spacerProps">
            <td :colspan="columns.length" />
          </tr>
          <tr v-else v-bind="getRowVirtualProps(item.row.rowId)">
            <!-- cells -->
          </tr>
        </template>
      </tbody>
    </table>
    <span v-bind="focusCatcherProps" />
  </div>
</template>
```

- Bind `viewportProps` and `setViewportElement` on the scroll element. The
  props carry the region role, `tabindex`, name, and the scroll, focus, and
  key listeners.
- Render `<span v-bind="focusCatcherProps" />` as the scroll element's last
  child, after the table. `Shift+Tab` from after the table needs it; a
  missing or misplaced catcher logs a development warning.
- Bind `getDetailRowVirtualProps(rowId)` on an open detail row, and
  `getFooterRowProps(k)` on footer rows with `footerRowCount`.
- The scroll members are returned directly: `scrollToRow`, `scrollToOffset`,
  `getScrollOffset`, and `invalidateTabbableCache`.

## Load rows from a server {#server-data}

Turn on manual sorting, filtering, and pagination for each kind of work the
server does. Pass one page of rows as the data and the query-wide total as the
row count. The root then emits one `stateChange` event per user action,
carrying the full query: a server filter on page 4 emits a single event that
also resets the page index to 1. Fetch from the event's `query` only.

Guard every response with `useGhostDataTableServerRequest()`:

```ts
const request = useGhostDataTableServerRequest()

async function onStateChange({
  requestId,
  query,
}: DataTableStateChangePayload) {
  request.begin(requestId) // before any await
  loading.value = true
  try {
    const page = await fetchInvoices(query)
    if (!request.isLatest(requestId)) return
    data.value = page.rows
    rowCount.value = page.total
  } finally {
    if (request.isLatest(requestId)) loading.value = false
  }
}
```

A stale response, or a stale `finally`, then cannot overwrite a newer one.
Calling `retry()` on the template ref re-emits the current query with a fresh
request id. The headless [server example](#server-data-with-url-state) also
syncs the query to the URL: it reads the query string on load, pushes one
history entry per committed query, and refetches after Back without letting
the pending response apply. It uses the browser's history API, so it needs no
router; with Vue Router, swap the small URL adapter for the route query and
`router.push`.

If the server keeps its rows in memory, it can answer the query with the
table's own rules, with [`@ghostvue/core/table`](../tooling/core.md#table).

## Select every matching row {#select-all-matching}

<GhostExample id="data-table/select-all-matching" />

A server table can let the operator select a page, extend the selection to
every row that matches the current filters, and then uncheck rows on any
page, without the app downloading 2,300 ids. Set `enableQuerySelection` on a
root with `manualPagination` and `manualFiltering`, and bind
`v-model:selection`. Once the visible page is fully selected and the server
reports more matches, `canSelectAllMatching` is `true` and
`selectAllMatching()` replaces the selection with a description of it:

```ts
type DataTableSelection =
  | { mode: 'ids'; ids: readonly DataTableRowId[] }
  | {
      mode: 'query'
      // Frozen snapshot of the active column filters and the global filter.
      query: DataTableSelectionQuery
      // Rows the operator unchecked afterwards, in order.
      excludedIds: readonly DataTableRowId[]
      // `rowCount` and `rowCountExact` when the operator opted in.
      matchCount: number
      matchCountExact: boolean
      // Opaque correlation id from `selectAllMatching({ queryKey })`.
      queryKey?: string
    }
```

Branch on `mode` when you send it. The server resolves `filter` minus
`excludeIds`, authorizes the action, and runs it; the table never resolves,
authorizes, or runs anything. Use the counts only as a drift check.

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
        }
  const response = await fetch('/api/invoices/mark-sent', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    actionError.value = await describeRejection(response) // selection kept
    return
  }
  // Keep a selection the operator changed while the request ran.
  if (JSON.stringify(currentSelection.value) === JSON.stringify(selection)) {
    table.value?.resetRowSelection()
  }
}
```

`currentSelection` is the ref bound to `v-model:selection`.

- **While a filter loads.** After a filter change, `canSelectAllMatching` stays
  `false` until `data` or `rowCount` changes, because the rows and the total
  on screen still belong to the previous filter. A failed request changes
  neither, so the opt-in stays off until a retry succeeds. Set `data` and
  `rowCount` together when the response arrives.
- **Rejected actions.** Leave the selection as it is so the operator can
  exclude rows or narrow the filter, and show the reason in your own UI. The
  example rejects marking disputed invoices.
- **Counts.** `selectedCount` is `rowCount - excludedIds.length` in `query`
  mode. Membership is resolved live, so once a row is excluded the count is
  a lower bound: `selectedCountKind` is `'atLeast'` ("At least 2,298
  selected"). With `rowCountExact: false` (a server estimate) it is
  `'estimate'` ("About 2,300 selected"), and a `pageCount` override is
  ignored.
- **What clears it.** Paging, sorting, a new page of data, and `retry()` keep
  the selection. A filter committed through the table clears it and
  announces "Selection cleared because the filter changed." A `columnFilters`
  or `globalFilter` prop change (URL restore, Back) clears it silently. The
  table also compares the filters before every `stateChange`, so a filter
  object edited in place clears the selection before the request goes out.
- **Select-all checkbox.** In `query` mode it still acts on the visible rows
  only: unchecking it excludes them. **Clear selection** clears everything.
- **`selectedRowIds`.** While `enableQuerySelection` is on, `selection` is the
  source of truth. `selectedRowIds` is a read-only projection: the ids in
  `ids` mode and `[]` in `query` mode, so an older bulk action that reads it
  acts on nothing rather than on one page. A bound `selectedRowIds` is
  ignored with a development warning.
- **Filter values.** The snapshot keeps strings, finite numbers, booleans,
  `null`, arrays, and plain objects, and stores a `Date` as its ISO string.
  Other values, and row ids that are `NaN` or infinite, make
  `canSelectAllMatching` `false` with a development warning.
- **Announcements.** `GhostDataTablePreset` and `GhostDataTableTable` render
  a polite live region after the table. It speaks after a page becomes fully
  selected ("10 rows selected. All 2,300 matching rows can be selected."),
  after the opt-in, after **Clear selection**, and after a filter change.
  Localize it with `selectionAnnouncementLabel`.

## Select a range of rows {#range-selection}

Turn on `enableRangeSelection` on `GhostDataTablePreset`, next to
`enableRowSelection` on the root, and people can change many neighboring rows at
once. The [example above](#select-all-matching) has it on:

```vue
<GhostDataTable
  v-model:selected-row-ids="selected"
  :data="invoices"
  :columns="columns"
  enable-row-selection
>
  <GhostDataTablePreset :columns="columns" enable-range-selection />
</GhostDataTable>
```

`Shift`+click a row checkbox, or press `Shift+Space` on it. Every row from the
last one toggled to this one takes the new state, so the same gesture on a
selected row clears a range. The table never shows that this works, so say it
near the table, as the example does. Touch screens have no `Shift`: there, each
checkbox and select-all still reach every row.

- **Which rows.** The range follows the rows as they are shown now, after
  sorting, filtering and paging. In a virtualized table it includes the rows in
  between that are not mounted. Rows on other pages or hidden by a filter never
  change.
- **Where it starts.** After a filter, a page change, a removed row or **Clear
  selection** there is no start, so `Shift` changes one row, and that row starts
  the next range.
- **Events.** One range is one `update:selectedRowIds` or `update:selection`.
  Ids outside it stay. After `selectAllMatching()`, a range adds to or removes
  from `excludedIds`.
- **Announcements.** A polite live region says how many rows changed: "3 more
  rows selected" or "3 rows cleared". Localize it with
  `:messages="{ rangeSelected: (count, selected) => … }"`, or for the whole
  application with `dataTablePreset` in the [config
  provider](./config-provider.md#messages).

In your own composition, pass `{ range: true }` yourself. Read `Shift` from the
`Space` keydown when there is one, because the click comes on keyup, when `Shift`
may already be up:

```ts
row.toggleSelected(checked, { range: shiftHeld })
```

### Rows that must stay unselected {#range-selection-locked-rows}

The table has no lock for single rows, and a range includes every row between its
ends, as select-all does. Until there is one, leave those ids out of the
selection you store:

```ts
const selected = ref<DataTableRowId[]>([])
const selectable = computed({
  get: () => selected.value,
  set: (ids) => {
    selected.value = ids.filter((id) => !lockedIds.has(id))
  },
})
```

Bind `v-model:selected-row-ids="selectable"`. This has limits:

- The select-all checkbox never reads as fully selected while a locked row is in
  its set, so it cannot clear. Add your own **Clear selection** button.
- The locked row's checkbox still looks usable and unchecks itself again. Show
  the reason in the row.
- It does not work with `enableQuerySelection`, which ignores `selectedRowIds`.

## Export rows to CSV {#csv-export}

<GhostExample id="data-table/csv-export" />

CSV export is a recipe, not a DataTable feature: the table has no export prop
or button, and every input an export needs is already app state. The example
offers two actions in the preset's `#toolbarEnd` slot, which stays mounted
(`#bulkActions` unmounts while nothing is selected):

- **Export filtered (240)** asks the server for every record that matches
  the committed `columnFilters` and `globalFilter`, across all pages.
- **Export selected (4)** sends the selection. Branch on `selection.mode` as
  the [bulk action](#select-all-matching) does: `ids` mode sends the ids,
  wherever they are in the table's pages, and `query` mode sends the frozen
  filter, the excluded ids and the counts. The label uses the table's live
  `selectedCount` and `selectedCountKind` ("at least 238", "about 2,300").

Both requests send the table's committed `sorting`, so the file has the order
the reader sees when paging. The server always resolves the records, even
when every selected row is on the current page, and the browser builds the
file from the response with the same column definitions the table uses:

```ts
const body =
  selection.mode === 'ids'
    ? { scope: 'selected', ids: selection.ids, sorting }
    : {
        scope: 'selected',
        filter: selection.query,
        excludeIds: selection.excludedIds,
        expectedCount: selection.matchCount,
        expectedCountExact: selection.matchCountExact,
        sorting,
      }
const response = await exportIssues(body) // your API
status.value = exportStatusText(body, response)
if (response.ok) {
  download('issues-selected.csv', toCsv(response.records, fileColumns))
}
```

- **Columns.** `csvColumns(columns, rendered, options)` takes the root
  columns and the same array you pass to the renderer's `columns` prop, so the
  file holds the visible data columns in their current order. Columns with no
  accessor, such as an Actions column, are left out unless an export option
  gives them `text`.
- **Cells.** A cell holds the raw accessor value, not the formatted screen
  text, so a spreadsheet can sort and sum it. Objects throw; give such a
  column a `text` option.
- **Format.** Fields are quoted only when they contain a comma, a quote or a
  line break. Every record ends in CRLF, and the download is UTF-8 with a
  byte order mark. Text that starts with `=`, `+`, `-`, `@` or a control
  character gets a leading `'`, so a spreadsheet does not run it as a
  formula.
- **Results.** A polite status line reports each export. A selected record
  that no longer exists is left out and counted ("Exported 3 of 4 selected
  records. 1 is no longer available."); try **Delete issue 58 on the
  server** in the example. A refused export writes no file.

The [CSV export note](/plans/csv-export#scope) is the full contract: the
[column rules](/plans/csv-export#columns),
[cell text](/plans/csv-export#cell-text),
[file format](/plans/csv-export#format),
[requests](/plans/csv-export#requests), and the
[worked examples](/plans/csv-export#worked-examples) the example's tests
compare byte for byte. The serializer is example code, not a package export:
copy `csvColumns`, `toCsv` and `exportStatusText` from the example's source.

### Export a table with local data {#export-local-data}

When the browser has every row, no request is needed. `getPrePaginationRowModel()` on the
table's [template ref](#template-ref) gives the rows that match the filters, on all pages and in
the order that the table shows. Use it with the functions from the example above:

```ts
function exportCsv(): void {
  const rows = table.value?.getPrePaginationRowModel() ?? []
  const fileColumns = csvColumns(columns, visibleColumns.value)
  download(
    'invoices.csv',
    toCsv(
      rows.map(({ row }) => row),
      fileColumns,
    ),
  )
}
```

JSON needs no columns and no escaping. Pick the fields you want in the file, because a record can hold more
than the table shows:

```ts
function toJson(rows: readonly Invoice[]): string {
  const records = rows.map(({ id, customer, amount }) => ({
    id,
    customer,
    amount,
  }))
  return JSON.stringify(records, null, 2)
}
```

- **Only the selected rows:** keep the entries whose `rowId` is in your `selectedRowIds`. Start from
  `data` and not from `getPrePaginationRowModel()` if the file should also have selected
  rows that a filter hides.
- **`download` in the example writes CSV.** For JSON, change the type to `application/json` and leave
  out the byte order mark at the start.
- **Values that JSON does not have:** a `Date` becomes text, `undefined` is left out, and a `bigint`
  throws. Turn it into text first.
- **With server data**, these rows are one page. Ask the server, as the example does.

## Sort by several columns {#multi-sort}

<GhostExample id="data-table/multi-sort-invoices" />

Set `enable-multi-sort` on the root to sort by more than one column, for
example status first and then the largest amount within each status. Every
sortable column can take part. Array order is priority: `sorting[0]` is the
primary sort.

- **Add a column.** `Shift`+click, `Shift+Enter`, or `Shift+Space` on a sort
  button adds that column at the lowest priority. Repeat it to flip the column
  from ascending to descending in place, then again to remove it. The other
  columns keep their direction and rank.
- **Plain activation.** Without `Shift`, the primary column advances
  ascending to descending on its own, and from descending clears every sort. A
  secondary or unsorted column starts a new sort on its own, ascending.
- **Without a modifier key.** Touch screens have no `Shift`, and screen
  readers in browse mode send a plain click. Pass
  `:is-multi-sort-event="() => true"` so every activation adds or cycles a
  column, and render a visible **Clear sorting** button that calls
  `clearSorting()` from the default slot or template ref, as the example
  does. `isMultiSortEvent` receives the click or key event, so it can test
  another modifier instead.
- **Cap.** `max-multi-sort-col-count` limits the sorted columns. At the cap a
  new column is ignored, while sorted columns still cycle or leave.
- **Server data.** With `manualSorting`, each change emits one `stateChange`
  whose `query.sorting` lists the column ids and directions in priority order.
  In a URL, encode them as `?sort=status:asc,amount:desc`.

### Columns that mix types {#mixed-type-sort}

A column with a single type sorts by that type. When a column mixes types, the
default order groups the values by type first, so the order never depends on the
order of `data`:

| Order | Values                   | Within the group                    |
| ----- | ------------------------ | ----------------------------------- |
| 1     | `number` and `bigint`    | By value                            |
| 2     | `Date`                   | Earliest first                      |
| 3     | `string`, including `''` | In the order of the reader's locale |
| 4     | `boolean`                | `false`, then `true`                |
| 5     | Anything else            | As text                             |

Descending reverses the whole order. `null`, `undefined`, `NaN` and invalid
dates are placed by the column's `sortUndefined` instead. A number written as
text, such as `'15'`, sorts with the text. If it means a number, return a number
from the column's `accessorFn`; for any other order, pass a `sortFn`.

### Read the sort order {#sort-announcements}

Only the primary header carries `aria-sort`, because that attribute cannot
express rank. While more than one column is sorted, each sorted button gets a
description such as "Sorted descending, priority 2 of 2", and a decorative
rank badge. After each sort change a user makes, a polite live region reads
the new order, such as "Sorted by Status ascending (1), then Amount descending
(2).". Mounting, SSR, and a controlled sorting update stay silent. Both
renderers take label props to localize the description and the announcement.

A manual composition renders these pieces itself from the
[default-slot bindings](#full-composition-b): the announcement text, each
column's sort rank, and a clear action. Pass the description id to
`getSortButtonProps(columnId, { describedById })`, and render the description
and live region outside the `<table>`.

Without `enable-multi-sort`, sorting behaves exactly as before: one column,
and `Shift` makes no difference.

## Show a list on a phone {#phone-list}

<GhostExample id="data-table/phone-list" />

A table with several columns scrolls sideways on a phone. In a box narrower than
34rem, this example shows each row as a block with a label beside every value.
It changes no data and no API: CSS does the layout, so sorting, selection and
focus stay as they are when the width crosses the breakpoint.

- **Compose the parts yourself**, as in [full composition](#full-composition-b),
  so that every part can carry its role. Changing `display` on a table makes
  some browsers drop its roles, and `role="table"`, `rowgroup`, `row`,
  `columnheader` and `cell` keep them.
- **Label the values.** The visible label is `aria-hidden`, because the column
  header already names the value to a screen reader.
- **Sort without the headers.** A select and a direction button bind to the same
  `v-model:sorting`. In a wide box they are hidden, unless one of them has focus.
- **Keep the header row.** It leaves the screen, not the page, so readers still
  get the column names and can sort from them. A keyboard user who tabs into it
  sees the headings. **Select all** stays visible.

A table that only needs a few pixels more can keep scrolling in its own region
instead, with [`contain-horizontal`](./table.md).

## Let users choose columns {#choose-columns}

<GhostExample id="data-table/column-chooser" />

Open **Columns** above the table. Clear a checkbox to hide a column, and use the
buttons to move it, make it narrower or wider, or pin it to the start. You can also drag
the line at the edge of the **Customer** header. The choice is stored in the browser, so
it is still there after a reload.

Two `columns` props decide what a table does. The root's `columns` define what
can be sorted, filtered and searched. The renderer's `columns` decide what
shows, and in what order. `useGhostDataTableColumnLayout` keeps the user's
choice and returns the second list:

```ts
const saved = ref<DataTableColumnLayout>({ order: [], hidden: [] })

const { items, visibleColumns, setColumnVisible, moveColumn } =
  useGhostDataTableColumnLayout({
    columns,
    layout: saved,
    onLayoutChange: (next) => {
      saved.value = next
    },
    alwaysVisible: ['customer'],
  })
```

Pass `columns` to `GhostDataTable` as before, and `visibleColumns` to
`GhostDataTablePreset` or `GhostDataTableTable`. Typed cell slots keep working.

- **Store the layout.** It is plain JSON: two lists of column ids, and
  [widths and pins](#column-widths-and-pins) once there are any. Storage in
  the browser is not known on the server, so start with
  `{ order: [], hidden: [] }` and load the stored value after mount, as the
  example does. Check the two lists before you use them. Widths and pins that cannot be
  drawn are ignored.
- **Change your columns later.** A saved layout still fits. A column you add
  shows next to the column it follows in `columns`, and a column you remove is
  dropped.
- **Keep one column.** The last visible column cannot be hidden. If a saved
  layout hides every column, the first one shows.
- **Keep a sorted column visible.** Hiding a column does not change the sort, the
  filters or the selection, and the search field still matches hidden columns.
  Rows sorted by a hidden column would look unordered, so the example adds the
  sorted column to `alwaysVisible`. It also calls `setColumnVisible(id, true)`
  for it, so a column that was saved as hidden stays when the sort is cleared.
- **Build the chooser.** `items` lists every column with its label, whether it is
  visible, and whether it can be hidden. The example composes `GhostPopover`,
  `GhostCheckbox` and `GhostButton`. After a move, return focus to the button and
  name the new position in a `role="status"` element. Mark a button that has
  nothing left to do with `aria-disabled` instead of `disabled`, so it keeps
  focus.

A table that is [virtualized through the preset](#large-data-sets-preset)
measures its rows again when columns are hidden, shown or moved. If you put
`GhostDataTableTable` in a `GhostDataTableViewport`, call the viewport's
`invalidateTabbableCache()` after such a change, so `Tab` finds controls in a
column that was just shown.

| Option           | Type                                           | Description                                                                            |
| ---------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------- |
| `columns`        | `MaybeRefOrGetter<readonly { id, header? }[]>` | Required. The columns given to `GhostDataTable`.                                       |
| `layout`         | `MaybeRefOrGetter<DataTableColumnLayout>`      | Controlled layout.                                                                     |
| `defaultLayout`  | `MaybeRefOrGetter<DataTableColumnLayout>`      | Initial layout when `layout` is not used.                                              |
| `onLayoutChange` | `(layout: DataTableColumnLayout) => void`      | Receives a new layout, once per change.                                                |
| `alwaysVisible`  | `MaybeRefOrGetter<readonly string[]>`          | Columns that show and cannot be hidden. A saved choice returns when the id is removed. |

| Returned                        | Description                                                                                                      |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `visibleColumns`                | The columns to show, in order.                                                                                   |
| `items`                         | Every column in order: `id`, `label`, `visible`, `canHide`, `pinned`.                                            |
| `layout`                        | The stored layout, matched to the current columns.                                                               |
| `setColumnVisible(id, visible)` | Shows or hides a column. Returns `false` when nothing changes, such as for the last visible column.              |
| `moveColumn(id, toIndex)`       | Moves a column to an index of `items`, among those pinned like itself. Returns `false` when it is already there. |
| `setColumnWidths(widths)`       | Stores widths in pixels by column id.                                                                            |
| `setColumnPinned(id, side)`     | Pins a column to the `'start'` or `'end'`, or unpins it with `undefined`. Returns `false` when nothing changes.  |
| `resetLayout()`                 | Shows every column in the order of `columns`, without widths and pins.                                           |

## Resize and pin columns {#column-widths-and-pins}

The [column chooser](#choose-columns) also keeps widths and pins. Three pieces work
together: the table draws `column-widths` and `pinned-columns`, a
`GhostDataTableColumnResizer` in the header changes a width, and the layout helper
stores both.

```vue
<script setup lang="ts">
const { layout, visibleColumns, setColumnWidths, setColumnPinned } =
  useGhostDataTableColumnLayout({ columns, layout: saved, onLayoutChange })
</script>

<template>
  <GhostDataTablePreset
    :columns="visibleColumns"
    :column-widths="layout.widths"
    :pinned-columns="layout.pinned"
    :header-controls="['customer']"
    contain-horizontal
    scroll-label="Invoices table"
  >
    <template #headerControl="{ columnId, label, disabled }">
      <GhostDataTableColumnResizer
        :column-id="columnId"
        :label="`Width of ${label}`"
        :widths="layout.widths"
        :disabled="disabled"
        @update:widths="setColumnWidths"
      />
    </template>
  </GhostDataTablePreset>
</template>
```

**Widths**

- **Until the first width or pin, the browser sizes the columns.** After that, the table is
  exactly as wide as its columns together. It can be narrower than its container, and other
  columns never change to fill the space. A column without a width gets 160 pixels.
- **The first drag moves nothing else.** The handle emits the drawn width of every column.
  If your own button sets the first width, do the same. The example reads
  the header cells for that.
- **Selection and details columns** are 48 pixels wide. Set
  `--ghost-data-table-control-column-size` on the table or above it to change that.
- **Save on `resize-end`.** `update:widths` arrives with every frame of a drag, and
  `resize-end` once when it is over. `Escape` during a drag puts the old widths back, and then
  there is no `resize-end`.
- **Bind `widths`.** Without it, the handle keeps its own value, but the table shows only
  what `column-widths` says.

**Pins**

- **A pinned column stays in view** at the start or end of the element that scrolls. The
  selection and details columns stay with the first column pinned to the start.
- **The helper orders the columns.** `visibleColumns` has pinned columns at the edges. If you
  set `pinned-columns` without the helper, put them there yourself.
- **On a narrow screen, nothing is pinned.** Once pinned columns would cover more than half of
  the scrolling element, they scroll like the others until there is room again.
- **Focus stays visible.** In a table with `contain-horizontal` or `virtualization`,
  a control that gets keyboard focus scrolls out from under the pinned columns. If another element
  scrolls, set `scroll-padding-inline` on it.

**Keyboard and screen readers**

| Key                        | What it does                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `ArrowLeft` / `ArrowRight` | Moves the handle that way by `step`, 16 pixels by default. In right-to-left text `ArrowLeft` widens a column. |
| `Home` / `End`             | The smallest and the largest width, `min` and `max`.                                                          |
| `Escape`                   | During a drag, puts the old width back.                                                                       |

- **Offer another way than dragging.** Some people can point but not drag. Every table with
  handles needs buttons like **Make Customer wider** in the example.
- **Use few handles.** Each one is a Tab stop. Add them to columns with long or
  uncertain content.
- **Translate the value.** A screen reader hears "216 pixels". Replace it with
  `value-text`.

**Unstyled tables**

The theme places the handle and gives pinned cells a background. Without a theme, start
with this CSS:

```css
.invoices {
  /* Collapsed borders would scroll away from pinned cells. */
  border-collapse: separate;
  border-spacing: 0;
}

.invoices [data-pinned] {
  /* Other cells scroll below, so this must not be see-through. */
  background: Canvas;
  z-index: 1;
}

.invoices [data-header-control] {
  padding-inline-end: 24px;
  position: relative;
}

.invoices .ghost-data-table-column-resizer {
  background: linear-gradient(ButtonBorder, ButtonBorder) center / 1px 100%
    no-repeat;
  cursor: col-resize;
  inline-size: 24px;
  inset-block: 0;
  inset-inline-end: 0;
  position: absolute;
}

/* A column pinned to the end grows at its other edge. */
.invoices [data-pinned='end'] .ghost-data-table-column-resizer {
  inset-inline: 0 auto;
}

@media (pointer: coarse) {
  .invoices [data-header-control] {
    padding-inline-end: 44px;
  }

  .invoices .ghost-data-table-column-resizer {
    inline-size: 44px;
  }
}
```

Give pinned cells an opaque background for hovered and selected rows too, if you color
those. With a sticky header, its pinned cells need a higher `z-index` than both the header
and the pinned body cells.

## Nest rows below other rows {#nested-rows}

<GhostExample id="data-table/nested-invoices" />

Open a customer to see its invoices in the same columns. Sort by **Amount**, and the
invoices stay with their customer. Search for an invoice number, and its customer
opens. For a free panel below a row, use the
[detail row](#review-invoices) instead.

`useGhostDataTableSubRows` turns nested records into the flat list that the table shows.
It sorts and filters, so the table gets `manual-sorting` and `manual-filtering`:

```vue
<script setup lang="ts">
const rows = useGhostDataTableSubRows({
  data: customers,
  columns,
  getRowId: (row) => row.id,
  getSubRows: (row) => row.invoices,
  sorting,
  columnFilters,
  globalFilter: search,
})
</script>

<template>
  <GhostDataTable
    v-model:sorting="sorting"
    v-model:column-filters="columnFilters"
    v-model:global-filter="search"
    :data="rows.data.value"
    :columns="columns"
    :get-row-id="(row) => row.id"
    :enable-pagination="false"
    manual-sorting
    manual-filtering
  >
    <GhostDataTablePreset :columns="columns">
      <template #name="{ row, rowId }">
        <GhostButton
          v-if="rows.getRowInfo(rowId).hasSubRows"
          v-bind="rows.getToggleProps(rowId)"
          :aria-label="`Invoices of ${row.name}`"
          icon-only
        >
          <ChevronIcon />
        </GhostButton>
        {{ row.name }}
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
</template>
```

| Option                                     | What it is                                                                                                                                                       |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data`, `columns`, `getRowId`              | As on `GhostDataTable`. Every id in the tree is different, customers and invoices together. Take it from the record, because the index changes when a row opens. |
| `getSubRows`                               | The records below a row, or `undefined`.                                                                                                                         |
| `sorting`, `columnFilters`, `globalFilter` | The same refs that the table is bound to.                                                                                                                        |
| `openRowIds`, `onOpenRowIdsChange`         | Controls which rows are open.                                                                                                                                    |
| `defaultOpenRowIds`                        | The rows that start open when you don't control them. None by default.                                                                                           |

| Result                    | What it is                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| `data`                    | The visible rows in order, for the table.                                                   |
| `leafRows`                | Every matching record without rows below it, in an open row or not. Add these up for a sum. |
| `getRowInfo(rowId)`       | `depth`, which starts at 0, `hasSubRows` and `open`.                                        |
| `getToggleProps(rowId)`   | `type`, `aria-expanded` and `onClick` for your button.                                      |
| `setRowOpen(rowId, open)` | Opens or closes one row.                                                                    |
| `openAll()`, `closeAll()` | Opens or closes every row that has rows below it.                                           |

- **A filter keeps the rows above a match** and opens them. The other rows below a matching customer
  go away, so a customer that matches alone has no button. People can close a row until
  the filter changes. That is temporary: `onOpenRowIdsChange` is not called, and without the
  filter the rows are open as before.
- **Sums are your data.** Give customers a column value that adds up `leafRows`, as the
  example does, so that it follows the search. Set `enableColumnFilter: false` on that column.
  The search would otherwise read the sum, which depends on the search.
- **Selection is by row.** Selecting a customer does not select its invoices. Closing it keeps the
  selection inside. When you delete records, remove their ids from the selection yourself.
- **Turn pages off.** They count visible rows, so a customer's invoices could continue on
  the next page. For long lists, [virtualize the preset](#large-data-sets-preset).
- **With server pages**, the server has to return the visible rows, and this helper does not
  apply.
- **Loading rows on demand** needs a button of your own, because an empty customer has none.
  Call `setRowOpen`, then fill the rows when `onOpenRowIdsChange` reports the customer.

**Keyboard and screen readers.** The table stays a native table. `Tab` reaches the button,
`Enter` and `Space` press it, and focus stays on it.

- **Name the button after what it opens**, such as "Invoices of Lumen Works".
- **Give each row a name that makes sense alone.** A screen reader does not say how deep a row
  is.
- **Move focus before you close a row from code** while focus is inside it. Otherwise
  focus is lost with the row:

```ts
function closeCustomer(id: string): void {
  // Any control in the table's body can be inside the customer.
  if (document.activeElement?.closest('tbody')) {
    document.getElementById(`toggle-${id}`)?.focus()
  }
  rows.setRowOpen(id, false)
}
```

## Name each row {#row-headers}

Set `rowHeader: true` on the column that says which row is which, such as a
name or a customer. A screen reader then reads that cell with every other value,
so someone who moves down **Status** hears whose status it is.

```ts
const columns = [
  helper.accessorKey('customer', { header: 'Customer', rowHeader: true }),
  helper.accessorKey('status', { header: 'Status' }),
]
```

`GhostDataTablePreset` and `GhostDataTableTable` render the column's body cells
as `th` with `scope="row"`. The content, the column's place, its width and its
pin stay the same. With a theme the text is semibold. The
[column chooser](#choose-columns) names its rows by customer.

- **One column.** The first column with `rowHeader` in `columns` is used, and
  development warns about a second. While that column is hidden, the table has
  no row header.
- **In the [total row](#total-row)**, the column's cell is a row header too when
  it has a `footerCell`, so a label such as "Total" names that row.
- **Keep the name short.** A button or link in the cell, such as the toggle of
  [nested rows](#nested-rows), is read as part of the row's name.
- **Your own CSS and tests** that look for `td` do not find these cells.
- **In a table that you compose yourself**, write
  `<GhostTableHeaderCell scope="row">` for that cell. The option changes only the
  two renderers.

## Show a total row {#total-row}

A column with a `footerCell` adds a total row below the others, in
`GhostDataTablePreset` and in `GhostDataTableTable`. The [example above](#nested-rows)
has one.

```ts
const columns = [
  helper.accessorKey('customer', {
    header: 'Customer',
    footerCell: () => 'Total',
  }),
  helper.accessorKey('amount', {
    header: 'Amount',
    footerCell: ({ rows }) =>
      currency.format(rows.reduce((sum, { row }) => sum + row.amount, 0)),
  }),
]
```

- **`rows` holds every matching row on all pages**, not the page that is shown. With server
  data it holds what you passed in `data`, so show a sum from the server
  instead.
- **With [nested rows](#nested-rows)**, add up `leafRows`. `rows` holds the customers too, and
  would count their invoices twice.
- **Columns without a `footerCell`** get an empty cell, and so do selection and details.
- **The row is not data.** Nobody can select or sort it, and it is not in the row count. Without any
  row to show, it goes away.
- **It follows widths and pins**, and is always the last row of the table.

**In a virtualized table** the total row stays at the bottom of the scrolling area, and a control
that gets keyboard focus scrolls out from under it. The preset does the rest. If
you put `GhostDataTableTable` in your own `GhostDataTableViewport`, count the row there, for
the row numbers that screen readers announce:

```vue
<GhostDataTableViewport :row-height="44" :footer-row-count="1">
  <GhostDataTableTable :columns="columns" />
</GhostDataTableViewport>
```

**In another box that scrolls**, make the cells stick with your own CSS:

```css
.invoices-box {
  max-block-size: 24rem;
  overflow: auto;
  /* The height of the total row, so that focus does not stop below it. */
  scroll-padding-block-end: 3rem;
}

.invoices tfoot td {
  inset-block-end: 0;
  position: sticky;
}
```

**Without a theme**, a total row that stays in view needs a background, and pinned cells
have to lie above its other cells:

```css
.invoices tfoot td {
  background: Canvas;
  z-index: 2;
}

.invoices tfoot [data-pinned] {
  z-index: 3;
}
```

## Move rows up and down {#move-rows}

<GhostExample id="data-table/move-rows" />

For a list whose order people set, such as steps of an approval, give each row two buttons.
The table shows `data` in the order you pass, so moving a row is a change to your own list:

```ts
function move(step: ApprovalStep, by: -1 | 1): void {
  const to = steps.value.indexOf(step) + by
  if (to < 0 || to >= steps.value.length) return
  const next = steps.value.filter(({ id }) => id !== step.id)
  next.splice(to, 0, step)
  steps.value = next
}
```

- **Turn sorting off** with `enableSorting: false` on every column. A sorted table would hide the order
  that people set. Leave pages and filters out too, because "up" is unclear when the row above
  is not shown.
- **Focus stays on the button** that was pressed, because `getRowId` tells the table that the row is the
  same one. Use `aria-disabled` and not `disabled` for the first and last row, or
  focus is lost when a row gets there.
- **Name each button after its row**, such as "Move Procurement up", and say the new place in a
  `role="status"` element.
- **For dragging**, use a [board](./board.md). It moves cards by pointer and by keyboard.

## Drill into workload by period {#workload-drill-down}

<GhostExample id="data-table/workload-by-period" />

A planner picks a period, spots an overbooked person, opens their
assignments, and reassigns one. The example composes `GhostDataTable` and
`GhostDataTablePreset` with a `GhostSegmentedControl` for the period, detail
rows for the assignments, and a `GhostDialog` editor. Try it from the
keyboard:

- **Pick a period.** Tab to **Planning period**, press `ArrowRight` to reach
  **Dec 15–26**, then `Space`. Every summary and every open assignment list
  switches to that period.
- **Inspect a load.** In **Dec 1–12**, Maya has 14 known hours against 12
  available. Press `Enter` on **Show assignments for Maya** to list the three
  assignments behind that total.
- **Reassign.** Tab to **Edit Release notes** and press `Enter`. In the
  editor, press `ArrowDown` to choose **Sam**, then press Tab twice, past
  **Cancel**, to reach **Save** and press `Enter`. Once the app confirms, Maya
  shows 10 hours and Sam's total includes the four hours.
  Sam's row opens to show the assignment, and focus moves to its **Edit**
  button there, because the button that opened the editor left with Maya's
  list.

The example app owns every number and rule. It supplies the periods, the
assignments and their estimates, each person's availability, and a capacity
policy that rates known hours only. The table receives one summary row per
owner for the selected period, rebuilt from the confirmed assignments, so a
draft in the editor changes nothing until the save succeeds.

- **Unestimated work.** An assignment without an estimate is not counted as
  zero hours in silence. The row shows the known total and a separate count,
  such as Priya's **10 h** and **1 unestimated**, and the detail list marks the
  item **Not estimated**.
- **Unassigned work.** The last row groups work nobody owns yet. It shows the
  known effort and the unestimated count, and lists its tasks, but has no
  availability, so it gets no capacity rating.
- **Stable rows.** Row ids are owner ids, so an expanded row stays open when
  the period changes. Sorting is off for these columns, which keeps the
  unassigned row next to the people it is balanced against.

Reassignment, scheduling and saving belong to your app. GhostVue provides the
table, the detail rows and the dialog, not a workload API.

## Behavior

- **Sorting.** One column at a time unless the root sets `enableMultiSort`
  ([Sort by several columns](#multi-sort)). Each sort button cycles none,
  ascending, descending. `aria-sort` sits on the primary sorted `<th>` only.
  A column that [mixes types](#mixed-type-sort) sorts numbers before text.
- **Filtering.** The global filter is a case-insensitive substring match across
  every column with an accessor (OR). Column filters combine with AND. `''`,
  `null`, and `undefined` clear a filter. Debouncing is yours.
- **Selection.** With local data, select-all covers every filtered row across
  pages. In server mode it covers the visible rows only, and ids on other pages
  stay selected. `enableQuerySelection` adds an opt-in for every server match
  ([Select every matching row](#select-all-matching)), and
  `enableRangeSelection` on the preset adds `Shift` ranges
  ([Select a range of rows](#range-selection)). Local selection drops ids
  only when the source `data` no longer contains the row, never because a filter
  hides it. That covers a new array and rows removed from a reactive one in
  place, so emptying the array before a reload clears the selection.
- **Expansion.** Detail rows render as a second `<tr>` after the data row.
  `allowMultipleExpanded: false` keeps one row open.
- **Loading and disabled.** `loading` sets `aria-busy` on the table.
  `disabled` disables sort, selection, and expansion controls.
- **Empty.** Render a `GhostEmptyState` in a full-width row when `rows` is
  empty. Keep the header row mounted.

## Accessibility

The table is a native `<table>`, not a `grid`. `Tab` moves between the
focusable controls; there is no arrow-key cell navigation.

| Key                           | Control            | Behavior                                                                       |
| ----------------------------- | ------------------ | ------------------------------------------------------------------------------ |
| `Enter` / `Space`             | Sort button        | Cycles the column sort.                                                        |
| `Shift+Enter` / `Shift+Space` | Sort button        | With `enableMultiSort`, adds, flips, or removes the column.                    |
| `Escape`                      | Sort button        | Does nothing. It never clears the sort.                                        |
| `Space`                       | Selection checkbox | Toggles the row or all rows.                                                   |
| `Shift+Space`                 | Row checkbox       | With `enableRangeSelection`, also changes the rows since the last toggled one. |
| `Enter` / `Space`             | Expand button      | Opens or closes the detail.                                                    |

- Labels and ARIA state land on the focusable control (the checkbox input or
  the button), not on a wrapper. Icon-only header cells get a column name.
- The select-all checkbox shows a mixed state when some rows are selected.
- Give the table a name with `aria-label` or `aria-labelledby` on the root.
- Announcing async results is yours; add a polite live region if needed.

## Advanced: headless composition

This section is for teams that bring their own design system and write their
own CSS. Import the same components from `@ghostvue/vue`: they keep the
behavior, labels, and ARIA state, and paint nothing. The examples below are
also listed on the generated [reference page](/reference/).

### Renderer child {#basic-a}

<GhostExample id="data-table/basic-invoices" />

Put `GhostDataTableTable` inside the root to render headers, sort buttons, and
rows from your columns. It renders one header row, a sort button in each
sortable header, and one body row per rendered row. Its `columns` prop also
picks and orders the rendered columns.

### Preset {#preset-a}

<GhostExample id="data-table/preset-invoices" />

The headless `GhostDataTablePreset` renders the same search, selection,
expansion, and empty row as the themed first example, without a theme. Use it
instead of a manual `#default` composition, not next to one.

### Full composition {#full-composition-b}

<GhostExample id="data-table/full-invoices" />

Without a renderer child, the root renders no element. Its default slot hands
you `tableRootProps`, `headers`, `rows`, and getters for every part. Spread
each getter on the matching element:

| Binding                                         | Use on                                     | Helper without the root                    |
| ----------------------------------------------- | ------------------------------------------ | ------------------------------------------ |
| `tableRootProps`                                | `GhostTable`                               | —                                          |
| `getHeaderCellProps(columnId)`                  | `GhostTableHeaderCell` (`aria-sort`)       | `getDataTableHeaderCellProps`              |
| `getSortButtonProps(columnId)`                  | the sort `<button>` inside the header cell | `getDataTableSortButtonProps`              |
| `getRowProps(rowId)`                            | the data `GhostTableRow`                   | —                                          |
| `getBodyCellContext(rowId, columnId)`           | the cell value and `getValue()`            | —                                          |
| `getHeaderSelectionCheckboxProps()`             | the select-all `GhostCheckbox`             | `getDataTableHeaderSelectionCheckboxProps` |
| `getRowSelectionCheckboxProps(rowId)`           | each row `GhostCheckbox`                   | `getDataTableRowSelectionCheckboxProps`    |
| `getRowExpandButtonProps(rowId)`                | each expand `<button>`                     | `getDataTableRowExpandButtonProps`         |
| `detailRowProps`                                | the detail `GhostTableRow`                 | —                                          |
| `pagination`, `pageCount`, `setPageIndex`       | a co-located `GhostPagination`             | —                                          |
| `headerSelectionState`, `toggleAllRowsSelected` | the select-all checkbox state              | —                                          |
| `sortAnnouncement`                              | the polite live region after the table     | —                                          |
| `getSortIndex(columnId)`                        | a sort rank badge or description           | —                                          |
| `clearSorting()`                                | a visible **Clear sorting** button         | —                                          |
| `headers[].sortIndex`, `headers[].sortPriority` | the 0-based and 1-based rank of a header   | —                                          |

Keep the `id` from `getRowExpandButtonProps`. When a detail row collapses
while focus is inside it, the root moves focus back to that button.

For layouts without the root, the helpers in the last column return the same
attributes. Each takes a `useGhostDataTable` return as its first argument.

### Pagination in a manual composition {#manual-pagination}

<GhostExample id="data-table/paginated-invoices" />

Without a renderer, bind a co-located `GhostPagination` to the root's
pagination [default-slot bindings](#full-composition-b). Searching
clamps the page as described in [Paginate long lists](#pagination).

### Server data with URL state

<GhostExample id="data-table/server-invoices-router" />

This example applies the [server data](#server-data) contract to a manual
composition and syncs the query to the URL.

### Styling hooks {#styling}

The headless parts paint nothing. Style with the `GhostTable` `data-part`
hooks plus these attributes:

- `data-sort="asc" | "desc"` on every sorted header cell, and
  `data-sort-priority="1"`, `"2"`, and so on with `enableMultiSort`.
- `data-part="sort-priority"` on the decorative rank badge inside a sort
  button, and `data-part="sort-descriptions"` and `data-part="sort-status"` on
  the visually hidden description and live-region nodes after the table.
- `data-selected="true"` and `data-expanded="true"` on data rows.
- `data-detail-row="true"` on detail rows, which keep `data-part="row"`.
- `data-ghost-data-table` on the table root.
- `data-column-id` on each data column's header cell in the preset and
  `GhostDataTableTable`, for a column's width or alignment.
- `data-header-control` on the header cell of each column with a
  [header control](#header-filter), and `data-part="header-control"` on the element that
  holds it.
- `data-pinned="start" | "end"` on the header and body cells of
  [pinned columns](#column-widths-and-pins).
- `data-part="expand-glyph"` on the preset's `aria-hidden` `▸` / `▾` span
  inside each expand button.

The themed sort mark follows the active column's sort state. With a manually
composed table inside the themed root, add `data-part="sort-button"` to the
sort button to opt in. The recipe supports the table's optional
horizontal scroll region. A decorative child with
`data-part="sort-indicator"` replaces the mark. During loading the header
signals progress while body text and enabled controls remain at full contrast.

The themed expand button hides the `expand-glyph` span and paints a chevron on its
`::after` in `currentColor` at `--ghost-action-icon-size`. The chevron reads
the button's `aria-expanded`: it points to the inline end while collapsed
(mirrored under an ancestor `dir="rtl"`) and down while expanded, and it turns
only when the reader has not asked for reduced motion. In forced colors it
paints in `ButtonText`, or `GrayText` while the table is disabled.

A manually composed table inside the themed root gets the same chevron on any
button marked `data-part="expand-button"`. A decorative direct child with
`data-part="expand-indicator"` turns it off, as the preset's
`#expandIndicator` slot does; leave `data-part="expand-button"` off the
button to skip the themed recipe altogether:

```vue
<button data-part="expand-button" v-bind="getRowExpandButtonProps(row.rowId)">
  <svg data-part="expand-indicator" aria-hidden="true" focusable="false">
    <!-- your artwork -->
  </svg>
</button>
```

To remove the chevron without replacing it, set `content: none` on the
button's `::after`. The glyph stays hidden.

The sort button fills its header cell and keeps the mark next to the label,
on the same edge as the column's cell text. With several sorted columns, the
rank sits between the label and the mark. A column that holds only the
selection checkbox or the expand button is as wide as that control and the cell
padding.

The toolbar, the bulk action bar, and the footer use the text size of the
cells, so text that you put in their slots needs no size of its own. What you
put in `#toolbar` sits above these bars and keeps the size of the page.

#### Numeric columns

End-align amounts, so that they end on one line and sizes compare at a glance.
Align the heading with them. Body cells carry no column id, so align the value
in its cell slot:

```vue
<!-- invoices, columns, and currency come from your own script setup. -->
<GhostDataTable
  class="invoices"
  :data="invoices"
  :columns="columns"
  :get-row-id="(row) => row.id"
  aria-label="Invoices"
>
  <GhostDataTablePreset :columns="columns">
    <template #amount="{ value }">
      <span class="amount">{{ currency.format(value) }}</span>
    </template>
  </GhostDataTablePreset>
</GhostDataTable>
```

```css
.amount {
  display: block;
  text-align: end;
  font-variant-numeric: tabular-nums;
}

.invoices :deep(th[data-column-id='amount']) {
  text-align: end;
}

/* Only for a column that sorts. */
.invoices :deep(th[data-column-id='amount'] > button) {
  justify-content: flex-end;
}
```

<!-- @generated docs-api:styling/ghost-data-table begin -->

<!-- Source: styling in packages/vue/manifests/ghost-data-table.manifest.json, packages/vue/manifests/ghost-data-table-column-resizer.manifest.json, packages/vue/manifests/ghost-data-table-preset.manifest.json, packages/vue/manifests/ghost-data-table-table.manifest.json, packages/vue/manifests/ghost-data-table-viewport.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                     | Hook                                        | Description                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostDataTableColumnResizer` | `data-part="column-resizer"`                | The handle, with class ghost-data-table-column-resizer.                                                                                                                                                                                                                                                                                                                             |
| `GhostDataTableColumnResizer` | `data-dragging` (presence)                  | During a drag.                                                                                                                                                                                                                                                                                                                                                                      |
| `GhostDataTableColumnResizer` | `data-disabled` (presence)                  | While the handle is disabled.                                                                                                                                                                                                                                                                                                                                                       |
| `GhostDataTablePreset`        | `data-part="header"`                        | Toolbar row above the table (`div.ghost-data-table-header`). Renders when the search field or a toolbar layout slot is shown.                                                                                                                                                                                                                                                       |
| `GhostDataTablePreset`        | `data-part="toolbar-start"`                 | Wraps the `#toolbarStart` layout slot before the search field.                                                                                                                                                                                                                                                                                                                      |
| `GhostDataTablePreset`        | `data-part="search"`                        | Wraps the search field, or the `#search` slot, inside the header.                                                                                                                                                                                                                                                                                                                   |
| `GhostDataTablePreset`        | `data-part="toolbar-end"`                   | Wraps the `#toolbarEnd` layout slot after the search field.                                                                                                                                                                                                                                                                                                                         |
| `GhostDataTablePreset`        | `data-part="bulk-actions"`                  | Wraps the `#bulkActions` layout slot (`div.ghost-data-table-bulk-actions`) while rows are selected.                                                                                                                                                                                                                                                                                 |
| `GhostDataTablePreset`        | `data-part="sort-button"`                   | Native button in each sortable header cell. The sort direction is set on its header cell (`aria-sort`, `data-sort`).                                                                                                                                                                                                                                                                |
| `GhostDataTablePreset`        | `data-part="header-control"`                | Holds what #headerControl renders, beside the sort button or the label of a listed column's header cell.                                                                                                                                                                                                                                                                            |
| `GhostDataTablePreset`        | `data-part="sort-priority"`                 | Decorative (`aria-hidden`) rank badge inside a sort button while more than one column is sorted with `enableMultiSort`.                                                                                                                                                                                                                                                             |
| `GhostDataTablePreset`        | `data-part="expand-button"`                 | Native button in each expandable row's leading cell, with `aria-expanded`.                                                                                                                                                                                                                                                                                                          |
| `GhostDataTablePreset`        | `data-part="expand-glyph"`                  | Default `aria-hidden` ▸ / ▾ mark inside the expand button. Replaced by `expand-indicator` when the `#expandIndicator` layout slot is used.                                                                                                                                                                                                                                          |
| `GhostDataTablePreset`        | `data-part="expand-indicator"`              | `aria-hidden` wrapper of the `#expandIndicator` layout slot inside the expand button; turns a themed table's painted mark off.                                                                                                                                                                                                                                                      |
| `GhostDataTablePreset`        | `data-part="sort-descriptions"`             | Visually hidden sort descriptions after the table with `enableMultiSort`. Not a styling hook for visible UI.                                                                                                                                                                                                                                                                        |
| `GhostDataTablePreset`        | `data-part="sort-status"`                   | Visually hidden polite live region that announces sort changes with `enableMultiSort`. Not a styling hook for visible UI.                                                                                                                                                                                                                                                           |
| `GhostDataTablePreset`        | `data-part="selection-status"`              | Visually hidden polite live region that announces query-wide selection changes and, with `enableRangeSelection`, how many rows a range changed. Not a styling hook for visible UI.                                                                                                                                                                                                  |
| `GhostDataTablePreset`        | `data-part="footer"`                        | Wraps the `#footer` layout slot after the table (`div.ghost-data-table-footer`).                                                                                                                                                                                                                                                                                                    |
| `GhostDataTablePreset`        | `data-column-id` (presence)                 | On each data column's header cell: the column's id, exactly as given. With a fixed table layout, a width set on it applies to the whole column.                                                                                                                                                                                                                                     |
| `GhostDataTablePreset`        | `data-row-height-mode`: `fixed`, `measured` | On the viewport the preset renders with `virtualization`: its `rowHeightMode`.                                                                                                                                                                                                                                                                                                      |
| `GhostDataTablePreset`        | `data-header-control` (presence)            | On the header cell of each column listed in `headerControls`.                                                                                                                                                                                                                                                                                                                       |
| `GhostDataTablePreset`        | `data-pinned`: `start`, `end`               | On the header and body cells of a pinned column: the edge at which it stays in view. Absent while pins are switched off because they would cover more than half of the scroll container.                                                                                                                                                                                            |
| `GhostDataTablePreset`        | `--ghost-data-table-header-height`          | Set on the preset's viewport after mount and kept current: the measured height of the header row. Use it as the block-start scroll padding of a sticky header.                                                                                                                                                                                                                      |
| `GhostDataTablePreset`        | `--ghost-data-table-row-height`             | Set on the preset's viewport: `virtualization.rowHeight` in pixels.                                                                                                                                                                                                                                                                                                                 |
| `GhostDataTablePreset`        | `--ghost-data-table-control-column-size`    | Width of the selection and details columns once a column has a width or a pin. 48px by default.                                                                                                                                                                                                                                                                                     |
| `GhostDataTableTable`         | `data-part="sort-button"`                   | Native button in each sortable header cell. The sort direction is set on its header cell (`aria-sort`, `data-sort`).                                                                                                                                                                                                                                                                |
| `GhostDataTableTable`         | `data-part="header-control"`                | Holds what #headerControl renders, beside the sort button or the label of a listed column's header cell.                                                                                                                                                                                                                                                                            |
| `GhostDataTableTable`         | `data-part="sort-priority"`                 | Decorative (`aria-hidden`) rank badge inside a sort button while more than one column is sorted with `enableMultiSort`.                                                                                                                                                                                                                                                             |
| `GhostDataTableTable`         | `data-part="sort-descriptions"`             | Visually hidden sort descriptions after the table with `enableMultiSort`. Not a styling hook for visible UI.                                                                                                                                                                                                                                                                        |
| `GhostDataTableTable`         | `data-part="sort-status"`                   | Visually hidden polite live region that announces sort changes with `enableMultiSort`. Not a styling hook for visible UI.                                                                                                                                                                                                                                                           |
| `GhostDataTableTable`         | `data-part="selection-status"`              | Visually hidden polite live region that announces query-wide selection changes. Not a styling hook for visible UI.                                                                                                                                                                                                                                                                  |
| `GhostDataTableTable`         | `data-column-id` (presence)                 | On each data column's header cell: the column's id, exactly as given. With a fixed table layout, a width set on it applies to the whole column.                                                                                                                                                                                                                                     |
| `GhostDataTableTable`         | `data-header-control` (presence)            | On the header cell of each column listed in `headerControls`.                                                                                                                                                                                                                                                                                                                       |
| `GhostDataTableTable`         | `data-pinned`: `start`, `end`               | On the header and body cells of a pinned column: the edge at which it stays in view. Absent while pins are switched off because they would cover more than half of the scroll container.                                                                                                                                                                                            |
| `GhostDataTableViewport`      | `data-part="viewport"`                      | The scroll container (`role="region"`, `tabindex="0"`), also `.ghost-data-table-viewport`. Inline styles are functional only (`position: relative`, `overflow: auto`, `overflow-anchor: none`); the block size is consumer CSS. Mounted data and detail rows inside it carry `data-virtual-index`, their 0-based display position: a styling and measurement hook, not a stable id. |
| `GhostDataTableViewport`      | `data-part="focus-catcher"`                 | Zero-size redirect target after the table for Shift+Tab from the control after it. Keep it the last child; give it no size or focus styles.                                                                                                                                                                                                                                         |
| `GhostDataTableViewport`      | `data-virtual-spacer`: `true`               | On the hidden spacer rows that stand in for unmounted rows. Exclude them from row styles such as zebra striping.                                                                                                                                                                                                                                                                    |

The components on this page also set `[aria-sort]`, `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-data-table end -->

## API

### `GhostDataTable`

<!-- @generated docs-api:vue/ghost-data-table begin -->

<!-- Source: packages/vue/manifests/ghost-data-table.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                    | Type                                                | Default  | Description                                                                                                                                                                                                                                                                                                                                            |
| ----------------------- | --------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `allowMultipleExpanded` | `boolean`                                           | `true`   | When `false`, expanding one row collapses the others.                                                                                                                                                                                                                                                                                                  |
| `ariaLabel`             | `string`                                            | —        | Accessible name for the table, applied through `tableRootProps`.                                                                                                                                                                                                                                                                                       |
| `ariaLabelledby`        | `string`                                            | —        | Id of a visible label for the table, applied through `tableRootProps`.                                                                                                                                                                                                                                                                                 |
| `columnFilters`         | `DataTableColumnFilter[]`                           | —        | Controlled column filters (`v-model:columnFilters`), one `{ id, value }` entry per filtered column.                                                                                                                                                                                                                                                    |
| `columns`               | `readonly DataTableColumnDef<TData>[]`              | Required | Consumer-owned column definitions. Not mutated.                                                                                                                                                                                                                                                                                                        |
| `data`                  | `readonly TData[]`                                  | Required | Consumer-owned rows, read by reference only (never cloned or mutated).                                                                                                                                                                                                                                                                                 |
| `defaultColumnFilters`  | `DataTableColumnFilter[]`                           | —        | Initial uncontrolled column filters.                                                                                                                                                                                                                                                                                                                   |
| `defaultExpandedRowIds` | `DataTableRowId[]`                                  | —        | Initial uncontrolled expanded row ids.                                                                                                                                                                                                                                                                                                                 |
| `defaultGlobalFilter`   | `unknown`                                           | —        | Initial uncontrolled global filter value.                                                                                                                                                                                                                                                                                                              |
| `defaultPagination`     | `DataTablePaginationState`                          | —        | Initial uncontrolled pagination. `pageIndex` is 1-based.                                                                                                                                                                                                                                                                                               |
| `defaultSelectedRowIds` | `DataTableRowId[]`                                  | —        | Initial uncontrolled selected row ids.                                                                                                                                                                                                                                                                                                                 |
| `defaultSelection`      | `DataTableSelection`                                | —        | Initial uncontrolled selection.                                                                                                                                                                                                                                                                                                                        |
| `defaultSorting`        | `DataTableColumnSort[]`                             | —        | Initial uncontrolled sort, in priority order. The first entry is the primary sort.                                                                                                                                                                                                                                                                     |
| `disabled`              | `boolean`                                           | `false`  | Makes sort, selection, and expansion inert and disables their controls.                                                                                                                                                                                                                                                                                |
| `enableMultiSort`       | `boolean`                                           | `false`  | Opts into multi-column sorting.                                                                                                                                                                                                                                                                                                                        |
| `enablePagination`      | `boolean`                                           | `true`   | When `false`, a local table renders every filtered and sorted row as one page and ignores the `pagination` v-model (do not render a pager). Ignored with `manualPagination`.                                                                                                                                                                           |
| `enableQuerySelection`  | `boolean`                                           | `false`  | Opts a server-paged, server-filtered table (`manualPagination` and `manualFiltering`) into query-wide selection: the `selection` v-model and `selectAllMatching()`. While `true`, `selection` is the source of truth, `selectedRowIds` is a read-only projection that is `[]` in `query` mode, and a bound `selectedRowIds` is ignored with a warning. |
| `enableRowExpansion`    | `boolean`                                           | `false`  | Turns on detail rows.                                                                                                                                                                                                                                                                                                                                  |
| `enableRowSelection`    | `boolean`                                           | `false`  | Turns on selection.                                                                                                                                                                                                                                                                                                                                    |
| `expandedRowIds`        | `DataTableRowId[]`                                  | —        | Controlled expanded row ids (`v-model:expandedRowIds`): the rows whose detail row is open.                                                                                                                                                                                                                                                             |
| `getRowId`              | `DataTableGetRowId<TData>`                          | Required | Required in every build; there is no index fallback.                                                                                                                                                                                                                                                                                                   |
| `globalFilter`          | `unknown`                                           | —        | Controlled global filter value (`v-model:globalFilter`), matched against every filterable column.                                                                                                                                                                                                                                                      |
| `isMultiSortEvent`      | `((event: KeyboardEvent \| MouseEvent) => boolean)` | —        | Whether a sort button activation adds to the sort instead of replacing it. Ignored unless `enableMultiSort` is `true`. Pass `() => true` for modifier-free multi-sort, paired with a visible control that calls `clearSorting()`.                                                                                                                      |
| `loading`               | `boolean`                                           | `false`  | Sets `aria-busy="true"` through `tableRootProps`.                                                                                                                                                                                                                                                                                                      |
| `manualFiltering`       | `boolean`                                           | `false`  | The server filters; filter changes reset to page 1.                                                                                                                                                                                                                                                                                                    |
| `manualPagination`      | `boolean`                                           | `false`  | When `true`, `data` is one server page and `rowCount` is required.                                                                                                                                                                                                                                                                                     |
| `manualSorting`         | `boolean`                                           | `false`  | The server sorts; the root does not reorder `data`.                                                                                                                                                                                                                                                                                                    |
| `maxMultiSortColCount`  | `number`                                            | —        | Optional cap on sorted columns with `enableMultiSort` (normalized to an integer of at least 1).                                                                                                                                                                                                                                                        |
| `pageCount`             | `number`                                            | —        | Optional page-count override.                                                                                                                                                                                                                                                                                                                          |
| `pagination`            | `DataTablePaginationState`                          | —        | Controlled pagination. `pageIndex` is 1-based, like `GhostPagination`: the first page is `1`.                                                                                                                                                                                                                                                          |
| `rowCount`              | `number`                                            | —        | Total rows matching the query on the server. Required with `manualPagination`.                                                                                                                                                                                                                                                                         |
| `rowCountExact`         | `boolean`                                           | `true`   | Set to `false` when `rowCount` is a server estimate: query selection counts use estimate wording and a `pageCount` override is ignored. Read only with `enableQuerySelection`.                                                                                                                                                                         |
| `selectedRowIds`        | `DataTableRowId[]`                                  | —        | Controlled selected row ids (`v-model:selectedRowIds`). Ids of rows hidden by a filter or on another page stay selected. A read-only projection while `enableQuerySelection` is `true`.                                                                                                                                                                |
| `selection`             | `DataTableSelection`                                | —        | Controlled selection (`v-model:selection`). Read only with `enableQuerySelection`.                                                                                                                                                                                                                                                                     |
| `sorting`               | `DataTableColumnSort[]`                             | —        | Controlled sort (`v-model:sorting`), in priority order. The first entry is the primary sort.                                                                                                                                                                                                                                                           |

| Event         | Payload                       | Description                                                                                                                                                                                            |
| ------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `stateChange` | `DataTableStateChangePayload` | Emitted once per user action that changes the query, and on `retry()`, with the full `query` after reset rules, the `trigger`, and a fresh `requestId`. Server tables fetch from `payload.query` only. |

| Slot      | Slot props                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Description                                                                                                                                                      |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default` | `canSelectAllMatching: boolean`, `clearSorting: () => void`, `getBodyCellContext: (rowId: DataTableRowId, columnId: string) => DataTableCellContext<TData>`, `getFooterRowProps: (k: number) => DataTableFooterRowProps`, `getHeaderCellProps: (columnId: string) => DataTableHeaderCellProps`, `getHeaderSelectionCheckboxProps: (options?: DataTableControlLabelOptions) => DataTableSelectionCheckboxProps`, `getRowExpandButtonProps: (rowId: DataTableRowId, options?: DataTableControlLabelOptions) => DataTableExpandButtonProps`, `getRowProps: (rowId: DataTableRowId) => DataTableRowProps`, `getRowSelectionCheckboxProps: (rowId: DataTableRowId, options?: DataTableControlLabelOptions) => DataTableSelectionCheckboxProps`, `getSelectedRowModel: () => readonly DataTableRow<TData>[]`, `getSortButtonProps: (columnId: string, options?: DataTableSortButtonOptions) => DataTableSortButtonProps`, `getSortIndex: (columnId: string) => number`, `headerRowProps: DataTableHeaderRowProps`, `headers: DataTableHeader<TData>[]`, `headerSelectionState: DataTableHeaderSelectionState`, `isRowSelected: (rowId: DataTableRowId) => boolean`, `isVirtualized: boolean`, `pageCount: number`, `pagination: DataTablePaginationState`, `resetRowSelection: () => void`, `rowCount: number`, `rows: DataTableSlotRow<TData>[]`, `selectAllMatching: (options?: DataTableSelectAllMatchingOptions) => void`, `selectedCount: number`, `selectedCountKind: DataTableSelectionCountKind`, `selection: DataTableSelection`, `selectionAnnouncement: string`, `setPageIndex: (pageIndex: number) => void`, `sortAnnouncement: string`, `tableRootProps: DataTableTableRootProps`, `toggleAllRowsSelected: (value?: boolean) => void`, `toggleRowSelected: (rowId: DataTableRowId, value?: boolean, options?: DataTableToggleRowOptions) => void`, `virtualItems: DataTableVirtualItem<TData, DataTableSlotRow<TData>>[]`, `virtualRange: DataTableVirtualRange` | Renderless content. Receives the table bindings: rows, headers, prop helpers for the table, sort buttons, checkboxes, and expand buttons, and the table actions. |

<!-- @generated docs-api:vue/ghost-data-table end -->

Sorting, column filters, the global filter, pagination, selection, and
expansion each work as a `v-model`, with a matching `default*` prop for
uncontrolled use. The `stateChange` payload carries
`{ requestId, trigger, query }` for server tables.

#### Template ref {#template-ref}

The template ref exposes row, selection, expansion, sorting, filter, and
pagination actions:

- `toggleRowSelected(rowId, value?, options?)` and
  `toggleAllRowsSelected(value?)` change the selection (`{ range: true }` changes
  every row [since the last toggled one](#range-selection)), and `resetRowSelection()` clears it.
  `selectAllMatching(options?)` extends a fully selected page to every server
  match, and `selection`, `selectedCount`, `selectedCountKind`,
  `canSelectAllMatching`, `headerSelectionState`, and `selectionAnnouncement`
  read the current selection.
- `toggleRowExpanded(rowId, value?)` opens or closes a detail row.
- `toggleSorting(columnId, multi?)`, `setSorting(sorting)`, and
  `clearSorting()` change the sort.
- `setGlobalFilter(value)`, `setColumnFilter(columnId, value)`, and
  `setColumnFilters(filters)` commit filters.
- `setPageIndex(pageIndex)`, `setPageSize(pageSize)`, and
  `setPagination(pagination)` move between pages.
- `getRowModel()`, `getPrePaginationRowModel()`, and `getSelectedRowModel()`
  read the current rows.
- `retry()` re-emits the current server query with a fresh request id.

### `GhostDataTablePreset` {#preset-api}

<!-- @generated docs-api:vue/ghost-data-table-preset begin -->

<!-- Source: packages/vue/manifests/ghost-data-table-preset.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                         | Type                                                                       | Default                                                              | Description                                                                                                                                                                                                                                                                                                                             |
| ---------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`                    | `readonly DataTableTableColumnRef[]`                                       | —                                                                    | Columns to render, in order, matched to the parent `GhostDataTable` columns by `id` (ids the parent does not have are skipped). Defaults to every parent column. Pass the same array you give `GhostDataTable` to type the `#<columnId>` slots.                                                                                         |
| `columnWidths`               | `Readonly<Record<string, number>>`                                         | —                                                                    | Width in CSS pixels by column id, padding and border included. From the first entry on, the table has a fixed layout, is as wide as its columns together, and gives a column without an entry 160 pixels. The table never changes this record.                                                                                          |
| `containHorizontal`          | `boolean`                                                                  | —                                                                    | When true, wraps the table in a scroll container for explicit horizontal overflow. The table itself never receives implicit overflow.                                                                                                                                                                                                   |
| `emptyHeadingLevel`          | `GhostEmptyStateHeadingLevel` `1 \| 2 \| 3 \| 4 \| 5 \| 6`                 | `3`                                                                  | Heading level of the empty-state title. Match the page outline (axe `heading-order`): one below the nearest heading above the table.                                                                                                                                                                                                    |
| `emptyTitle`                 | `string`                                                                   | `"No results"`                                                       | Visible title of the `GhostEmptyState` shown when no rows render.                                                                                                                                                                                                                                                                       |
| `enableRangeSelection`       | `boolean`                                                                  | —                                                                    | Lets people change several rows at once: `Shift`+click or `Shift+Space` on a row checkbox gives every displayed row since the last toggled one the same state. Needs `enableRowSelection` on the root. Rows are not lockable, so a range can include any of them. Say in the page that it works, because nothing in the table shows it. |
| `expansionHeaderLabel`       | `string`                                                                   | `"Details"`                                                          | Accessible name of the expansion column header (visually hidden text in the `<th>`).                                                                                                                                                                                                                                                    |
| `headerControls`             | `readonly THeader[]`                                                       | —                                                                    | Ids of the columns whose header shows the `#headerControl` slot, beside the label or sort button. A list that is not empty reserves that name, so a column with the id `headerControl` then has no cell slot. Name the control after the slot's `label`.                                                                                |
| `layoutSlots`                | `readonly TLayout[]`                                                       | —                                                                    | Opt into the named layout slots on this preset: `toolbarStart`, `toolbarEnd`, `bulkActions`, `footer`, `emptyDescription`, `emptyActions`, and `expandIndicator`. Omit to keep every layout slot name available for cells.                                                                                                              |
| `messages`                   | `Partial<GhostDataTablePresetMessages>`                                    | —                                                                    | Replaces the text of announcements. Omitted members keep their default.                                                                                                                                                                                                                                                                 |
| `pinnedColumns`              | `Readonly<Record<string, 'end' \| 'start'>>`                               | —                                                                    | The edge at which a column stays in view, by column id. It does not reorder columns, and it has the same effect on widths as `columnWidths`. While pinned columns would cover more than half of the element that scrolls, none is pinned.                                                                                               |
| `rowExpansionLabel`          | `((rowId: DataTableRowId) => string)`                                      | <code>"&#96;Show details for $&#123;String(rowId)&#125;&#96;"</code> | Accessible name of a row's expand button.                                                                                                                                                                                                                                                                                               |
| `rowSelectionLabel`          | `((rowId: DataTableRowId) => string)`                                      | <code>"&#96;Select row $&#123;String(rowId)&#125;&#96;"</code>       | Accessible name of a row's selection checkbox.                                                                                                                                                                                                                                                                                          |
| `scrollLabel`                | `string`                                                                   | —                                                                    | Accessible name for the horizontal scroll region. When omitted and a {@link GhostTableCaption } is rendered, the scroll region uses `aria-labelledby` on the caption id.                                                                                                                                                                |
| `searchLabel`                | `string`                                                                   | `"Search"`                                                           | Visible label of the default search field.                                                                                                                                                                                                                                                                                              |
| `selectAllLabel`             | `string`                                                                   | `"Select all rows"`                                                  | Accessible name of the select-all checkbox.                                                                                                                                                                                                                                                                                             |
| `selectionAnnouncementLabel` | `((context: DataTableSelectionAnnouncementContext) => string)`             | `"defaultSelectionAnnouncementLabel"`                                | Localized polite announcement after a selection action, while the parent has `enableQuerySelection` (rendered outside the table). The default reads "25 rows selected. All 2,300 matching rows can be selected.", "All 2,300 matching rows selected.", "Selection cleared.", or "Selection cleared because the filter changed."         |
| `selectionHeaderLabel`       | `string`                                                                   | `"Selection"`                                                        | Accessible name of the selection column header (`aria-label` on the `<th>`, which holds only the select-all checkbox).                                                                                                                                                                                                                  |
| `showGlobalFilter`           | `boolean`                                                                  | —                                                                    | Shows the search field (or `#search` slot). Defaults to `true` when any column takes part in the global filter (an accessor and `enableColumnFilter !== false`).                                                                                                                                                                        |
| `sortAnnouncementLabel`      | `((entries: readonly DataTableSortAnnouncementEntry[]) => string)`         | `"defaultSortAnnouncementLabel"`                                     | Localized polite announcement after a user changes the sort, while the parent has `enableMultiSort`. Receives the new sort in priority order.                                                                                                                                                                                           |
| `sortDescriptionLabel`       | `((context: DataTableSortDescriptionContext) => string)`                   | `"defaultSortDescriptionLabel"`                                      | Localized rank description for each sort button while more than one column is sorted (`aria-describedby`, rendered outside the table).                                                                                                                                                                                                  |
| `virtualization`             | `GhostDataTablePresetVirtualization<DataTableColumnRow<TColumns[number]>>` | —                                                                    | Opts the table into row virtualization: only the rows near the visible area are mounted. The table must use `table-layout: fixed` and no row spacing, and `viewportAttrs` must give the viewport a bounded block size. Pair it with `enablePagination: false` on the root to scroll the whole local set.                                |

| Slot               | Slot props                                                                                                                                                                                                                                                                                                                  | Description                                                                                                                                                                                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `bulkActions`      | `canSelectAllMatching: boolean`, `clearSelection: () => void`, `excludedCount: number`, `selectAllMatching: (options?: DataTableSelectAllMatchingOptions) => void`, `selectedCount: number`, `selectedCountKind: DataTableSelectionCountKind`, `selectedRowIds: readonly DataTableRowId[]`, `selection: DataTableSelection` | Actions for the selected rows. Shown while rows are selected.                                                                                                                                                                                                |
| `detail`           | `row: DataTableColumnRow<TColumns[number]>`, `rowId: DataTableRowId`, `rowIndex: number`                                                                                                                                                                                                                                    | Content of an expanded row's detail `<tr>` (one cell spanning the row).                                                                                                                                                                                      |
| `emptyActions`     | —                                                                                                                                                                                                                                                                                                                           | Controls in the empty state, such as a button that clears filters.                                                                                                                                                                                           |
| `emptyDescription` | —                                                                                                                                                                                                                                                                                                                           | Text under the empty-state title while no rows render. The title stays `emptyTitle`, so the empty row keeps one heading.                                                                                                                                     |
| `expandIndicator`  | `expanded: boolean`                                                                                                                                                                                                                                                                                                         | Decorative artwork inside each row's expand button, in place of the default glyph. The preset wraps it in an `aria-hidden` `data-part="expand-indicator"` span, so the button keeps its `rowExpansionLabel` name and a themed preset drops its painted mark. |
| `footer`           | `pageCount: number`, `pagination: DataTablePaginationState`, `rowCount: number`, `setPageIndex: (pageIndex: number) => void`                                                                                                                                                                                                | Content after the table, such as pagination.                                                                                                                                                                                                                 |
| `headerControl`    | `columnId: NoInfer<THeader>`, `disabled: boolean`, `label: string`                                                                                                                                                                                                                                                          | A control in the header of each column that `headerControls` lists, such as a filter button or `GhostDataTableColumnResizer`.                                                                                                                                |
| `search`           | `disabled: boolean`, `label: string`, `setValue: (value: string) => void`, `value: string`                                                                                                                                                                                                                                  | Replaces the default search field (for example to debounce input).                                                                                                                                                                                           |
| `toolbar`          | —                                                                                                                                                                                                                                                                                                                           | Rendered before the search field and the table.                                                                                                                                                                                                              |
| `toolbarEnd`       | —                                                                                                                                                                                                                                                                                                                           | End of the toolbar row, after the search field.                                                                                                                                                                                                              |
| `toolbarStart`     | —                                                                                                                                                                                                                                                                                                                           | Start of the toolbar row, before the search field.                                                                                                                                                                                                           |

<!-- @generated docs-api:vue/ghost-data-table-preset end -->

The preset also takes the layout slots in
[Preset layout slots](#preset-layout-slots) and a cell slot for each column id.
The detail slot receives `{ row, rowId, rowIndex }` for the expanded row.
The ref exposes `scrollToRow(rowId, options?)`,
`scrollToOffset(offset, options?)`, `getScrollOffset()`, and
`invalidateTabbableCache(rowIds?)`, which act on the viewport while
`virtualization` is set (see [Virtualize the preset](#large-data-sets-preset)).

### `GhostDataTableTable`

<!-- @generated docs-api:vue/ghost-data-table-table begin -->

<!-- Source: packages/vue/manifests/ghost-data-table-table.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                         | Type                                                               | Default                               | Description                                                                                                                                                                                                                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`                    | `readonly DataTableTableColumnRef[]`                               | —                                     | Columns to render, in order, matched to the parent `GhostDataTable` columns by `id` (ids the parent does not have are skipped). Defaults to every parent column. Pass the same array you give `GhostDataTable` to type the `#<columnId>` slots.                                                                                 |
| `columnWidths`               | `Readonly<Record<string, number>>`                                 | —                                     | Width in CSS pixels by column id, padding and border included. From the first entry on, the table has a fixed layout, is as wide as its columns together, and gives a column without an entry 160 pixels. The table never changes this record.                                                                                  |
| `containHorizontal`          | `boolean`                                                          | —                                     | When true, wraps the table in a scroll container for explicit horizontal overflow. The table itself never receives implicit overflow.                                                                                                                                                                                           |
| `headerControls`             | `readonly THeader[]`                                               | —                                     | Ids of the columns whose header shows the `#headerControl` slot, beside the label or sort button. A list that is not empty reserves that name, so a column with the id `headerControl` then has no cell slot. Name the control after the slot's `label`.                                                                        |
| `pinnedColumns`              | `Readonly<Record<string, 'end' \| 'start'>>`                       | —                                     | The edge at which a column stays in view, by column id. It does not reorder columns, and it has the same effect on widths as `columnWidths`. While pinned columns would cover more than half of the element that scrolls, none is pinned.                                                                                       |
| `scrollLabel`                | `string`                                                           | —                                     | Accessible name for the horizontal scroll region. When omitted and a {@link GhostTableCaption } is rendered, the scroll region uses `aria-labelledby` on the caption id.                                                                                                                                                        |
| `selectionAnnouncementLabel` | `((context: DataTableSelectionAnnouncementContext) => string)`     | `"defaultSelectionAnnouncementLabel"` | Localized polite announcement after a selection action, while the parent has `enableQuerySelection` (rendered outside the table). The default reads "25 rows selected. All 2,300 matching rows can be selected.", "All 2,300 matching rows selected.", "Selection cleared.", or "Selection cleared because the filter changed." |
| `sortAnnouncementLabel`      | `((entries: readonly DataTableSortAnnouncementEntry[]) => string)` | `"defaultSortAnnouncementLabel"`      | Localized polite announcement after a user changes the sort, while the parent has `enableMultiSort`. Receives the new sort in priority order.                                                                                                                                                                                   |
| `sortDescriptionLabel`       | `((context: DataTableSortDescriptionContext) => string)`           | `"defaultSortDescriptionLabel"`       | Localized rank description for each sort button while more than one column is sorted (`aria-describedby`, rendered outside the table).                                                                                                                                                                                          |

| Slot            | Slot props                                                         | Description                                                                                                                   |
| --------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `headerControl` | `columnId: NoInfer<THeader>`, `disabled: boolean`, `label: string` | A control in the header of each column that `headerControls` lists, such as a filter button or `GhostDataTableColumnResizer`. |

<!-- @generated docs-api:vue/ghost-data-table-table end -->

### `GhostDataTableViewport` {#viewport-api}

<!-- @generated docs-api:vue/ghost-data-table-viewport begin -->

<!-- Source: packages/vue/manifests/ghost-data-table-viewport.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop              | Type                                             | Default   | Description                                                                                                                                                                                                                                                                         |
| ----------------- | ------------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `footerRowCount`  | `number`                                         | `0`       | Number of `<tr>` rows rendered in `<tfoot>`, for `aria-rowcount` and the footer rows' `aria-rowindex`. Must be known before mount (SSR).                                                                                                                                            |
| `initialRowCount` | `number`                                         | `20`      | Rows rendered before the viewport is measured: on the server and in the first client render (minimum 1).                                                                                                                                                                            |
| `label`           | `string`                                         | —         | Accessible name of the scroll region. Defaults to the table's name.                                                                                                                                                                                                                 |
| `labelledby`      | `string`                                         | —         | Id of a visible label for the scroll region; wins over `label`.                                                                                                                                                                                                                     |
| `overscan`        | `number`                                         | `5`       | Extra data rows mounted on each side of the visible rows (minimum 1).                                                                                                                                                                                                               |
| `rowHasTabbable`  | `((row: DataTableSlotRow<TData>) => boolean)`    | —         | Whether a row group (data row plus open detail row) renders a control with an effective `tabindex` of `0` now. Called at search time for unmounted rows during Tab traversal; must be pure and cheap. Return `true` when unsure. Without it, unmounted rows are probed by mounting. |
| `rowHeight`       | `number`                                         | Required  | Data-row block size in CSS pixels: exact in `'fixed'` mode, the estimate for unmeasured rows in `'measured'` mode. Values below 1 become 1.                                                                                                                                         |
| `rowHeightMode`   | `DataTableRowHeightMode` `'fixed' \| 'measured'` | `"fixed"` | `'fixed'`: every data row is exactly `rowHeight` (consumer CSS makes it true). `'measured'`: rows are measured after mount and cached by row id. Detail rows are always measured.                                                                                                   |
| `tabSearchLimit`  | `number`                                         | `200`     | Most empty rows one Tab press may inspect by probing (minimum 1).                                                                                                                                                                                                                   |

| Slot      | Slot props                                                                                                                                                                                                                                                                                                                                           | Description                                                              |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `default` | `getFooterRowProps: (k: number) => DataTableFooterRowProps`, `getRowProps: (rowId: DataTableRowId) => DataTableRowProps`, `headerRowProps: DataTableHeaderRowProps`, `isVirtualized: true`, `tableRootProps: DataTableTableRootProps`, `virtualItems: DataTableVirtualItem<TData, DataTableSlotRow<TData>>[]`, `virtualRange: DataTableVirtualRange` | The table. Toolbars, search fields, live regions, and pagers go outside. |

<!-- @generated docs-api:vue/ghost-data-table-viewport end -->

The ref exposes `element`, `range`, `scrollToRow(rowId, options?)`,
`scrollToOffset(offset, options?)`, `getScrollOffset()`, and
`invalidateTabbableCache(rowIds?)`. `behavior: 'smooth'` becomes `'auto'`
under `prefers-reduced-motion: reduce`. Outside a viewport, the root's
`virtualItems` lists every row, `isVirtualized` is `false`, and
`headerRowProps` and `getFooterRowProps(k)` are empty, so existing
compositions render exactly as before. `dataTableSpacerKeys` holds the three
spacer keys.

### Other exports

- `useGhostDataTable`: the state and row models without the root, for layouts
  that are not tables.
- `useGhostDataTableServerRequest`: the stale-response guard.
- `useGhostDataTableVirtualizer`: row virtualization for a layout built on
  `useGhostDataTable` (see
  [Virtualize a layout without the root](#large-data-sets-standalone)).
- `useGhostDataTableColumnLayout`: which columns show, in what order, how wide and
  pinned to which edge (see [Let users choose columns](#choose-columns)).
- `useGhostDataTableSubRows`: rows below other rows (see
  [Nest rows below other rows](#nested-rows)).
- `defineDataTableColumns`: the typed column factory.
- The five `getDataTable*Props` interaction helpers in the
  [composition table](#full-composition-b).
- The `DataTable*` and `GhostDataTable*` types.

Prop, slot, and event details for each component are in the
[API reference](/reference/) and the generated manifests.

## Not in phase one

Dragging headers to reorder columns is out of scope. So is grouping rows by a column: build the
groups in your data and show them as [nested rows](#nested-rows).
Row virtualization is opt-in through
[`GhostDataTableViewport`](#large-data-sets), the preset's `virtualization`
prop, and `useGhostDataTableVirtualizer`. The table records a [query-wide selection](#select-all-matching)
but never resolves it to row ids, authorizes it, or runs a bulk action. A per-column multi-sort
opt-out is deferred. See the
[specification's non-goals](/specs/data-table#non-goals).
