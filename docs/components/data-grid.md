# GhostDataGrid

`GhostDataGrid` is an editable data grid that follows the
[APG data grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/). It
renders a native table with `role="grid"`, one `Tab` stop, arrow-key movement
between cells, and a labeled single-line text editor on the cells you mark
editable. You own the rows: the grid never sorts, clones, or writes `data`. It
proposes a changed value through `editRequest`, and your app accepts it by
updating `data` or rejects it through `cellErrors`.

Import it from `@ghostvue/vue`. It is headless: style it through the
[styling hooks](#styling). The full contract is the
[GhostDataGrid specification](/specs/data-grid).

<GhostExample id="data-grid/estimate-editor" />

Tab into the grid, move to Build's Estimate, and press `Enter`. Type `8` and
press `Enter` again. The app saves the value and re-sorts the rows, and focus
follows Build's Estimate to its new row. Try `30` to see a rejection: the cell
keeps its value and shows, describes, and announces the reason.

## DataGrid or DataTable {#grid-or-table}

Use [`GhostDataTable`](./data-table.md) for reading and acting on records:
sorting, filtering, pagination, selection, and detail rows. It keeps native
table semantics, and `Tab` moves through the controls you render.

Use `GhostDataGrid` when people edit values in place and move between cells
like a spreadsheet. A grid is one composite widget: `Tab` enters and leaves
it, and the arrow keys move inside it. Do not wrap a read-only list in a grid
to get arrow keys; screen reader users then lose the table reading commands
they expect from a plain table.

## Define rows and columns {#basic}

<GhostExample id="data-grid/basic" />

Every grid needs `data`, `columns`, `getRowId`, and an accessible name
(`aria-label` or `aria-labelledby`). `getRowId` must return an ID that stays
the same across saves and reorders: focus and open drafts follow it. Column
`id` values must be unique too.

Mark one column `rowHeader: true` so each row has a `rowheader` cell. Editors
are named from it ("Estimate, Build") and screen readers announce it when
moving down a column. Columns read their value with `accessorKey` or
`accessorFn`; `cell` renders custom display content.

Provide the `empty` slot. When there are no rows or columns, the grid itself
becomes the named `Tab` stop and describes itself with that content.

## Edit a cell {#editing}

Set `editable: true`, or a function of the row, on a column. On an editable
cell, `Enter`, `F2`, or a second press on the already active cell opens the
editor with the whole value selected.

- `Enter` closes the editor, returns focus to the cell, and then emits
  `editRequest` once, but only when the text changed.
- `Escape` discards the draft and returns focus to the cell. It is
  default-prevented, so an enclosing dialog stays open; a second `Escape` in
  navigation reaches the dialog.
- `Tab` and `Shift+Tab` emit a changed draft once and move focus out of the
  grid, as in a form. The edited cell becomes the re-entry target.
- Clicking or tapping anywhere else discards the draft and leaves focus where
  the press put it.

`editRequest` carries `{ rowId, columnId, previousValue, draftText }`. Parse
`draftText` yourself. The editor starts from `toDraftText(value, row)`, which
defaults to `String(value)`; "changed" means the text differs from that
starting text.

## Accept or reject an edit {#accept-reject}

<GhostExample id="data-grid/rejected-edit" />

To accept, replace `data` with a new array that holds the new value. You may
reorder it; the grid follows the edited cell by its row and column IDs.

To reject, leave `data` alone and add a `cellErrors` entry with
`{ rowId, columnId, message }`. Write the message as a full sentence that
names the row, such as "Test estimate not saved: a task can take at most 20
days." The grid shows it in the cell, links it with `aria-describedby`, sets
`data-invalid="true"`, and announces new entries once through its polite status
element. Remove the entry on the next proposal for that cell. Reopening the
editor starts from the current value in `data`, with `aria-invalid="true"`.

Saves can finish out of order. The estimate example above queues saves per
cell, so the cell always ends with what the server accepted last and a newer
proposal's error is never overwritten by an older save.

## Lock rows and format values {#locked-rows}

<GhostExample id="data-grid/locked-rows" />

`editable: (task) => !task.done` keeps finished tasks read-only. Locked cells
stay reachable with the arrow keys and expose `aria-readonly="true"`; `Enter`,
`F2`, and a second press do nothing on them.

To show "3 days" but edit the raw number, render the display text with `cell`
and keep `toDraftText: (value) => String(value)` for the editor. Set
`editorInputMode: 'numeric'` for a number keypad on touch devices.

## Right-to-left {#rtl}

<GhostExample id="data-grid/rtl" />

The grid reads `dir` from the page. `ArrowLeft` and `ArrowRight` move to the
physical neighbor, so `ArrowLeft` moves forward in an RTL row. `Home` and
`End` follow reading order: `Home` is the rightmost cell. In the editor, arrow
keys move the caret and never the active cell.

## Keyboard

### Navigation mode {#keyboard-navigation}

| Key                 | Action                                                                                                           |
| ------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `Tab` / `Shift+Tab` | Enter the grid on the remembered cell (first data cell on first entry, or the empty grid), or leave it.          |
| `ArrowRight`        | Physical right-hand neighbor in the row. Stops at the edge.                                                      |
| `ArrowLeft`         | Physical left-hand neighbor in the row. Stops at the edge.                                                       |
| `ArrowDown`         | Same column, next row. Stops on the last row.                                                                    |
| `ArrowUp`           | Same column, previous row. Stops on the first row.                                                               |
| `Home` / `End`      | First or last cell of the row in reading order.                                                                  |
| `Ctrl+Home`         | First cell of the grid. `Ctrl` on every platform, including macOS.                                               |
| `Ctrl+End`          | Last cell of the grid.                                                                                           |
| `Page Down`         | Same column, forward by one fewer than the number of fully visible rows (at least one). Clamped to the last row. |
| `Page Up`           | Same column, back by the same step. Clamped to the first row.                                                    |
| `Enter` / `F2`      | Open the editor on an editable cell. Nothing on a read-only cell.                                                |

Every movement reveals its target. `Space`, letters, `Delete`, `Backspace`,
`Escape`, `Shift`+arrows, and `Cmd` (Meta) chords are left to the browser:
they never move the active cell or open an editor.

### Edit mode {#keyboard-edit}

| Key                   | Action                                                                         |
| --------------------- | ------------------------------------------------------------------------------ |
| Arrows, `Home`, `End` | Move the caret and select text. The grid does not move between cells.          |
| `Enter`               | Close the editor, return focus to the cell, then propose a changed draft once. |
| `Escape`              | Discard the draft and return focus to the cell.                                |
| `Tab` / `Shift+Tab`   | Propose a changed draft once and leave the grid in that direction.             |

While an IME composition is active, `Enter` and `Escape` belong to the IME:
confirming a composition never submits, and cancelling one never discards the
draft.

## Pointer and touch {#pointer}

A completed click or tap on any body cell makes it the active cell and focuses
it, including read-only cells. A press that turns into a scroll, or is
released outside the cell, changes nothing. A second press on the active
editable cell opens the editor, so a double-click opens it but a single tap
never raises the on-screen keyboard by surprise.

## Jump to a cell {#focus-cell}

The template ref exposes `focusCell({ rowId, columnId })`. It moves focus to
that cell in navigation mode, discards an open draft without emitting, and
returns `false` when the cell does not exist. Use it for buttons such as "Go
to first overrun".

## Behavior when data changes {#updates}

- Inserting or reordering rows keeps focus, and an open editor keeps its draft
  and selection.
- Removing the focused row or column moves focus to the next surviving one,
  then the previous one. When every ID is replaced, focus moves to the first
  new row or column. Emptying the grid focuses the named empty grid, and the
  first rows you add move focus to the first cell.
- An open draft is discarded, without emitting, when its row or column is
  removed, the cell becomes read-only, or `toDraftText` for the cell now
  returns different text. A new row object with the same value keeps the
  draft.
- Updates while focus is outside the grid never move focus; they only change
  where `Tab` re-enters.

## Accessibility

- Name every grid with `aria-label` or `aria-labelledby`. Development builds
  warn (`GHOST020`) when neither is present.
- Give each row a row header, or set `editorLabel` on editable columns, so
  every editor has a distinct name. Use `editorLabel` to localize the name,
  for example "Schätzung, Build".
- Write cell errors as complete sentences that make sense when read alone.
- If you place the grid in a scroll container, give that wrapper
  `role="region"`, an accessible name, and `tabindex="0"`. `Page Up` and
  `Page Down` measure the visible rows through it.
- Header cells hold text only; the grid has no sort buttons or other controls
  in its header in this release.
- Automated keyboard and axe checks are not a screen reader review. NVDA with
  Firefox and VoiceOver with Safari reviews are required before the grid is
  promoted from `experimental`.

## Styling hooks {#styling}

| Hook                       | Element                                                              |
| -------------------------- | -------------------------------------------------------------------- |
| `data-part="grid"`         | The `<table role="grid">`. `class`, `style`, and attributes go here. |
| `data-part="row"`          | Header and body rows.                                                |
| `data-part="columnheader"` | Column headers.                                                      |
| `data-part="cell"`         | Body cells, including row headers.                                   |
| `data-part="editor"`       | The text input while a cell is edited.                               |
| `data-part="cell-error"`   | The visible error message inside a cell.                             |
| `data-part="empty"`        | The cell holding the `empty` slot.                                   |
| `data-part="status"`       | The visually hidden status element after the grid.                   |
| `data-active="true"`       | The remembered active cell.                                          |
| `data-editing="true"`      | The cell whose editor is open.                                       |
| `data-readonly="true"`     | Read-only cells.                                                     |
| `data-invalid="true"`      | Cells with a `cellErrors` entry.                                     |

Give cells a visible focus style, for example
`[data-part='cell']:focus-visible { outline: 2px solid currentColor; }`. The
grid renders the table and its status element side by side, so in a
`<style scoped>` block reach its parts through a wrapper with `:deep()`, as
the estimate example does.

## Custom markup {#use-ghost-data-grid}

`useGhostDataGrid` is the escape hatch for apps that must render their own
grid markup. Spread `getGridProps()`, `getRowProps(rowId)`,
`getCellProps(cell)`, and `getEditorProps()` on the matching elements, render
every row and column in the returned order, mount one input only for
`editingCell`, and render `statusMessage` in a polite status element outside
the grid. `GhostDataGrid` is the supported path; custom markup that drops a
bag or reorders cells is unsupported.

## API

<!-- @generated docs-api:vue/ghost-data-grid begin -->

<!-- Source: packages/vue/manifests/ghost-data-grid.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop         | Type                                  | Default  | Description                                                                                              |
| ------------ | ------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------- |
| `cellErrors` | `readonly DataGridCellError[]`        | `"[]"`   | App-controlled messages shown on cells; the grid never adds or clears entries.                           |
| `columns`    | `readonly DataGridColumnDef<TData>[]` | Required | Column definitions in reading order. Column IDs must be unique.                                          |
| `data`       | `readonly TData[]`                    | Required | Consumer-owned rows in display order. Never sorted, cloned, or mutated.                                  |
| `getRowId`   | `DataTableGetRowId<TData>`            | Required | Stable row ID, as in DataTable. Focus and open drafts follow it across reorders. Row IDs must be unique. |

| Event         | Payload               | Description                                                                                                                                                                                               |
| ------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `editRequest` | `DataGridEditRequest` | Proposes a changed draft once, after Enter (the editor has closed and focus is back on the cell) or during Tab/Shift+Tab. Not emitted for unchanged drafts, Escape, focus loss, removal, or invalidation. |

| Slot    | Slot props | Description                                                 |
| ------- | ---------- | ----------------------------------------------------------- |
| `empty` | —          | Accessible empty-state content shown inside the empty grid. |

<!-- @generated docs-api:vue/ghost-data-grid end -->

## Not in this release

Custom cell editors, in-cell buttons, header controls, type-to-edit,
clear-on-`Delete`, selection, treegrid rows, and virtualization are out of
scope for `0.3.0`. See the [specification](/specs/data-grid) for what is
planned to be additive.
