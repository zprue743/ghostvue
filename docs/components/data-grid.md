# GhostDataGrid

`GhostDataGrid` is an editable data grid that follows the
[APG data grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/). It
renders a native table with grid semantics, a single tab stop, arrow-key
movement between cells, and a labeled single-line text editor on the cells you
mark editable. You own the rows: the grid never sorts, clones, or writes them.
It proposes a changed value through `editRequest`, and your app accepts it by
updating `data` or rejects it through `cellErrors`.

Import it from `@ghostvue/vue`. It is headless: apps that use
`@ghostvue/themes` import the opt-in [theme recipe](#theme-recipe), and other
apps style it through the [styling hooks](#styling-hooks). The full contract
is the [GhostDataGrid specification](/specs/data-grid).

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

Every grid needs rows, columns, a row ID function, and an accessible name
from `aria-label` or `aria-labelledby`. The row ID must stay the same across
saves and reorders, because focus and open drafts follow it. Column IDs must be
unique too.

Mark one column as the row header so each row starts with a row header cell.
Editors are named from it ("Estimate, Build"), and screen readers announce it
when moving down a column. The [column options](#column-options) table lists
how a column reads, renders, and edits its value.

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

The [edit request](#edit-request) names the cell and carries the previous
value and the draft text, which your app parses. The editor starts from the
column's `toDraftText` result, the value as a string by default, unless the
cell's `cellErrors` entry hands back rejected text (see
[Accept or reject an edit](#accept-reject)). "Changed" is measured against the
stored value's text, the column's `toDraftText` result for the current value,
not against whatever the editor opened with. After the editor reopens from an
entry's `draftText`, a draft that differs from that text counts as changed
too.

### Type to edit {#edit-on-type}

Set `edit-on-type` to let people replace a value by typing over it, as in a
spreadsheet. In navigation mode on an editable cell:

- A letter, digit or other character opens the editor with that character and
  the caret after it, so the rest of the word follows.
- `Delete` or `Backspace` opens an empty editor. The value itself changes only
  when `Enter` or `Tab` proposes the empty text, and `Escape` brings it back.
- A dead key, or a key that an input method takes, starts composing in an empty
  editor.

`Enter`, `F2` and a second press still open the current text. `Space`,
`Shift+Delete`, `Shift+Backspace` and chords with `Ctrl`, `Cmd` or `Alt` keep
their browser behavior. On macOS that includes characters typed with `Option`,
so press `Enter` first for those. Read-only cells ignore all of these keys.

It is off by default, because an app may use single letters as shortcuts for the
active row. If yours does, skip events that are already handled before you turn
it on:

```ts
function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return
  if (event.key === 'e') archiveActiveRow()
}
```

Mention the keys near the grid, as the example in
[Lock rows and format values](#locked-rows) does. Nothing on screen shows that
typing works.

## Accept or reject an edit {#accept-reject}

<GhostExample id="data-grid/rejected-edit" />

To accept, replace `data` with a new array that holds the new value. You may
reorder it; the grid follows the edited cell by its row and column IDs.

To reject, leave `data` alone and add a `cellErrors` entry with the row ID,
column ID, and a message. Write the message as a full sentence that names the
row, such as "Test estimate not saved: a task can take at most 20 days." The
grid shows it in the cell, references it from the cell's description, marks
the cell `data-invalid="true"`, and announces each new entry once through its
polite status element. Remove the entry when you accept a value for that
cell. Reopening the editor marks it invalid.

By default, reopening starts from the current value. To let people fix a typo
instead of retyping, copy the rejected request's `draftText` into the entry,
as the example above does. While the entry carries `draftText`, every way of
opening that cell's editor starts from that text, wholly selected; `End` or an
arrow key moves to the typo without replacing it. The grid reads the entry
only when the editor opens, so updating the entry while the editor is open
never replaces what the user is typing, and `Escape` discards the session
without touching your entry. Write the message so it says the text was not
saved, because the editor now shows the rejected text rather than the stored
value.

- **Retry.** `Enter` or `Tab` on the reopened text without typing proposes it
  again, with `previousValue` still the stored value.
- **Give up.** Replacing the text with the stored value proposes once, with
  `draftText` equal to the stored value's text. Treat a request that parses to
  the stored value as giving up: remove the entry and skip the save.
- **Clear it.** Remove the entry, or its `draftText`, when you accept a value
  for the cell or apply an external change to it. Otherwise the editor
  reopens from stale text, and `Enter` proposes it against the new value.
- **Leave it out** when the typed text is not worth keeping, such as a
  conflict where the user should start from the new stored value.

`DataGridEditRequest` also has a `draftText` field, so an entry built by
spreading the request, such as `{ ...request, message }`, already carries
`draftText`, and the type check does not flag it. Now that
`DataGridCellError` has a `draftText` field, editors for such entries reopen
from the rejected text. To keep reopening from the current value, list the fields:

```ts
cellErrors.value = [
  ...others,
  { rowId: request.rowId, columnId: request.columnId, message },
]
```

Accepting a save changes the cell's value, and a changed value
[discards an open draft](#updates). If someone reopens a cell while its save
is pending, the finished save would throw away what they are typing. The
estimate example above avoids that: `editable` returns `false` for a cell
until its save settles, and the cell shows the text being saved. Other cells
stay editable, and their drafts survive the reorder. Locking also keeps saves
for one cell in order, because a second one cannot start early.

## Lock rows and format values {#locked-rows}

<GhostExample id="data-grid/locked-rows" />

`editable: (task) => !task.done` keeps finished tasks read-only. Locked cells
stay reachable with the arrow keys and expose `aria-readonly="true"`; `Enter`,
`F2`, a second press, and typing do nothing on them. The example also sets
[`edit-on-type`](#edit-on-type).

To show "3 days" but edit the raw number, render the display text with `cell`
and keep `toDraftText: (value) => String(value)` for the editor. Set
`editorInputMode: 'numeric'` for a number keypad on touch devices.

## Copy and paste ranges {#ranges}

<GhostExample id="data-grid/ranges" />

`useGhostDataGridRanges` lets people select a rectangle of cells, and copy, cut and paste
it, also to and from a spreadsheet. Pass its result to one grid:

```ts
const problem = ref('')
const ranges = useGhostDataGridRanges({
  // Every cell that a paste or a cut changes, in the shape of `editRequest`.
  onEditRequest: ({ edits }) => {
    problem.value = ''
    save(edits)
  },
  onReject: (message) => {
    problem.value = message
  },
})
```

```vue-html
<GhostDataGrid
  :ranges="ranges"
  :data="tasks"
  :columns="columns"
  :get-row-id="(task) => task.id"
  aria-label="Planned hours"
  @edit-request="(request) => save([request])"
/>
<p>{{ problem }}</p>
```

People hold `Shift` with a [key that moves](#keyboard-ranges) or with a click, or drag with a
mouse or pen. `Ctrl+C`, `Ctrl+X` and `Ctrl+V`, or `Cmd` on macOS, then work on the selected
cells. Without a range they work on the active cell. A grid without `ranges` does none of this and
does not load the code.

- **Save a paste as a whole.** One paste is one request. Check all its values, and then save them
  together or change nothing and set [`cellErrors`](#accept-reject), as the example does with a
  number over 40. That way nobody has to find out which half was saved.
- **Where a paste goes.** It starts at the first selected cell. One value fills all selected cells.
  Several values are pasted once, however many cells are selected. The grid never adds rows.
- **Say why nothing was pasted.** If one of the cells can't be edited, or lies past the last
  row or column, the grid changes nothing and calls `onReject` with a sentence for people.
  Screen reader users hear it from the grid. Everybody else sees nothing unless you show it. Use plain text
  for that, without `role="alert"`, `role="status"` or a toast (GhostVue's toasts always speak), or it is read
  out twice. Clear the text when you save the next edit, or it still says "Not pasted" after a paste that worked.
  A cut like that still copies.
- **What is copied** is the text that each editor would open with (`toDraftText`), so copying
  and pasting back changes nothing. A cell that shows "3 days" copies as `3`. Read-only cells
  are copied too.
- **Formulas.** Copied text that starts with `=`, `+`, `-` or `@` can run as a formula in a
  spreadsheet. The grid does not change it, because it would not paste back the same. If people you
  don't trust can write your data, check it when you store it.
- **When the rows change.** A sort, a filter or a new row between the selected ones clears the range, so a
  paste never reaches a cell that nobody selected. New values in the same cells keep it.
- **Buttons for touch.** On a touch screen, dragging scrolls the grid. For touch, and for people who can't
  drag or hold `Shift`, offer buttons. A range stays while focus is on them:

  ```ts
  async function copy() {
    await navigator.clipboard.writeText(ranges.getText())
  }

  async function paste() {
    ranges.pasteText(await navigator.clipboard.readText())
  }

  function selectAllHours() {
    ranges.selectRange(lastCell, firstCell)
  }
  ```

  The browser may refuse both clipboard calls, so catch that and tell people to use the keys. Keep these buttons
  outside the grid: a press on a control in a cell or header makes that active, which clears the range. So does a menu that
  gives focus back to its button there.

- **In a context menu.** A press with the secondary button inside the range keeps it, so your own menu can offer
  the same actions. A menu that focuses a cell itself when it closes should use the active cell of then, because a paste can
  have changed it. On a header, there is nothing to copy, cut or paste.

The [members](#ranges-api) of the result are listed below. [Undo an edit](#undo) shows how to
take back a paste in one step.

## Put controls in cells {#cell-controls}

<GhostExample id="data-grid/cell-controls" />

A cell can hold buttons, links, selects, checkboxes and other controls. Set
`controls: true` on the column, render the controls in `cell`, and bind
`controlTabindex` from its context as the `tabindex` of every one of them:

```ts
{
  id: 'actions',
  header: 'Actions',
  controls: true,
  cell: ({ row, rowId, controlTabindex }) =>
    h(
      GhostButton,
      {
        tabindex: controlTabindex,
        'aria-label': `Archive ${row.title}`,
        onClick: () => archive(rowId),
      },
      () => 'Archive',
    ),
}
```

The arrow keys still move over the cell as one stop. `Enter` or `F2` moves
focus to its first control without pressing it, and `Escape` moves back to the
cell. The grid stays one `Tab` stop, however many controls its rows hold.
Mention these keys near the grid, as the example does.

- **You own the controls.** Name each one after its row, such as "Archive Demo
  video". Its event updates `data` directly, and there is no `editRequest`. A
  `controls` column has no text editor and ignores `editable`.
- **Which ones fit.** Native controls, and `GhostButton`, `GhostLink`,
  `GhostCheckbox`, `GhostSwitch`, `GhostNumberInput`, `GhostSelect`,
  `GhostCombobox`, `GhostDatePicker` and `GhostDropdownMenu`. Bind
  `controlTabindex` on the part that takes focus, such as the select's trigger.
  `GhostSlider` and `GhostTagsInput` manage their own `tabindex` and are not
  supported in a cell.
- **Removing or disabling a control.** When the control with focus goes away or
  becomes disabled, the grid focuses its cell, or the cell that takes the place
  of a removed row. It sees this when it renders the cell again. For state
  inside your own component, call [`focusCell`](#focus-cell), or use
  `aria-disabled` while you save so that the control can keep focus.
- **Popups.** Closing a dialog, menu or popover returns focus to the control
  that opened it. If an action inside the popup removes the row, that control is
  gone, so call `focusCell` on a neighboring row.
- **Errors.** A `cellErrors` entry is shown and announced as on any cell. Set
  `aria-invalid` on the control when the context's `error` is set.

Development builds warn when a column sets both `controls` and `editable`
([`GHOST162`](../warnings.md#ghost162)) and when a control does not follow
`controlTabindex` ([`GHOST163`](../warnings.md#ghost163)).

## Sort and filter in headers {#header-controls}

<GhostExample id="data-grid/header-controls" />

A header can hold buttons, menus and popovers. Render them in the column's
`headerCell`, and bind `controlTabindex` from its context as the `tabindex` of
every one of them:

```ts
{
  id: 'estimate',
  header: 'Estimate',
  accessorKey: 'estimate',
  sort: estimateSort.value, // 'asc', 'desc' or 'none'
  headerCell: ({ label, controlTabindex }) =>
    h(
      GhostButton,
      {
        tabindex: controlTabindex,
        'aria-label': `Sort by ${label}`,
        onClick: toggleSort,
      },
      () => label,
    ),
}
```

As soon as one column has a `headerCell`, `ArrowUp` in the first row moves to the
header of that column. The arrow keys move along all headers, `Enter` or `F2` moves focus
to the first control, and `Escape` moves back to the header. The grid is still one
`Tab` stop, and the first one is still the first data cell. Mention these keys
near the grid, as the example does.

- **You own the order.** The grid never sorts or filters. Pass sorted and filtered rows
  as `data`. `sortDataTableRows` and `filterDataTableRows` from
  [`@ghostvue/core/table`](../tooling/core.md) give the same order as a
  [data table](./data-table.md), also for columns that mix numbers and text.
- **Say how it is sorted.** Set `sort` to `asc` or `desc` on the sorted column, and
  to `none` on the others that can be sorted. It becomes `aria-sort`. Make `columns` a
  `computed`, so that the header updates.
- **The name of the header** is always the column's `header`, so screen readers don't
  read the controls with every cell. Name each control after its column, such as "Filter Owner".
- **Edits in a sorted grid.** Decide when a changed row moves. The example moves it as
  soon as the edit is accepted, and focus follows it.
- **A filter that hides the active row** leaves focus on the control. When no row is left,
  `ArrowUp` in the empty grid goes to the headers, so the filter can still be cleared.
- **Pressing a control** discards an open draft, as any press outside the editor does.

`GHOST163` also warns about header controls that do not follow `controlTabindex`.

## Resize and pin columns {#column-widths-and-pins}

In the [example above](#header-controls), drag the edge of **Task**, or press `Enter` on its
header and then the arrow keys. `columnWidths` and `pinnedColumns` draw what you give them,
and `GhostDataTableColumnResizer` in a `headerCell` changes a width:

```ts
const widths = ref<Record<string, number>>({})

const columns = computed<DataGridColumnDef<Task>[]>(() => [
  {
    id: 'title',
    header: 'Task',
    accessorKey: 'title',
    headerCell: ({ column, label, controlTabindex }) => [
      label,
      h(GhostDataTableColumnResizer, {
        columnId: column.id,
        label: `Width of ${label}`,
        tabindex: controlTabindex,
        widths: widths.value,
        'onUpdate:widths': (next: Record<string, number>) => {
          widths.value = next
        },
        onResizeEnd: () => save(widths.value),
      }),
    ],
  },
  // …
])
```

```vue-html
<GhostDataGrid
  :data="tasks"
  :columns="columns"
  :get-row-id="(task) => task.id"
  :column-widths="widths"
  :pinned-columns="{ title: 'start' }"
  aria-label="Tasks"
/>
```

Both props, the handle and its keys work as in the
[data table](./data-table.md#column-widths-and-pins). That guide also has the
[layout helper](./data-table.md#choose-columns), which stores widths, pins, order and hidden columns
together and takes grid columns too. In a grid:

- **From the first width or pin on, all columns have a fixed width.** The grid is as wide
  as they are together, and a column without a width gets 160 pixels. Put the grid in a box
  that scrolls sideways. A width from [CSS](#column-width) does nothing then.
- **The handle is no `Tab` stop of its own.** `ArrowUp` goes to the header, `Enter` to the handle, and the
  arrow keys change the width. `Escape` goes back to the header.
- **Offer another way than dragging,** such as the buttons in the example. Some people can
  point but not drag.
- **The active cell is never under a pinned one,** whichever element scrolls. You need no
  `scroll-padding` for it.
- **On a narrow screen, nothing is pinned.** Once pinned columns would cover more than half of
  the element that scrolls, they scroll like the others.
- **Pins do not move columns.** Put pinned columns at the edges yourself, or use the helper.
- **An open draft stays** when your code changes the width, pin or place of its column. Pressing
  the handle discards it, like any press on a header control.

The [recipe](#styling) gives pinned cells `--ghost-surface-bg`, which should be the color behind
the grid. Without the recipe, start with this CSS, and add the
[CSS for the handle](./data-table.md#column-widths-and-pins):

```css
.task-grid {
  /* Collapsed borders would scroll away from pinned cells. */
  border-collapse: separate;
  border-spacing: 0;
}

.task-grid [data-pinned] {
  /* Other cells scroll below, so this must not be see-through. */
  background: Canvas;
  z-index: 1;
}

/* Room for the handle. */
.task-grid [data-part='columnheader'] {
  padding-inline-end: 24px;
  position: relative;
}
```

## Align and size columns {#column-layout}

<GhostExample id="data-grid/column-layout" />

### Alignment {#column-align}

Set `align: 'end'` on a numeric column. The grid reflects it as `data-align`
on the column's header, body cells and [total](#total-row), and the [theme recipe](#theme-recipe)
turns it into `text-align`: the header, the values, the total and the editor share one
edge, and an error sentence stays start-aligned so it reads as prose. `start`
and `end` follow the page's direction. Alignment is appearance only; it never
changes reading order or which cell an arrow key reaches.

`text-align` moves text and other inline content, including text inside a
plain block that `cell` returns. It does not move the items of a flex or grid
container, or a box with its own width, so align those yourself, for example
with `justify-content: flex-end`.

`align` adds no number styling. For digits that line up, target the column:

```css
.budget-grid [data-column-id='amount'] {
  font-variant-numeric: tabular-nums;
}
```

### Column width {#column-width}

Every header and body cell carries `data-column-id` with the column's `id`, so
a rule follows its column when the order changes. Set a width on the header
cell, here with a `budget-grid` class on the grid:

```css
.budget-grid [data-part='columnheader'][data-column-id='amount'] {
  inline-size: 8rem;
}
```

- **Automatic layout** is the default, and the width is a preference. The
  browser can widen the column for content that cannot wrap, narrow it when the
  grid is short of room, or stretch it when every column has a width. Leave
  one column without a width to take the spare space.
- **Fixed layout** makes widths exact, whatever the content. The browser uses
  it only when the table has an inline size. The table recipe sets one;
  without that recipe, set it yourself in the same rule:

  ```css
  .budget-grid {
    inline-size: 100%;
    table-layout: fixed;
  }
  ```

Use `rem` or `ch`, so columns grow with the text size and values are not cut
off at 200% text zoom. In a wide grid, a width on a numeric column also keeps
its values near their row headers for people who magnify the page.

Quote the ID in the selector, and prefer simple IDs such as `unit-price` for
columns that CSS targets. An ID with a quote, a backslash or a newline needs
CSS escaping; build selectors from user data only with `CSS.escape`. In a
`<style scoped>` block, reach the cells through a wrapper with `:deep()`, as
the example does.

### Sticky header and pinned column {#sticky}

To pin columns that people can resize, use [`pinnedColumns`](#column-widths-and-pins)
instead of the CSS for a column below. The CSS for the header row works with both.

Keep the header row or a column in view with `position: sticky`. Tell the browser
how much they cover, so that the focused cell is never underneath them: the
pinned column with `scroll-padding` on the scroll container, and the header row with
`scroll-margin` on the cells and what they hold:

```css
.task-scroller {
  max-block-size: 24rem;
  overflow: auto;
  /* The width of the pinned column. */
  scroll-padding-inline-start: 12rem;
}

.task-scroller [data-part='cell'],
.task-scroller [data-part='cell'] * {
  /* The height of the header row. */
  scroll-margin-block-start: 3rem;
}

.task-scroller [data-column-id='task'] {
  background: Canvas;
  inset-inline-start: 0;
  position: sticky;
  z-index: 1;
}

.task-scroller [data-part='columnheader'] {
  background: Canvas;
  inset-block-start: 0;
  position: sticky;
  z-index: 2;
}

.task-scroller [data-part='columnheader'][data-column-id='task'] {
  inline-size: 12rem;
  z-index: 3;
}

/* With `pinnedColumns`: */
.task-scroller [data-part='columnheader'][data-pinned] {
  z-index: 3;
}
```

If your headers hold [controls](#header-controls), don't set
`scroll-padding-block-start` on the container. The headers would lie inside that
padding, and moving along them would scroll the rows.

The background keeps scrolled content from showing through. In a themed app, use
`var(--ghost-surface-bg)`, or the background of the surface that the grid sits
on.

## Show a total row {#total-row}

A column with a `footerCell` adds a total row below the last row. The
[budget above](#column-layout) has one: change an amount, and the total follows.

```ts
const columns: DataGridColumnDef<Expense>[] = [
  {
    id: 'item',
    header: 'Item',
    accessorKey: 'item',
    rowHeader: true,
    footerCell: () => 'Total',
  },
  {
    id: 'amount',
    header: 'Amount',
    accessorKey: 'amount',
    align: 'end',
    editable: true,
    footerCell: ({ rows }) =>
      usd.format(rows.reduce((sum, { row }) => sum + row.amount, 0)),
  },
]
```

- **You add up and format.** `rows` holds every row in `data`, also those that are not in the page. For rows that a
  filter left out, or a sum from a server, use your own state. A function that takes `{ rows }` works in a
  [data table](./data-table.md#total-row) too.
- **Name the row.** Give the `rowHeader` column a `footerCell` such as "Total". Screen readers
  then say it with each sum. Without it, a sum sounds like one more record.
- **For display only.** The arrow keys reach the row, and nobody can edit it. Buttons and links in it are
  not supported. Columns without a `footerCell` get an empty cell. An empty grid has no total row.
- **When it adds up again.** With new `data`, `columns` or `getRowId`, and when state that it reads
  changes. So a draft counts once you accept it. Keep `columns` and `getRowId` out of the template: a function written
  there is a new one at each render, and in a long grid every render would add up all rows again.
- **[Ranges](#ranges)** never include a total. On a total, `Ctrl+C` copies its text as shown.

### Keep the total in view {#sticky-total}

With a [row window](#long-grids) the total row always stays at the bottom. In a scroll container of
your own, make its cells stick, and tell the browser how much they cover. This adds to the CSS for a
[sticky header](#sticky):

```css
.task-scroller [data-part='cell'],
.task-scroller [data-part='cell'] * {
  /* The heights of the header row and of the total row. */
  scroll-margin-block: 3rem 3.25rem;
}

.task-scroller [data-part='footer-cell'] {
  inset-block-end: 0;
  position: sticky;
}
```

As for the header, don't use `scroll-padding` on the container for this. Moving along the totals would then
scroll the rows.

Without the [theme recipe](#theme-recipe), a total that stays in view also needs a background, and has to
lie above the cells under it. This holds with a row window too:

```css
.task-scroller [data-part='footer-cell'] {
  background: Canvas;
  z-index: 2;
}

.task-scroller [data-part='footer-cell'][data-pinned] {
  z-index: 3;
}
```

### Speak a new sum {#speak-total}

The grid doesn't announce a new sum, because people would hear it after every edit. If
yours matters that much, for example when a budget is exceeded, write it into a status element of your own. Keep that element
in the page while it is empty:

```vue
<script setup lang="ts">
const LIMIT = 10_000
const total = computed(() =>
  expenses.value.reduce((sum, { amount }) => sum + amount, 0),
)
</script>

<template>
  <GhostDataGrid … />
  <p role="status">
    <template v-if="total > LIMIT">
      The total is {{ usd.format(total - LIMIT) }} over the budget.
    </template>
  </p>
</template>
```

## Long grids {#long-grids}

<GhostExample id="data-grid/long-list" />

With a row window, only the rows near the visible ones are in the page, so a grid with thousands
of rows opens and scrolls fast. Use it from a few hundred rows on:

```vue
<script setup lang="ts">
const rowWindow = useGhostDataGridRowWindow({ rowHeight: 40 })
</script>

<template>
  <div class="tasks">
    <GhostDataGrid
      :row-window="rowWindow"
      :viewport-attrs="{ class: 'tasks-viewport' }"
      :column-widths="{ name: 280, estimate: 120 }"
      …
    />
  </div>
</template>

<style scoped>
/* The rows scroll in here. */
.tasks :deep(.tasks-viewport) {
  max-block-size: 30rem;
}

/* Exactly `rowHeight`, with padding and border. */
.tasks :deep([data-part='cell']) {
  block-size: 40px;
  box-sizing: border-box;
  overflow: hidden;
  padding-block: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tasks :deep([data-part='columnheader']) {
  background: Canvas;
  inset-block-start: 0;
  position: sticky;
  z-index: 2;
}
</style>
```

The grid then puts its table into an element that scrolls. `viewportAttrs` sets the `class` and
`style` of that element, and everything else still goes to the grid. The element is a region with the
name of the grid, so don't wrap the grid in a scroll container of your own.

- **A limited height.** Without one, every row is in the page, and
  [GHOST164](../warnings.md#ghost164) says so in development.
- **Row height.** By default every row must be exactly `rowHeight` pixels tall, as above. Otherwise
  the rows move while people scroll, and [GHOST165](../warnings.md#ghost165) says so. If rows wrap or
  show [errors](#accept-reject), set `rowHeightMode: 'measured'`. `rowHeight` is then a guess that counts until
  the first rows are measured. In both modes, leave no gap between rows.
- **Column widths.** Set [`columnWidths`](#column-widths-and-pins), or give the grid `table-layout: fixed` and an
  `inline-size`. Otherwise the columns follow the longest text in the page and change while
  people scroll.
- **Sticky header.** The grid sees a header that sticks, and shows the active row below it. You don't need the
  `scroll-margin` from [the section above](#sticky). The same goes for a [total row](#total-row), which the grid keeps at
  the bottom itself. With pinned columns, their headers do need the
  `z-index: 3` from there.
- **From the start.** Pass `rowWindow` in the first render, one for each grid. A later change has no
  effect, and [GHOST166](../warnings.md#ghost166) says so.
- **Keys, [`focusCell`](#focus-cell) and [ranges](#ranges)** reach every row, in the page or not. The active row always
  stays in the page, so an open editor keeps its draft while people scroll. A popup in any other row closes
  when its row goes.
- **Scroll to a row.** `rowWindow.scrollToRow(rowId, { align: 'center' })` shows a row and leaves focus
  where it is. `align` is `nearest` by default, and can be `start`, `center` or `end`. It returns `false` for a row
  that the grid doesn't have.
- **Place.** When rows are added, removed or moved, the first visible row stays where it is. That includes
  a sort: to show the top then, wait for `nextTick()` and call `scrollToRow` with the first row, as the example does.
- **Screen readers** hear the position and the count of all rows, through `aria-rowindex` and `aria-rowcount`.
- **The browser's search and printing** reach only the rows that are in the page. Leave the row window out
  of a grid that people print.

The [options](#row-window-api) are listed below. In tests that run without a layout, such as jsdom, every row is
mounted. [Custom markup](#use-ghost-data-grid) has no row window.

## Right-to-left {#rtl}

<GhostExample id="data-grid/rtl" />

The grid follows the page's direction. Left and right arrows move to the
physical neighbor, so `ArrowLeft` moves forward in a right-to-left row. `Home`
and `End` follow reading order, so `Home` reaches the rightmost cell. In the
editor, arrow keys move the caret and never the active cell.

## Keyboard

### Navigation mode {#keyboard-navigation}

| Key                 | Action                                                                                                           |
| ------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `Tab` / `Shift+Tab` | Enter the grid on the remembered cell (first data cell on first entry, or the empty grid), or leave it.          |
| `ArrowRight`        | Physical right-hand neighbor in the row. Stops at the edge.                                                      |
| `ArrowLeft`         | Physical left-hand neighbor in the row. Stops at the edge.                                                       |
| `ArrowDown`         | Same column, next row. Stops on the last row, or goes on to a [total](#keyboard-total).                          |
| `ArrowUp`           | Same column, previous row. Stops on the first row, or goes on to a [header](#keyboard-headers).                  |
| `Home` / `End`      | First or last cell of the row in reading order.                                                                  |
| `Ctrl+Home`         | First cell of the grid. `Ctrl` on every platform, including macOS.                                               |
| `Ctrl+End`          | Last cell of the grid.                                                                                           |
| `Page Down`         | Same column, forward by one fewer than the number of fully visible rows (at least one). Clamped to the last row. |
| `Page Up`           | Same column, back by the same step. Clamped to the first row.                                                    |
| `Enter` / `F2`      | Open the editor on an editable cell, or move to the first [control](#cell-controls) in the cell.                 |

Every movement scrolls its target into view. Other keys are left to the
browser and never move the active cell or open an editor: `Space`, letters and
delete keys without `edit-on-type`, `Escape`, `Shift` with an arrow without
[`ranges`](#keyboard-ranges), and `Cmd` chords.

With [`edit-on-type`](#edit-on-type), these keys also work on an editable cell:

| Key                    | Action                                                                    |
| ---------------------- | ------------------------------------------------------------------------- |
| A character            | Open the editor with that character in place of the text.                 |
| `Delete` / `Backspace` | Open an empty editor. The value stays until `Enter` or `Tab` proposes it. |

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

### With ranges {#keyboard-ranges}

With [`ranges`](#ranges), these keys also work in navigation mode:

| Key                                                                                     | Action                                                                                                          |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `Shift` with an arrow, `Home`, `End`, `Page Up`, `Page Down`, `Ctrl+Home` or `Ctrl+End` | Move as the key does without `Shift`, and select from where the range started. Never goes to a header or total. |
| The same keys without `Shift`                                                           | Move, and clear the range.                                                                                      |
| `Ctrl+C` / `Cmd+C`                                                                      | Copy the selected cells. Text that is selected on the page goes first.                                          |
| `Ctrl+X` / `Cmd+X`                                                                      | Copy the selected cells, and propose an empty text for each.                                                    |
| `Ctrl+V` / `Cmd+V`                                                                      | Propose the copied values, from the first selected cell on.                                                     |
| `Escape`                                                                                | Clear the range. A dialog around the grid stays open until the next `Escape`.                                   |

In an open editor and in a control, all of these keys belong to that field.

### In a cell with controls {#keyboard-controls}

These keys work while a control in a [`controls`](#cell-controls) cell has focus:

| Key                 | Action                                                                                    |
| ------------------- | ----------------------------------------------------------------------------------------- |
| `Tab` / `Shift+Tab` | Next or previous control in the cell. After the last or before the first, leave the grid. |
| `Escape`            | Return focus to the cell. An open popup closes first, with its own `Escape`.              |
| Other keys          | Belong to the control, including `Enter`, arrows, `Home` and `End`.                       |

The `Enter` that moves focus to a control never presses it, even while it is
held down.

### In the headers {#keyboard-headers}

Once a column has a [`headerCell`](#header-controls), these keys reach the header row:

| Key                        | Action                                                                                                    |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| `ArrowUp`                  | From the first row or the empty grid, go to the header of the column.                                     |
| `ArrowDown`                | From a header, go to the first row, or to the empty grid.                                                 |
| `ArrowLeft` / `ArrowRight` | Previous or next header, also one without controls. Stops at the edge.                                    |
| `Home` / `End`             | First or last header.                                                                                     |
| `Ctrl+Home` / `Ctrl+End`   | First or last data cell, as anywhere in the grid.                                                         |
| `Enter` / `F2`             | Move focus to the first control in the header, without pressing it.                                       |
| `Escape`                   | From a control, return to its header. An open popup closes first.                                         |
| `Tab` / `Shift+Tab`        | From a header, leave the grid. From a control, go to the next or previous one in the header, or leave it. |

`Page Up` stays in the rows and never goes to a header. With [`ranges`](#ranges), these keys do
the same with `Shift` on a header, and select nothing.

### In the total row {#keyboard-total}

Once a column has a [`footerCell`](#total-row), these keys reach the total row:

| Key                                         | Action                                                                                   |
| ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `ArrowDown`                                 | From the last row, go to the total of the column. It stops there.                        |
| `ArrowUp`                                   | From a total, go to the last row.                                                        |
| `ArrowLeft` / `ArrowRight`                  | Previous or next cell of the total row, also an empty one. Stops at the edge.            |
| `Home` / `End`                              | First or last cell of the total row.                                                     |
| `Ctrl+Home` / `Ctrl+End`                    | First or last data cell, as anywhere in the grid.                                        |
| `Page Up`                                   | From a total, go up by a page.                                                           |
| `Tab` / `Shift+Tab`                         | Leave the grid. The next `Tab` into it goes back to the total.                           |
| `Ctrl+C` / `Cmd+C` with [`ranges`](#ranges) | Copy the total as shown. `Ctrl+X` copies it too, and `Ctrl+V` says that nothing changes. |

`Page Down` stays in the rows and never goes to a total. `Enter`, `F2` and typing do nothing on one. With
[`ranges`](#ranges), the movement keys do the same with `Shift` on a total, and select nothing.

## Pointer and touch {#pointer}

A completed click or tap on any body cell makes it the active cell and focuses
it, including read-only cells. A press that turns into a scroll, or is
released outside the cell, changes nothing. A second press on the active
editable cell opens the editor, so a double-click opens it but a single tap
never raises the on-screen keyboard by surprise.

A press on a control in a cell works at once, and its cell becomes the active
cell. The same is true for a control in a header.

A click on a [total](#total-row) makes it active, and discards an open draft as any press outside the editor does.

With [`ranges`](#ranges), a click with `Shift` selects the cells from where the range started. Dragging with a mouse
or pen selects from the pressed cell, or with `Shift` from where the range started. Neither opens an editor. Dragging past an edge scrolls. To select part of
a cell's text, people open its editor, as in a grid without `ranges`.

## Jump to a cell {#focus-cell}

Call `focusCell` on the template ref from a control such as a "Go to first
overrun" button. It moves focus to that cell in navigation mode, discards an
open draft without emitting, and never opens the editor. See the
[template ref](#template-ref) table.

## Undo an edit {#undo}

Your app owns the data, so it owns the history too. Keep each accepted request,
restore its `previousValue` on `Ctrl+Z` or `Cmd+Z`, and show where the change
happened with `focusCell`. `Ctrl+Y` or `Ctrl+Shift+Z` repeats it. With [`ranges`](#ranges), keep
all edits of one paste together, so that one `Ctrl+Z` takes back the whole paste. A `keydown`
listener on the grid is enough:

```ts
type Edits = readonly DataGridEditRequest[]
const undoSteps: Edits[] = []
const redoSteps: Edits[] = []

/** An empty text is no number. `Number('')` would store 0 after a cut. */
const parse = (text: string) => (text.trim() === '' ? null : Number(text))

/** One edit, or all edits of one paste or cut. */
function save(edits: Edits) {
  // Reject what does not parse here, before it enters the history.
  undoSteps.push(edits)
  redoSteps.length = 0
  setValues(edits, (edit) => parse(edit.draftText))
}

function undo() {
  const edits = undoSteps.pop()
  if (!edits) return
  redoSteps.push(edits)
  setValues(edits, (edit) => edit.previousValue)
  show(edits)
}

function redo() {
  const edits = redoSteps.pop()
  if (!edits) return
  undoSteps.push(edits)
  setValues(edits, (edit) => parse(edit.draftText))
  show(edits)
}

function show([first]: Edits) {
  if (first) grid.value?.focusCell(first)
}

function onKeydown(event: KeyboardEvent) {
  if (!event.ctrlKey && !event.metaKey) return
  const key = event.key.toLowerCase()
  if (key !== 'z' && key !== 'y') return
  // The editor and other text fields keep their own undo.
  const target = event.target
  if (target instanceof Element && target.matches('input, textarea')) return
  event.preventDefault()
  if (key === 'y' || event.shiftKey) redo()
  else undo()
}
```

```vue-html
<GhostDataGrid
  ref="grid"
  :ranges="ranges"
  @edit-request="(request) => save([request])"
  @keydown="onKeydown"
/>
```

Offer Undo and Redo buttons outside the grid as well, for people who do not use a
keyboard. The [example with ranges](#ranges) has them, and selects the cells that changed again. If
other people edit the same data, check that a cell still has the value that you are about to take back.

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
  every editor has a distinct name. Use `editorLabel` to rename or localize
  it, for example "Estimate for Build".
- Write cell errors as complete sentences that make sense when read alone.
- If you place the grid in a scroll container of your own, give that wrapper
  `role="region"`, an accessible name, and `tabindex="0"`. `Page Up` and
  `Page Down` measure the visible rows through it.
- Give a [total row](#total-row) a name in the row header column.
- Name every [control in a header](#header-controls) after its column, and set
  `sort` on columns that can be sorted.
- Automated keyboard and axe checks are not a screen reader review. NVDA with
  Firefox and VoiceOver with Safari reviews are required before the grid can
  become `stable`.

## Styling {#styling}

### Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` import the data grid recipe once, next to their
palette and the table recipe (`default.css` includes it), and put the grid
inside a theme scope: `.ghost-theme` on the app, or a `.ghost-themed-scope`
wrapper as in the estimate example above.

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/data-grid.css'
```

With a palette plus `base.css` instead, import the table recipe too. The grid renders the table's `ghost-table-*` classes,
and the table recipe gives it borders, muted header text, and cell padding
that follows the density.

```ts
// main.ts
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/base.css'
import '@ghostvue/themes/recipes/table.css'
import '@ghostvue/themes/recipes/data-grid.css'
```

The recipe is opt-in: neither `default.css` nor any import from
`@ghostvue/themes` loads it, so a grid you already style keeps its look until
you add the import. Outside a theme scope it does nothing. Every rule is in the
`ghostvue-theme` layer with zero specificity, so your own rules win.

In 0.9.0 and earlier, import it after
`@ghostvue/themes/default.css`. Later versions take [any order](../themes/default.md#opt-in-recipe-order).

- **Focus.** The focused cell, header or total, the cell whose editor is open, and a
  focused empty grid get the token focus ring, drawn inside the box so a neighboring
  cell or your scroll region never clips it. The remembered `data-active`
  cell gets no ring while focus is elsewhere.
- **Editor.** The editor fills the cell and takes its font and line height,
  with no border, padding, or background, so opening it does not make a
  single-line row taller or move the columns. A row whose height comes from
  wrapped display text can get shorter while it edits one line. The editor
  inherits the grid's small type size; iOS Safari zooms the page when an
  input under 16 CSS pixels takes focus, so raise the grid's `font-size` if
  that matters to your app.
- **Alignment.** A column's [`align`](#column-align) sets the text alignment of
  its header, values, total and editor. The error sentence stays start-aligned.
- **Invalid.** A cell with a `cellErrors` entry gets a danger border on its
  inline-start edge without moving its content, and the error sits on its own
  line in the danger text color. The sentence is the primary cue, so the
  state does not rely on color alone. It wraps in the width the column already
  has, and an unbroken URL or ID breaks inside the cell, so an error makes its
  row taller and leaves the columns in place (the border of an error in the
  first column takes 1 CSS pixel from them). Give a narrow column a
  [width](#column-width) if its errors wrap to too many lines.
- **Selected.** The cells of a [range](#ranges) get the tint of a selected table row
  and a thin frame each, so the range shows without color too.
- **Total row.** Totals are semibold below a line, and opaque, so that rows can scroll under them.
- **Read-only.** Read-only cells keep the same text color as editable cells;
  editable cells show a text cursor on hover.
- **Empty.** The empty state is muted and centered.
- **Size.** Cells are at least 24 CSS pixels tall at every density, so the
  second tap that opens the editor has a 24×24 target.
- **Narrow layouts.** Without a [row window](#long-grids), the grid creates no scroll container. Wrap it in a
  named, focusable region (see [Accessibility](#accessibility)); the
  `ghost-table-scroll-container` class styles that wrapper.
- **Modes.** Colors come from semantic tokens, so light and dark modes and
  every palette apply; logical properties mirror under `dir="rtl"`. Under
  forced colors the ring and the frames of selected cells use `Highlight`, and the
  invalid border `CanvasText`. Nothing animates.

### Styling hooks {#styling-hooks}

| Hook                       | Element                                                              |
| -------------------------- | -------------------------------------------------------------------- |
| `data-part="grid"`         | The `<table role="grid">`. `class`, `style`, and attributes go here. |
| `data-part="row"`          | Header, body and total rows.                                         |
| `data-part="columnheader"` | Column headers.                                                      |
| `data-part="cell"`         | Body cells, including row headers.                                   |
| `data-part="footer-cell"`  | Cells of the total row.                                              |
| `data-part="editor"`       | The text input while a cell is edited.                               |
| `data-part="cell-error"`   | The visible error message inside a cell.                             |
| `data-part="empty"`        | The cell holding the `empty` slot.                                   |
| `data-part="status"`       | The visually hidden status element after the grid.                   |
| `data-part="viewport"`     | With a `rowWindow`: the element around the table that scrolls.       |
| `data-active="true"`       | The remembered active cell.                                          |
| `data-editing="true"`      | The cell whose editor is open.                                       |
| `data-readonly="true"`     | Read-only cells and `controls` cells.                                |
| `data-invalid="true"`      | Cells with a `cellErrors` entry.                                     |
| `data-column-id`           | Header, body and total cells: the column's `id`, exactly as given.   |
| `data-align`               | The same cells of a column with `align`: `start` or `end`.           |
| `aria-selected="true"`     | The cells of a range, in a grid with `ranges`.                       |

### Without `@ghostvue/themes` {#consumer-css}

Apps that do not use `@ghostvue/themes` style the grid from these hooks. Give
cells a visible focus style, keep the editor from growing the row, put errors
on their own line without widening the column, and turn `data-align` into
`text-align`, for example:

```css
.estimate-editor :deep([data-part='cell']) {
  padding: 0.25rem 0.75rem;
}

.estimate-editor :deep([data-part='cell']:focus-visible) {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}

/* Only with `ranges`. Not color alone. */
.estimate-editor :deep([aria-selected='true']:not(:focus-visible)) {
  background: color-mix(in srgb, Highlight 20%, Canvas);
  outline: 1px solid Highlight;
  outline-offset: -1px;
}

.estimate-editor :deep([data-part='editor']) {
  border: 0;
  font: inherit;
  inline-size: 0;
  min-inline-size: 100%;
  padding: 0;
  text-align: inherit;
}

.estimate-editor :deep([data-part='cell-error']) {
  display: block;
  font-size: 0.875em;
  inline-size: 0;
  min-inline-size: 100%;
  overflow-wrap: anywhere;
  text-align: start;
}

.estimate-editor :deep([data-align='start']) {
  text-align: start;
}

.estimate-editor :deep([data-align='end']) {
  text-align: end;
}
```

The grid renders the table and its status element side by side, so in a
`<style scoped>` block reach its parts through a wrapper with `:deep()`, as
above.

<!-- @generated docs-api:styling/ghost-data-grid begin -->

<!-- Source: styling in packages/vue/manifests/ghost-data-grid.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component       | Hook                             | Description                                                                                                                                                             |
| --------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostDataGrid` | `data-part="grid"`               | The &lt;table role="grid"&gt;. Consumer class, style, and other attributes land here.                                                                                   |
| `GhostDataGrid` | `data-part="row"`                | Header, body and total rows.                                                                                                                                            |
| `GhostDataGrid` | `data-part="columnheader"`       | Column header cells. With headerCell on a column they hold its controls, and all of them take part in the arrow keys.                                                   |
| `GhostDataGrid` | `data-part="cell"`               | Body cells, including the row header column (role rowheader).                                                                                                           |
| `GhostDataGrid` | `data-part="footer-cell"`        | Cells of the total row, which is there while a column has a footerCell and data has a row.                                                                              |
| `GhostDataGrid` | `data-part="editor"`             | The labeled text input rendered inside a cell while it is edited.                                                                                                       |
| `GhostDataGrid` | `data-part="cell-error"`         | Visible cellErrors message inside the cell, referenced by aria-describedby.                                                                                             |
| `GhostDataGrid` | `data-part="empty"`              | The cell holding the empty slot when there are no rows or columns.                                                                                                      |
| `GhostDataGrid` | `data-part="status"`             | Visually hidden polite status element after the grid that announces new cell errors, and what happens to ranges.                                                        |
| `GhostDataGrid` | `data-part="viewport"`           | With rowWindow: the element around the table that scrolls, a region with the name of the grid. viewportAttrs sets its class and style. Its overflow is an inline style. |
| `GhostDataGrid` | `data-active`: `true`            | On the remembered active cell (the Tab stop).                                                                                                                           |
| `GhostDataGrid` | `data-editing`: `true`           | On the cell whose editor is open.                                                                                                                                       |
| `GhostDataGrid` | `data-readonly`: `true`          | On read-only cells, together with aria-readonly="true", and on controls cells, which have no aria-readonly.                                                             |
| `GhostDataGrid` | `data-invalid`: `true`           | On cells with a cellErrors entry.                                                                                                                                       |
| `GhostDataGrid` | `data-column-id` (presence)      | On header, body and total cells: the column's id, exactly as given.                                                                                                     |
| `GhostDataGrid` | `data-align`: `start`, `end`     | On header, body and total cells of a column that sets align.                                                                                                            |
| `GhostDataGrid` | `data-pinned`: `start`, `end`    | On header, body and total cells of a pinned column, while it is pinned. They also have position: sticky as an inline style.                                             |
| `GhostDataGrid` | `data-virtual-spacer` (presence) | With rowWindow: on the hidden rows that stand in for rows that are not mounted. Do not size or space them.                                                              |

The components on this page also set `[aria-readonly]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-data-grid end -->

## Custom markup {#use-ghost-data-grid}

`useGhostDataGrid` is the escape hatch for apps that must render their own
grid markup. Spread each attribute bag in the table below on its element,
render every row and column in the returned order, mount one editor input only
for the editing cell, and render the status message in a polite status element
outside the grid. `GhostDataGrid` is the supported path; custom markup that
drops a bag or reorders cells is unsupported.

`getHeaderCellProps(columnId)` returns the attributes of a header cell with its
[column hooks](#column-layout), and the handlers that
[header controls](#header-controls) need. Your markup renders the controls. The recipe
styles a header only with the `ghost-table-*` classes on it and the elements around it:

```vue-html
<th
  v-for="column in columns"
  :key="column.id"
  v-bind="getHeaderCellProps(column.id)"
  class="ghost-table-header-cell"
>
  {{ column.header }}
</th>
```

In a header with controls, bind `getHeaderControlTabindex(columnId)` on every one of
them, and set `headerCell` on its column, also when your markup does not call it.

For a [total row](#total-row), render a `<tfoot>` with one row while a column has a `footerCell` and `rows` is not
empty. Give that row `role="row"`, render a cell for every column, and call `column.footerCell({ column, rows })`
yourself. The cell of the `rowHeader` column is a `<th scope="row">`, if it has a `footerCell`:

```vue-html
<td
  v-for="column in columns"
  :key="column.id"
  v-bind="getFooterCellProps(column.id)"
  class="ghost-table-cell"
>
```

In a `controls` cell, bind `getControlTabindex(cell)` on every control. Custom
markup sees a control go away or become disabled only when `data` or `columns`
change, so call `focusCell` after any other change.

The bag from `getEditorProps()` carries no `value`: the grid fills the input
once when it mounts, from the entry's `draftText` or the current value, so a
re-render never overwrites typed text. Do not bind a `value` of your own.

| Member                               | Use                                                            |
| ------------------------------------ | -------------------------------------------------------------- |
| `rows`, `columns`                    | Rows and columns to render, in order.                          |
| `activeCell`, `editingCell`          | The remembered active cell, and the cell whose editor is open. |
| `isEditable(cell)`                   | Whether a cell is editable now.                                |
| `statusMessage`                      | Text for the polite status element.                            |
| `getGridProps()`                     | Attributes for the grid element.                               |
| `getRowProps(rowId)`                 | Attributes for each body row.                                  |
| `getCellProps(cell)`                 | Attributes and handlers for each body cell.                    |
| `getEditorProps()`                   | Attributes and handlers for the editor input.                  |
| `focusCell(cell)`                    | Same as the component's exposed method.                        |
| `getControlTabindex(cell)`           | The value of `controlTabindex` for a cell.                     |
| `getHeaderCellProps(columnId)`       | Attributes and handlers for a header cell.                     |
| `getHeaderControlTabindex(columnId)` | The value of `controlTabindex` for a header cell.              |
| `getFooterCellProps(columnId)`       | Attributes and handlers for a cell of the total row.           |

## API

<!-- @generated docs-api:vue/ghost-data-grid begin -->

<!-- Source: packages/vue/manifests/ghost-data-grid.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop            | Type                                         | Default  | Description                                                                                                                                                                                                                                                                    |
| --------------- | -------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cellErrors`    | `readonly DataGridCellError[]`               | `"[]"`   | App-controlled messages shown on cells; the grid never adds or clears entries. An entry's optional draftText is the text its editor reopens with.                                                                                                                              |
| `columns`       | `readonly DataGridColumnDef<TData>[]`        | Required | Column definitions in reading order. Column IDs must be unique.                                                                                                                                                                                                                |
| `columnWidths`  | `Readonly<Record<string, number>>`           | —        | Width in CSS pixels by column id, padding and border included. From the first entry on, the grid has a fixed layout, is as wide as its columns together, and gives a column without an entry 160 pixels. The grid never changes this record.                                   |
| `data`          | `readonly TData[]`                           | Required | Consumer-owned rows in display order. Never sorted, cloned, or mutated.                                                                                                                                                                                                        |
| `editOnType`    | `boolean`                                    | —        | Opens the editor of the active editable cell when the user types. A printable key replaces the text, and `Delete` or `Backspace` starts from empty text. Only `Enter` or `Tab` then proposes the edit. Skip `defaultPrevented` events in single-letter shortcuts of your own.  |
| `getRowId`      | `DataTableGetRowId<TData>`                   | Required | Stable row ID, as in DataTable. Focus and open drafts follow it across reorders. Row IDs must be unique.                                                                                                                                                                       |
| `pinnedColumns` | `Readonly<Record<string, 'end' \| 'start'>>` | —        | The edge at which a column stays in view, by column id. It does not reorder columns, and it has the same effect on widths as `columnWidths`. While pinned columns would cover more than half of the element that scrolls, none is pinned.                                      |
| `ranges`        | `UseGhostDataGridRangesReturn`               | —        | The result of `useGhostDataGridRanges`. People can then select a rectangle of cells with `Shift` or by dragging, and copy, cut and paste it. One result serves one grid.                                                                                                       |
| `rowWindow`     | `UseGhostDataGridRowWindowReturn`            | —        | The result of `useGhostDataGridRowWindow`, from the first render on. The grid then scrolls in an element of its own and mounts only the rows near the visible ones, for hundreds of rows or more. Give that element a height with `viewportAttrs`. One result serves one grid. |
| `viewportAttrs` | `Pick<HTMLAttributes, 'class' \| 'style'>`   | —        | `class` and `style` of the element that scrolls with a `rowWindow`. All other attributes go to the grid.                                                                                                                                                                       |

| Event         | Payload               | Description                                                                                                                                                                                               |
| ------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `editRequest` | `DataGridEditRequest` | Proposes a changed draft once, after Enter (the editor has closed and focus is back on the cell) or during Tab/Shift+Tab. Not emitted for unchanged drafts, Escape, focus loss, removal, or invalidation. |

| Slot    | Slot props | Description                                                 |
| ------- | ---------- | ----------------------------------------------------------- |
| `empty` | —          | Accessible empty-state content shown inside the empty grid. |

<!-- @generated docs-api:vue/ghost-data-grid end -->

### Column options {#column-options}

| Option                       | Description                                                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                         | Unique column ID, used in edit requests, errors, and `focusCell`.                                                                           |
| `header`                     | Column header text, and the name of a header with `headerCell`.                                                                             |
| `headerCell`                 | Renders controls in the header. Receives `column`, `label` and `controlTabindex`. See [controls in headers](#header-controls).              |
| `sort`                       | `asc`, `desc` or `none`: how you sorted the rows by this column, for `aria-sort`.                                                           |
| `accessorKey` / `accessorFn` | Reads the cell value from the row.                                                                                                          |
| `cell`                       | Renders the cell's content. Receives the value, row, `editable`, `error`, and `controlTabindex`.                                            |
| `controls`                   | `true` when `cell` renders buttons, inputs or links. See [controls in cells](#cell-controls).                                               |
| `rowHeader`                  | Renders this column's cells as row headers. One column at most.                                                                             |
| `editable`                   | `true`, or a function of the row. Defaults to read-only.                                                                                    |
| `toDraftText`                | Text the editor starts from, unless the cell's entry has `draftText`, and always the baseline for "changed". Defaults to the value as text. |
| `editorLabel`                | Function returning the editor name. Defaults to the header and row header, such as "Estimate, Build".                                       |
| `editorInputMode`            | `inputmode` for the editor, such as `numeric`.                                                                                              |
| `align`                      | `start` or `end`: the text alignment of the column's cells and header. See [alignment](#column-align).                                      |
| `meta`                       | Your own data, passed through untouched.                                                                                                    |

### Edit request {#edit-request}

| Field           | Description                                           |
| --------------- | ----------------------------------------------------- |
| `rowId`         | ID of the edited row.                                 |
| `columnId`      | ID of the edited column.                              |
| `previousValue` | The cell value when the editor opened.                |
| `draftText`     | The editor's text. Parse and validate it in your app. |

### Cell error {#cell-error}

| Field                 | Description                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------- |
| `rowId`, `columnId`   | The cell the entry belongs to. The first entry for a cell wins.                                   |
| `message`             | Full sentence shown in the cell, used as its description, and announced once.                     |
| `draftText`, optional | Text the editor opens with while the entry is present, used exactly as given and never announced. |

### Ranges {#ranges-api}

`useGhostDataGridRanges(options)` takes these options:

| Option          | Description                                                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onEditRequest` | Called once for a paste or a cut that changes a cell, with its `source` and its `edits`, row by row. Without it, people can only select and copy. |
| `onReject`      | Called with a sentence when a paste or a cut changes nothing because it can't change every cell. Show it, but not in a live region.               |
| `messages`      | Replaces the built-in English texts. `dataGridRanges` in the [config provider](./config-provider.md) does it for the whole app.                   |

It returns:

| Member                        | Description                                                                                                                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `range`                       | The selected range with its corners `anchor` and `active`, and its `rowIds` and `columnIds`. `null` while only the active cell is selected.                                                 |
| `selectRange(anchor, active)` | Selects the cells between two corners. `active` becomes the active cell. Focus outside the grid stays where it is. Returns `false` when a corner is missing. Call it from outside the grid. |
| `clearRange()`                | Leaves only the active cell selected.                                                                                                                                                       |
| `getText()`                   | What copying would put on the clipboard. Empty while a header is active.                                                                                                                    |
| `pasteText(text)`             | Does what pasting this text would do. Returns `false` when it is rejected, which calls `onReject`, or when there is no text or no active cell, which does not.                              |

### Row window {#row-window-api}

`useGhostDataGridRowWindow(options)` takes these options. `rowHeight` and `overscan` can also be refs or getters.

| Option            | Default  | Description                                                                                                               |
| ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| `rowHeight`       | Required | Height of every row in pixels, with its padding and border. In `measured` mode a guess until the first rows are measured. |
| `rowHeightMode`   | `fixed`  | `measured` for rows that wrap or show an error below the value.                                                           |
| `overscan`        | `5`      | Rows that are kept in the page past each edge of the visible ones.                                                        |
| `initialRowCount` | `20`     | Rows in the server's HTML.                                                                                                |

It returns:

| Member                          | Description                                                                                                                                               |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scrollToRow(rowId, { align })` | Scrolls to a row and moves no focus. `align` is `nearest`, `start`, `center` or `end`. Returns `false` for a missing row, and before the grid is mounted. |

### Template ref {#template-ref}

| Member            | Description                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| `focusCell(cell)` | Focuses the cell with `{ rowId, columnId }` in navigation mode. Returns `false` if it is missing. |

## Not in this release

Custom cell editors, treegrid rows, a [row window](#long-grids) for custom markup, and columns that are not in the page are not
supported. See the [specification](/specs/data-grid) for what is planned to be additive.
