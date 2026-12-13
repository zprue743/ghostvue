# CSV export from a server-backed DataTable (specification)

**Status:** proposed 2026-12-12, awaiting an independent review and
maintainer approval. This note settles the CSV contract that the
[CSV and print exploration](/plans/csv-export-and-print#recommendation) left
open, and specifies a DataTable docs recipe for its two approved actions. It
changes no package code, public API, stylesheet or component specification.
The recipe, its example and its tests are a separate change made against this
note once it is approved.

**Related:** [CSV and print exploration](/plans/csv-export-and-print)
(sections 3 and 6),
[DataTable: load rows from a server](../components/data-table.md#server-data),
[DataTable: select every matching row](../components/data-table.md#select-all-matching),
[DataTable specification](/specs/data-table),
[executable examples](../contributing/examples.md).

## 1. Decision and scope {#scope}

The exploration's recommendations 1 and 2 are taken as written:

- **No shared preparation step** with Gantt print. CSV escaping and record
  projection stay local to this recipe. Revisit when a DataTable print view
  or a Gantt CSV export is requested.
- **A docs recipe, not a DataTable feature.** No prop, no built-in export
  button and no change to `GhostDataTable`, its composable or its types.

The exploration's fixed decisions (its section 1, items 1 to 3 and 7) are
inputs here, not reopened: the default action exports every filtered record
across pages; a separate action exports the selected records and its label
names that scope; the app resolves records the table has not loaded; the
file holds the visible data columns in their current order.

This is a planning note rather than an amendment to the
[DataTable specification](/specs/data-table) because DataTable's own contract
does not change. Every input the export needs is already public app state
(exploration section 3), and the
recipe only reads it. A section in the DataTable specification would describe
code the component does not contain. `pnpm specs:check` also validates every
`docs/components/*-spec.md` as a component specification, so a separate
`csv-export-spec.md` is not an option.

Out of scope: a serializer in a published package (see
[section 6](#serializer)), streaming or background export jobs, export of a
local (client-side) table, the billing showcase's `invoiceCsv`, Gantt print,
and any column-visibility or column-order state in DataTable.

## 2. Columns {#columns}

The file's columns come from the array the app passes to the renderer's
`columns` prop (for example `GhostDataTablePreset`), in that order. That
array is the only record of which columns are visible and in what order,
because DataTable has no visibility state and reorder is a non-goal. The
recipe takes the same array; it never reads the root `columns` order.

For each column id in that array, in order, the recipe finds the root
`DataTableColumnDef` with that id and decides:

| Column                                                                     | In the file?                                        |
| -------------------------------------------------------------------------- | --------------------------------------------------- |
| Has `accessorKey` or `accessorFn`                                          | Yes, unless its export option sets `include: false` |
| No accessor, export option has `text`                                      | Yes, with that text                                 |
| No accessor and no `text` (an action column, or a `cell`-only text column) | No                                                  |
| Selection and expansion columns the preset adds                            | No (they are never in `columns`)                    |
| Root columns missing from the renderer's array                             | No (hidden)                                         |

The accessor rule is the same one DataTable already uses for sorting and the
global filter (`hasAccessor` in `data-table-processing.ts`), so the file's
data columns are the columns the table treats as data. A computed text
column that renders only through a `cell` hook is left out by default. To
include it, the app gives it a `text` export option (below), or an
`accessorFn` if the table should also sort and filter by it.

**Export options** are a map from column id to an optional object, kept by
the app beside its column definitions and passed to the recipe:

```ts
interface CsvColumnOption<TData> {
  /** `false` leaves an accessor column out of the file. */
  include?: boolean
  /** Header cell. Defaults to the column's `header`, then its `id`. */
  header?: string
  /** Cell text, replacing the accessor value. */
  text?: (row: TData) => string
}

type CsvColumnOptions<TData> = Readonly<
  Record<string, CsvColumnOption<TData> | undefined>
>
```

The map is separate from `DataTableColumnDef['meta']` on purpose. `meta` is
`Record<string, unknown>` and DataTable never reads it, so export options in
`meta` would need runtime checks in every app, and an export convention
would sit on a type that promises to stay opaque. A key in the map that
names no root column throws when the export runs, so a renamed column fails
the recipe's test instead of silently dropping out of the file.

## 3. Cell text {#cell-text}

A cell holds the **raw accessor value**, converted by fixed rules, not the
text the screen shows. Slots and `cell` hooks may format, abbreviate or
localize a value; the file keeps the value so a spreadsheet can sort and
sum it. A column that needs the screen text, or a different text, uses the
`text` option, which replaces the accessor value for that column.

| Accessor value                             | Cell text                                      |
| ------------------------------------------ | ---------------------------------------------- |
| `undefined` or `null`                      | empty                                          |
| string                                     | the string, then the formula guard (section 4) |
| finite number                              | `String(value)` (no locale, no grouping)       |
| `NaN`, `Infinity`, `-Infinity`             | empty                                          |
| bigint                                     | `String(value)`                                |
| boolean                                    | `true` or `false`                              |
| `Date`                                     | `toISOString()`                                |
| anything else (objects, arrays, functions) | throws, naming the column id                   |

A `text` result is treated as a string, including the formula guard.
Throwing for objects is deliberate: `String()` would write
`[object Object]` into the file, and a value such as a `CalendarDate` has
more than one reasonable text form. The app picks one with `text`, for
example `text: (row) => row.due.toString()`. `Date` matches the convention
`DataTableSelectionQuery` already uses for dates.

## 4. File format {#format}

The recipe writes RFC 4180 CSV with these choices:

- **Separator:** comma.
- **Quoting only when needed.** A field is quoted when it contains a comma,
  a double quote, a carriage return or a line feed. An embedded double quote
  is doubled. Leading and trailing spaces are kept and do not trigger
  quoting. This matches the approved example in the exploration
  (`Owner,Title`, not `"Owner","Title"`).
- **Line endings:** CRLF after every record, **including the last one**.
  Line breaks inside a quoted field are written as they are in the value.
- **Header:** always one header record, also when no records match.
- **Formula guard.** A field from a string (an accessor string, a `text`
  result or a header) whose first character is `=`, `+`, `-`, `@`, a tab or
  a carriage return gets a single quote (`'`) in front, and is then quoted if
  the rule above requires it. Numbers, booleans and dates are never guarded:
  `-3` from a number is data, not a formula. This is the
  [OWASP CSV injection](https://owasp.org/www-community/attacks/CSV_Injection)
  guard. The cost is visible: a title such as `-1 day offset` exports as
  `'-1 day offset`. Issue titles and other free text come from people
  outside the reader's control, so the guard is on by default and has no
  per-column switch in this recipe.
- **Encoding:** the serializer returns a JavaScript string. The download
  step encodes it as UTF-8 and puts a byte order mark (`EF BB BF`) in front,
  so spreadsheet apps that guess the encoding read text such as an em dash
  (`—`) correctly. The download's media type is `text/csv;charset=utf-8`.

**Exact-byte tests stay stable** because every rule is a pure function of
the records and the column list: no locale formatting, no time stamps in the
content, a fixed record terminator and a guard with no options. Tests compare
the serializer's string with the expected string, and the downloaded bytes
with the BOM plus that string encoded as UTF-8. The file name is the app's
choice and is not part of the expected output.

## 5. Export requests {#requests}

Both actions ask the server for the records; the file is always built in the
browser from the response, with the same column definitions the table uses.
The table never resolves records and the recipe never builds a file from the
rows the table has loaded, even when every selected row is on the current
page, so the file reflects the server's current data and authorization in
both actions.

Each request sends `sorting` (the table's committed `sorting`, in priority
order) so the server returns records in the order the reader sees when
paging. The server applies the same order and the same tiebreaker it uses for
table pages; with an empty `sorting` it uses its default page order. The
order of `ids` (the order the reader checked rows) never sets the file's
order.

### 5.1 Filtered records {#filtered}

```ts
{
  scope: 'filtered',
  columnFilters, // committed DataTableColumnFilter[]
  globalFilter,  // committed global filter
  sorting,       // committed DataTableColumnSort[]
}
```

These are the values of the last `stateChange` payload's `query`, without
`pagination`. The server returns every matching record.

### 5.2 Selected records {#selected}

Branch on `selection.mode`, as the
[bulk action](../components/data-table.md#select-all-matching) does:

```ts
// mode: 'ids' (also the legacy selectedRowIds v-model)
{ scope: 'selected', ids: selection.ids, sorting }

// mode: 'query'
{
  scope: 'selected',
  filter: selection.query,
  excludeIds: selection.excludedIds,
  expectedCount: selection.matchCount,
  expectedCountExact: selection.matchCountExact,
  sorting,
}
```

- **IDs not loaded.** The server loads every listed ID, whichever page it is
  on. It leaves out IDs that no longer exist or that the reader may no longer
  read, and returns how many it left out. The app writes the file from the
  records it received and says how many were left out
  ("Exported 3 of 4 selected records. 1 no longer exists.").
- **Query mode.** The server evaluates `filter` minus `excludeIds` when the
  export runs, as it does for bulk actions. Membership may have changed since
  the reader opted in. When `expectedCountExact` is `true` and the count
  differs from `expectedCount`, the app still writes the file and reports both
  counts. The counts are a drift check only.
- `queryKey` is sent as correlation metadata if the app uses one; it never
  changes which records are exported.

### 5.3 Shared rules {#request-rules}

- **Actions and labels.** "Export filtered (240)" uses the table's current
  `rowCount`, prefixed with "about" when `rowCountExact` is `false`.
  "Export selected (4)" uses the table's live `selectedCount` and
  `selectedCountKind` (the composable's return, or the preset's bulk-action
  slot props), never the frozen `matchCount`: no prefix for `'exact'`,
  "at least" for `'atLeast'` and "about" for `'estimate'`, as in the
  [DataTable counts](/specs/data-table#query-selection-counts). `matchCount`
  and `matchCountExact` are sent only as the drift check in 5.2. The
  selected action is disabled only for an `ids` selection with no ids. A
  `query` selection is never treated as empty, even when `selectedCount` is
  0, because that count is a lower bound or an estimate; the server's
  response decides, and an empty result downloads a header-only file. Both
  are native buttons.
- **While an export runs,** both actions are disabled and the table stays
  usable. An export is not a `stateChange` and does not use
  `useGhostDataTableServerRequest()`; a second export cannot start until the
  first ends, so there is no stale response to guard.
- **Status.** The result ("Exported 240 records.", a partial result as in
  5.2, or the server's rejection) is announced through a polite live region
  next to the actions, and stays visible until the next export.
- **Limits.** The server may refuse an export that is too large. The app
  shows the refusal and writes no file. Streaming and background jobs are out
  of scope.
- **No match.** A response with no records still downloads a file with only
  the header record.

## 6. Serializer {#serializer}

**No serializer ships in a published package for now.** The recipe's
serializer is docs example code. Two functions are enough:

```ts
/** Section 2: the file's columns, in renderer order. Throws on an unknown option key. */
function csvColumns<TData>(
  rootColumns: readonly DataTableColumnDef<TData>[],
  renderedIds: readonly string[],
  options?: CsvColumnOptions<TData>,
): CsvColumn<TData>[]

/** Sections 3 and 4: header plus one record per row, CRLF-terminated. */
function toCsv<TData>(
  rows: readonly TData[],
  columns: readonly CsvColumn<TData>[],
): string
```

`CsvColumn` is a private type of the recipe (header text plus a function
from a row to its cell). `accessorFn` receives the row's position in the
response as its `index` argument.

Why not a package utility now: the exploration found one caller (this
recipe), and the billing showcase's writer serves a different, local table.
A utility would add public API, a Changeset and an API report entry for code
that fits in about forty lines of an example. The rules above are written so
that the example code can move unchanged into a package later. Promote it
when a second caller needs the same rules, such as a Gantt CSV export, a
DataTable print view or a showcase that adopts it: export it from
`@ghostvue/vue`, the entry apps already import DataTable from, with the
pure function itself in `@ghostvue/shared` (no Vue dependency), which the
[package boundaries](../architecture/package-boundaries.md) allow `vue` to
use. `shared` and `core` are internal, so apps cannot import from them
directly.

**Public API change:** none. **Changeset:** none; only docs and example code
change, and neither is published.

## 7. Worked examples {#worked-examples}

### 7.1 Fixture {#fixture}

The exploration's fixture, extended so every rule above is exercised:

- Records `1` to `260` with `number`, `owner`, `title`, `status` and
  `internalNotes`. Records 1–240 have `status: 'open'`, records 241–260
  `status: 'closed'`.
- By default, record `n` has `owner` = `['Avery', 'Bo', 'Chen', 'Dia', 'Eli'][(n - 1) % 5]`,
  `title` = `` `Issue ${n}` `` and `internalNotes` = `` `note ${n}` ``.
  These records differ from the default:

  | `number` | `owner`   | `title`                                    | Exercises                       |
  | -------- | --------- | ------------------------------------------ | ------------------------------- |
  | 7        | `Avery`   | `Fix export, then retry`                   | quoting for a comma             |
  | 31       | `Bo`      | `Review "Open issues" label`               | doubled quotes                  |
  | 58       | `Chen`    | `Follow up on print preview`               | —                               |
  | 92       | `Dia`     | `Check date headings`                      | —                               |
  | 120      | `Zoe`     | `=HYPERLINK("http://example.test","Open")` | guard, then quoting             |
  | 121      | (default) | `-1 day offset in due dates`               | guard without quoting           |
  | 122      | (default) | `Line one` LF `line two`                   | line feed inside a quoted field |
  | 124      | `null`    | `Triage unowned import — batch 2`          | empty cell; UTF-8               |

- Root columns: Number (`accessorKey: 'number'`), Owner (`'owner'`), Title
  (`'title'`), Status (`'status'`), Internal notes (`'internalNotes'`) and
  Actions (a `cell` hook with buttons, no accessor). The renderer's `columns`
  is `['owner', 'title']`. No export options.
- Server table: `manualPagination`, `manualFiltering`, `manualSorting`, 25
  rows per page, `columnFilters: [{ id: 'status', value: 'open' }]`,
  `sorting: [{ id: 'number', desc: false }]`. The server's tiebreaker is
  `number` ascending. Title order compares UTF-16 code units.

### 7.2 Export 240 filtered records {#example-filtered}

Request: `{ scope: 'filtered', columnFilters: [{ id: 'status', value: 'open' }], globalFilter: null, sorting: [{ id: 'number', desc: false }] }`.
The file has one header record and 240 data records (records 241–260 are
filtered out; Number, Status, Internal notes and Actions are not in the
renderer's array). Its first records, the records around the special cases,
and its end are, with `␍␊` for CRLF and a real line break for the line feed
inside record 122:

```text
Owner,Title␍␊
Avery,Issue 1␍␊
Bo,Issue 2␍␊
…
Eli,Issue 6␍␊
Avery,"Fix export, then retry"␍␊
Chen,Issue 8␍␊
…
Dia,Issue 119␍␊
Zoe,"'=HYPERLINK(""http://example.test"",""Open"")"␍␊
Avery,'-1 day offset in due dates␍␊
Bo,"Line one
line two"␍␊
Chen,Issue 123␍␊
,Triage unowned import — batch 2␍␊
Eli,Issue 125␍␊
…
Dia,Issue 239␍␊
Eli,Issue 240␍␊
```

Every record not shown is `<default owner>,Issue <n>␍␊`. The serializer's
string is 3,755 UTF-16 code units and 3,757 bytes as UTF-8, SHA-256
`97c77fe60ecf1b6229b7ca91a1e493772ef76b72615a526ba12825977c2fe808`. The
download (BOM plus the string) is 3,760 bytes, SHA-256
`cbf399f637b37e46d85fb0f8ce80f6d02a08ae94e6d3fa6e00571d80e0c44bfa`.

### 7.3 Export 4 selected records across four pages {#example-selected}

The reader checks issues 92, 7, 58 and 31, in that order, on pages 4, 1, 3
and 2. Request: `{ scope: 'selected', ids: [92, 7, 58, 31], sorting: [{ id: 'number', desc: false }] }`.
The server loads all four, three of them from pages the table has not
loaded, and returns them in `number` order. The file is the exploration's
approved example, with CRLF terminators:

```text
Owner,Title␍␊
Avery,"Fix export, then retry"␍␊
Bo,"Review ""Open issues"" label"␍␊
Chen,Follow up on print preview␍␊
Dia,Check date headings␍␊
```

As a JavaScript string:
`"Owner,Title\r\nAvery,\"Fix export, then retry\"\r\nBo,\"Review \"\"Open issues\"\" label\"\r\nChen,Follow up on print preview\r\nDia,Check date headings\r\n"`.
That is 138 bytes, SHA-256
`c669b34624145272fc0ce9a1b39c8eb40baa29415ac554e674b1f6682244b3d9`; the
download is 141 bytes, SHA-256
`775179e2b0ea49147062e413a2032025b8f9d901d208dd65026f4cebef9fcb09`.

**Sorting is sent with the selection.** With the same selection and
`sorting: [{ id: 'title', desc: false }]`, the records come back as Dia,
Avery, Chen, Bo:

```text
Owner,Title␍␊
Dia,Check date headings␍␊
Avery,"Fix export, then retry"␍␊
Chen,Follow up on print preview␍␊
Bo,"Review ""Open issues"" label"␍␊
```

138 bytes, SHA-256
`a8b67cd0595da0f905140637c26c040da4d5edf521ea66b7ec7d14ccabade7f7`; the
download is 141 bytes, SHA-256
`6b1549687aefff9dc0caa370c7fbebe542f89bfbd28815fd7fefa895901bfa91`.

These strings and hashes were produced by a minimal implementation of
sections 2 to 4 run over the fixture above.

## 8. Implementation change {#implementation}

One pull request, after approval:

- `docs/components/data-table.md`: a CSV export recipe in
  [Load rows from a server](../components/data-table.md#server-data), next to
  [Select every matching row](../components/data-table.md#select-all-matching),
  linking here for the rules.
- A DataTable example with both actions over the fixture in
  [section 7.1](#fixture), with its registry entry, following
  [executable examples](../contributing/examples.md). The fixture server is
  in-memory example code.
- Tests: unit tests of the serializer rules (quoting, doubled quotes, line
  breaks in a field, CRLF on every record, the guard and its exceptions, each
  row of the [cell text](#cell-text) table, an unknown option key, a header-only
  file), and a browser test that triggers both downloads
  (`page.waitForEvent('download')`) and compares the files with
  [section 7](#worked-examples) byte for byte, including the sorted-by-title
  variant. The browser test also checks the selected action's disabled
  state and the live-region text.
- A pointer from the [exploration](/plans/csv-export-and-print#recommendation)
  to the recipe, replacing the pointer to this note if useful.
- No package, Changeset or bundle budget change.

## 9. Verification against the code {#verification}

Checked against `master` at `8f89227`:

- `DataTableColumnDef` has `id`, `header`, `accessorKey`, `accessorFn`,
  `cell` and an opaque `meta` that DataTable never reads
  (`packages/vue/src/ghost-data-table.ts`). There is no visibility or kind
  flag. `hasAccessor` is in `packages/vue/src/data-table-processing.ts`.
- `DataTableQueryState` holds `sorting`, `columnFilters`, `globalFilter` and
  `pagination`. `DataTableSelectionQuery` holds only `columnFilters` and
  `globalFilter` and stores dates as ISO strings; `DataTableSelection` is
  `{ mode: 'ids', ids }` or `{ mode: 'query', query, excludedIds, matchCount, matchCountExact, queryKey? }`.
- The bulk-action request shape in
  [Select every matching row](../components/data-table.md#select-all-matching)
  (`ids`, or `filter`, `excludeIds`, `expectedCount`, `expectedCountExact`)
  is reused here with `scope` and `sorting` added.
- `invoiceCsv` (`apps/docs/showcases/billing-ops/invoices.ts`) quotes every
  field, joins records with CRLF and ends without one, and has no guard. It
  is left as it is (out of scope); its output differs from this format.

## 10. Approval {#approval}

Not approved. Approval follows the repository's practice for specifications:
an independent review whose recommended changes are all applied, then a
maintainer's approval recorded in the status line above with a link to the
pull request. Until then, the recipe is not started.
