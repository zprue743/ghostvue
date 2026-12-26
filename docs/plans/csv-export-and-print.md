# CSV export and printed timelines: what to share and what to keep local (exploration)

**Status:** proposed 2026-12-10, awaiting maintainer review. This note works
two approved examples against the code on `master` and recommends what an
export and a print feature should share. It changes no package code, public
API, stylesheet or specification. Draft follow-up issues (a specification,
then an implementation) are in the pull request that adds this note; none is
filed.

**CSV specification:** the open CSV decisions below are settled in
[CSV export from a server-backed DataTable](/plans/csv-export) (approved).
The recipe is in the DataTable guide:
[Export rows to CSV](../components/data-table.md#csv-export).

**Print specification:** the Gantt print rules and print preview are
specified in the [Gantt print amendment](/specs/gantt#gantt-print-amendment)
(proposed).

**Related:** [DataTable: load rows from a server](../components/data-table.md#server-data),
[DataTable: select every matching row](../components/data-table.md#select-all-matching)
([#787](https://github.com/zprue743/ghostvue/pull/787)),
[Gantt](../components/gantt.md) ([#784](https://github.com/zprue743/ghostvue/pull/784)),
[Gantt date model](/specs/gantt#gantt-date-model),
[theme print defaults](../themes/default.md#print)
([#730](https://github.com/zprue743/ghostvue/pull/730)),
[Query Builder](../components/query-builder.md),
[planning move and resize exploration](./planning-move-resize.md) (format).

## 1. Question

Two outputs have approved behavior but no implementation:

- a **CSV file** of DataTable records, either every record that matches the
  active filter or only the selected records, across pages;
- a **printed Gantt timeline** for a date range the reader picks, split
  across sheets at date boundaries, with task names and date headings
  repeated on each sheet.

Both start from "the records the person is looking at, in the order they see
them". The question is whether that step, or any other part, should be one
shared implementation, and what evidence would justify extracting it.

These decisions are fixed inputs. This note works them and does not reopen
them:

1. The default CSV action exports all filtered records across pages.
   Selected-records export is a separate action whose label names its scope.
2. The app resolves the requested scope, including unloaded records. Filtered
   export receives the active filter and sort order. Selected export resolves
   stable record IDs across pages.
3. CSV holds the visible data columns in their current order. Hidden columns
   and action controls are left out.
4. Gantt print preview opens with the visible dates preselected, and the
   reader can change the range before printing.
5. A range too wide for one sheet splits at date boundaries. Task names and
   date headings repeat on each sheet.
6. Print includes every row of the filtered Gantt view in its current order,
   respects collapsed groups, and includes rows outside the scroll viewport.
7. CSV and print requests stay separate. A shared preparation step is
   considered once both examples show the same inputs and behavior. CSV
   escaping and print pagination belong to their own outputs.

Out of scope: package code, new public API, a CSV serializer, a print preview
component and new print styles in themes.

## 2. Evidence

Paths are relative to the repository root, on `master` at `95dbf24`.

| Area                   | Source                                                                                                                                  | Tests                                                                                                                                                                            |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DataTable state        | `packages/vue/src/ghost-data-table.ts`, `packages/vue/src/use-ghost-data-table.ts`                                                      | `packages/vue/src/use-ghost-data-table.test.ts`                                                                                                                                  |
| Query-wide selection   | `packages/vue/src/data-table-query-selection.ts`                                                                                        | `packages/vue/src/use-ghost-data-table.query-selection.test.ts`, `packages/vue/src/GhostDataTable.query-selection.test.ts`, `tests/e2e/ghost-data-table-query-selection.spec.ts` |
| Renderer column subset | `packages/vue/src/ghost-data-table-table.ts` (`columns`), `packages/vue/src/data-table-render.ts` (`pick`)                              | —                                                                                                                                                                                |
| Gantt rows and layout  | `packages/vue/src/ghost-gantt.ts`, `packages/vue/src/gantt-model.ts`, `packages/vue/src/use-gantt-controller.ts`                        | `packages/vue/src/GhostGantt.test.ts`, `tests/e2e/gantt-recipe.spec.ts`                                                                                                          |
| Gantt recipe           | `packages/themes/src/ghost-gantt.css`                                                                                                   | `tests/e2e/gantt-recipe.spec.ts`                                                                                                                                                 |
| Theme print defaults   | `packages/themes/scripts/lib/compile-tokens.js` (`renderPrintCss`), per-recipe `@media print` rules                                     | `tests/e2e/theme-print.spec.ts`, `tests/integration/token-pipeline.test.ts`                                                                                                      |
| Only existing CSV code | `apps/docs/showcases/billing-ops/BillingWorkspace.vue` (`exportInvoices`), `apps/docs/showcases/billing-ops/invoices.ts` (`invoiceCsv`) | —                                                                                                                                                                                |

No package contains CSV, download, `Blob`, `window.print`, `@page` or
`break-*` code. The billing showcase is the only CSV writer, and it is docs
code for a local (client-side) table.

## 3. CSV trace

Fixture: a server-backed issue table (`manualPagination`, `manualFiltering`,
`manualSorting`) with 240 open records, sorted by issue number ascending,
25 rows per page. The root `columns` are Owner, Title, Internal notes and
Actions. Actions has a `cell` hook with buttons and no accessor. The app
renders `GhostDataTablePreset` with `columns` set to Owner and Title. The
reader has selected issues 7, 31, 58 and 92 on four different pages.

### 3.1 Export 240 filtered records

| Input the export needs | Where it is today                                                                                                                                                                                                                                                                                                          | Gap                                                                                                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Active filter          | `columnFilters` (`{ id, value }[]`) and `globalFilter`, each a v-model, and `payload.query` on `stateChange` (`DataTableQueryState` in `ghost-data-table.ts`). The template ref has no filter getter; the app already holds the v-model.                                                                                   | None for the app. If the filter comes from `GhostQueryBuilder`, it is the app's `apply` expression; DataTable is not coupled to the builder (`docs/components/query-builder-spec.md`). |
| Sort order             | `sorting` v-model (`{ id, desc }[]`, array order is priority) and `payload.query.sorting`.                                                                                                                                                                                                                                 | None.                                                                                                                                                                                  |
| Visible column order   | The table itself keeps no column-visibility or column-order state. The opt-in [column layout helper](/specs/data-table#column-layout-helper) holds it in the app. The renderer's `columns` prop picks and orders the rendered subset (`pick` in `data-table-render.ts`), and nothing reports that subset back to the root. | The app must pass the same array it gave the renderer. "Hidden" means "not in that array".                                                                                             |
| Data versus action     | `DataTableColumnDef` has no kind flag. The only signal is an accessor (`hasAccessor` in `data-table-processing.ts`); `getCellValue` returns `undefined` without one. Selection and expansion columns are added by the preset and are never in `columns`.                                                                   | Treating "no accessor" as "not data" works here (Actions has none) but is a heuristic. A computed text column with a `cell` hook and no accessor would be dropped.                     |
| Records                | `data` is one page and `rowCount` is the server total. In fully manual mode the composable displays `data` as-is. `getPrePaginationRowModel()` is the current page only.                                                                                                                                                   | The app fetches all 240 with the same filter and sort (decision 2). Data fetching is consumer-owned (`data-table-spec.md`).                                                            |
| Cell text              | `getCellValue` gives the raw accessor value. A `#<columnId>` slot or `cell` hook may render something different on screen.                                                                                                                                                                                                 | The CSV writer chooses a text form per column. Nothing guarantees it matches the screen.                                                                                               |

Result: one header and 240 data records. Every input except the records
themselves is already in app state, so the app can build this export today.
The library supplies none of the projection.

### 3.2 Export 4 selected records

| Input                 | Where it is today                                                                                                                                                                                                                                                                                                                                                                                                       | Gap                                                                                                                                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Selected IDs          | Legacy: `selectedRowIds` v-model. With `enableQuerySelection`: `selection` v-model, either `{ mode: 'ids', ids }` or `{ mode: 'query', query, excludedIds, matchCount, matchCountExact }` (`DataTableSelection`). Server mode never prunes explicit IDs on a page swap (`use-ghost-data-table.ts`; test "keeps cross-page server selection across page swaps"). Keys are `DataTableRowId` from the required `getRowId`. | The table holds the four IDs but only the row object for issues on the current page.                                                                                                                   |
| Rows on other pages   | Not held. The spec makes resolution a server job: "Resolving a query-wide selection to row ids … the server owns membership" (`data-table-spec.md`, Non-goals).                                                                                                                                                                                                                                                         | The app resolves IDs 7, 31, 58 and 92, or `query` minus `excludedIds` in query mode, as the [select-all-matching](../components/data-table.md#select-all-matching) docs already show for bulk actions. |
| Order                 | `DataTableSelectionQuery` deliberately leaves out sorting and pagination. `ids` keeps the order of checking, not of display.                                                                                                                                                                                                                                                                                            | The export request needs `sorting` sent alongside the selection, so the file uses the table's order (decision 2) rather than click order.                                                              |
| Columns and cell text | As in 3.1.                                                                                                                                                                                                                                                                                                                                                                                                              | As in 3.1.                                                                                                                                                                                             |

Using Owner then Title, sorted by issue number, the file is:

```csv
Owner,Title
Avery,"Fix export, then retry"
Bo,"Review ""Open issues"" label"
Chen,Follow up on print preview
Dia,Check date headings
```

This was checked by running a minimal RFC 4180 writer over the four records:
a field is quoted only when it contains a comma, a double quote or a line
break, and an embedded quote is doubled. The output matches the expected file
line for line. Two differences from the only existing writer are worth
recording for the serializer specification:

- `invoiceCsv` in the billing showcase quotes every field, so it produces
  `"Owner","Title"` rather than the file above. Both are valid CSV. The
  specification should pick one so tests can compare bytes.
- `invoiceCsv` joins with CRLF, as RFC 4180 does. The example shows line
  breaks only. It has no guard for cells that start with `=`, `+`, `-` or
  `@`, which spreadsheet apps read as formulas. None of the example values
  starts with one, but issue titles can.

## 4. Print trace

Fixture: the visible week on screen is March 8–14. In print preview the reader
changes the range to April 1–June 30. Forty tasks match the app's filter. One
collapsed parent leaves 30 display rows, 12 of which fit in the scroll
viewport. Two months fit legibly across one sheet. Design runs April 5–23,
Build May 24–June 11 and Review June 14–18.

| Need                             | What `GhostGantt` does today                                                                                                                                                                                                                                                               | Gap                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Filtered rows                    | `tasks` is app data: "Never sorted, filtered, cloned, or mutated" (`ghost-gantt.ts`). The app filters to 40 tasks.                                                                                                                                                                         | None.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Collapse, order                  | `v-model:expanded` holds expanded parent IDs. `visibleGanttRows` (`gantt-model.ts`) walks the hierarchy depth-first in array order and skips rows under a collapsed parent. It is internal: only `GhostGantt` and its types are exported (`use-gantt-controller.ts`, D8 in the spec).      | A print view that reuses `GhostGantt` gets the 30 rows for free by passing the same `tasks` and `expanded`. An app that builds its own printed table must recompute them, including duplicate-ID and missing-parent handling.                                                                                                                                                                                                                                                            |
| Rows outside the viewport        | Rows are not virtualized: every row in the visible hierarchy is mounted (`gantt-spec.md`, Non-goals), so all 30 are in the DOM.                                                                                                                                                            | The treegrid is the scroll surface (`overflow: auto` in `ghost-gantt.css`) and the header row and Task column are `position: sticky`. The recipe sets `max-inline-size: 100%` and no block size, so the 18 rows below the fold are clipped only when the app caps the chart's height (as the 12-row viewport implies), while a timeline wider than the sheet is clipped at the inline end. No print rule resets the overflow or the sticky positioning. Neither case is tested in print. |
| Date range                       | `range: { start, finish }` (inclusive `CalendarDate`s) is the only control over the dates shown. Days are the only scale; `--ghost-gantt-day-width` sets the column width.                                                                                                                 | Preview owns the range. Fitting 61 days across a sheet means setting the day width for paper.                                                                                                                                                                                                                                                                                                                                                                                            |
| Split at date boundaries         | One instance draws one range. `layoutBar` clips a bar to the range and sets `clippedStart` / `clippedFinish`; the recipe draws a clipped end square and dashed. A task wholly outside the range draws no bar, but its row still renders. The Dates column keeps the full, unclipped dates. | Rendering one `GhostGantt` per sheet, with `range` April 1–May 31 and then June 1–30, gives the example's two sheets. Build prints as two dashed-edge segments, and its Dates cell reads May 24–June 11 on both, which ties them together. Design has no bar on sheet 2 and Review none on sheet 1. This follows from `layoutBar` but has no multi-instance test.                                                                                                                        |
| Repeated task names and headings | Each instance renders its own Task column and its own month and day labels (one month label per month in range, day-of-month numbers per day).                                                                                                                                             | Instance-per-sheet repeats both. Rows that run past one sheet vertically need a repeated header row, which nothing provides.                                                                                                                                                                                                                                                                                                                                                             |
| Theme print defaults (#730)      | The theme host prints the light palette unless `data-ghost-mode` is set. Shadow tokens drop to zero. Toasts and open overlays (dialog, drawer, menus, popovers and others) are hidden. `tests/e2e/theme-print.spec.ts` covers these.                                                       | `ghost-gantt.css` has no `@media print` rule. The row "Edit dates" buttons print. There is no `@page`, `break-*` or `print-color-adjust` anywhere in `packages/`. The docs leave "pagination, repeated table headers, and page layout" to the app.                                                                                                                                                                                                                                       |

Result: the rows, collapse and order are correct today if the print view
reuses `GhostGantt` with the same inputs. What a print preview would still
need is entirely print-specific: a range picker, sheet splitting by date, a
day width for paper, and print rules that remove scrolling, stickiness and
row controls.

## 5. Share or keep local

| Step                              | Recommendation                             | Reason                                                                                                                                                                                                                                                                                                                          |
| --------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Record resolution (filter + sort) | **Keep local** for now; candidate later    | It is an app request in both cases. CSV sends DataTable's `columnFilters` / `globalFilter` and `sorting`; Gantt has no filter or sort model and takes `tasks` already filtered and ordered. The inputs differ in shape, so a shared step would only forward app state. Both examples pass this step today with no library code. |
| Selected-ID resolution            | **Keep local** to DataTable export         | Only CSV has it. The `selection` value (`ids` or `query` minus `excludedIds`) and the server pattern already exist for bulk actions. Export is one more consumer of the same request; it needs `sorting` added, not a new mechanism.                                                                                            |
| Column projection                 | **Keep local** to CSV                      | Gantt print has fixed columns (Task, Dates, Dependencies, timeline). For DataTable the input is the renderer's `columns` array, which is app-held. Whether "no accessor" means "not data" is a CSV contract question (section 6).                                                                                               |
| Hierarchy and collapse            | **Keep local** to Gantt                    | `visibleGanttRows` already does it inside the chart. A print view that reuses `GhostGantt` needs nothing new. Exporting the helper is only justified by a consumer that cannot render `GhostGantt` (for example a Gantt CSV), which neither example has.                                                                        |
| CSV escaping                      | **Keep local** to CSV (decision 7)         | Quoting, line endings and formula guarding are file-format rules with no print counterpart.                                                                                                                                                                                                                                     |
| Date pagination                   | **Keep local** to Gantt print (decision 7) | Splitting a range into sheets and fitting a day width to paper has no CSV counterpart.                                                                                                                                                                                                                                          |

**The second use case that would justify extracting a shared step:** a
DataTable print view, or a Gantt CSV export. Either would put the same
"app-resolved ordered records plus a column list" in front of two outputs of
one component. A DataTable print view in particular would need the same
column projection and the same cross-page record resolution as CSV, with
pagination instead of escaping. Until one of those is requested, the shared
part is app state the app already holds, and an extracted step would add API
without removing code.

## 6. Recommendation {#recommendation}

1. **No shared preparation step.** Both worked examples pass record
   resolution with existing app state and no library code. Revisit when a
   DataTable print view or a Gantt CSV export is requested.
2. **CSV export is a DataTable docs recipe first, not a package API.** Show the
   filtered and selected exports in the
   [server data](../components/data-table.md#server-data) section. The app
   sends filter, sort and selection, then writes the file. A small serializer
   can follow once the contract below is decided, as a utility and not a
   DataTable prop.
3. **Gantt print is a themed print rule plus a docs recipe.** Add an
   `@media print` block to `ghost-gantt.css` that removes the treegrid's
   scrolling and sticky positioning and hides row controls. Document an
   instance-per-sheet print preview that reuses `GhostGantt` with the same
   `tasks` and `expanded` and a sheet `range`. Test it with
   `page.emulateMedia({ media: 'print' })`, following
   `tests/e2e/theme-print.spec.ts`.

### Decisions needed

- **Data columns.** Does "visible data columns" mean "rendered columns with an
  accessor", or should columns opt out explicitly (for example
  `meta`-based, which DataTable never reads today)? The accessor rule drops
  computed text columns that use only a `cell` hook.
- **Cell text.** Should a CSV cell be the raw accessor value or the text the
  screen shows? Slots and `cell` hooks can differ from the raw value.
- **Quoting and line endings.** Quote only when needed (the approved example)
  or always (the billing showcase); CRLF or LF.
- **Formula guarding.** Whether the serializer prefixes cells that start with
  `=`, `+`, `-` or `@`, and if so how that interacts with exact-byte tests.
- **Print range scope.** Whether print preview may show a range wider than the
  current `range` without a second data request (tasks outside the screen
  range are already in `tasks`, so the answer is likely yes, but the app owns
  `tasks`).
