---
schemaVersion: 1.0.0
component: GhostDataGrid
components:
  - GhostDataGrid
packages:
  - '@ghostvue/vue'
specStatus: proposed
manifests: []
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: false
    reason: 'Not yet written. #520 drafts this section in this file before approval; false only marks the partial draft, not that the section is inapplicable.'
  stateModel:
    applicable: true
  consumerData:
    applicable: false
    reason: 'Not yet written. #520 drafts this section in this file before approval; false only marks the partial draft, not that the section is inapplicable.'
  accessibility:
    applicable: true
  rendering:
    applicable: false
    reason: 'Not yet written. #520 drafts this section in this file before approval; false only marks the partial draft, not that the section is inapplicable.'
  environment:
    applicable: false
    reason: 'Not yet written. #520 drafts this section in this file before approval; false only marks the partial draft, not that the section is inapplicable.'
  performance:
    applicable: false
    reason: 'Not yet written. #520 drafts this section in this file before approval; false only marks the partial draft, not that the section is inapplicable.'
  composition:
    applicable: false
    reason: 'Not yet written. #520 drafts this section in this file before approval; false only marks the partial draft, not that the section is inapplicable.'
  testPlan:
    applicable: true
  documentationPlan:
    applicable: false
    reason: 'Not yet written. #520 drafts this section in this file before approval; false only marks the partial draft, not that the section is inapplicable.'
  compatibility:
    applicable: true
unresolvedQuestions:
  - question: 'Partial draft. The rest of the GhostDataGrid spec (#520: public API, editRequest, consumer data, rendering, environment, performance, composition, documentation plan, customization scenarios) is not yet written. The whole spec, including the #319 keyboard contract, requires maintainer approval before #522 implementation.'
    blocking: false
    reviewer: zprue743
---

# GhostDataGrid specification

> [!IMPORTANT]
> **Status:** Proposed, partial draft. This is a draft specification only. It
> is **held for maintainer approval before any implementation**, and it is not
> covered by the approved [GhostDataTable specification](/specs/data-table).
> It currently contains only the flat grid keyboard navigation contract,
> recorded as "Flat DataGrid keyboard decisions for 0.3.0" for the fully
> mounted, single-cell estimate editor (originally tracked as GHO-252). The
> editing workflow, public API, `editRequest`, and customization scenarios are
> [not yet written](#sections-still-to-be-drafted-under-520). The keyboard
> decisions G1–G10 are [decided](#grid-keyboard-decisions) and folded into the
> sections below; that does not approve the specification. Implementation
> follows the approved result. Hierarchical treegrid and virtualized-row navigation remain
> separate design work (see [Deferred: treegrid](#grid-keyboard-deferred-treegrid)
> and [Deferred: virtualized rows](#grid-keyboard-deferred-virtualized-rows)).

## Purpose and user problems

Phase one deliberately keeps `GhostDataTable` a native `<table>` with ordinary
`Tab` order ([ADR 0014](../adr/0014-datatable-phase-one-architecture.md)).
Spreadsheet-style editing needs a different keyboard model: a planner moves
between cells with the arrow keys, opens an editor on one cell, and returns to
the same cell after the application accepts the edit and reorders the rows.
This specification currently holds the keyboard and focus contract for that
**flat grid**. It follows the
[WAI-ARIA APG data grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/#dataGridsForPresentingTabularInformation).

It defines:

- entry, exit, and re-entry through one page `Tab` stop;
- arrow, `Home` / `End`, `Ctrl+Home` / `Ctrl+End`, and `Page Up` /
  `Page Down` movement, including RTL;
- pointer activation of a cell in navigation mode;
- the handoff between navigation mode and a cell's single-line editor;
- active-cell identity and focus recovery across insertion, reordering, and
  removal, including the empty grid; and
- the evidence the implementation must provide.

It does **not** yet define public props, events, or the edit request
payload. The remaining design will define `GhostDataGrid`, `useGhostDataGrid`,
and `editRequest` in this file and reconcile the editor handoff with the
keyboard contract before approval (see
[Sections still to be drafted](#sections-still-to-be-drafted-under-520)).

## Non-goals

- Hierarchy, expand and collapse, and `role="treegrid"`
  ([deferred](#grid-keyboard-deferred-treegrid)).
- Rows that are not mounted
  ([deferred](#grid-keyboard-deferred-virtualized-rows)).
- Range or multi-cell selection and `Shift`+arrow extension. Custom editors
  and themed wrappers are separate implementation work.
- Header cells as focus targets and controls inside column headers. In
  `0.3.0`, column headers are plain labels outside the navigation sequence. A
  sorting control sits outside the grid in normal page `Tab` order. In-grid
  header actions need a later design that preserves the grid's single `Tab`
  stop ([G5](#grid-keyboard-decisions)).
- Links, buttons, and other widgets embedded in cells. `0.3.0` supports display
  content and the specified single-line editor only. Embedded widgets wait for
  a keyboard contract for reaching, operating, and leaving them
  ([G4](#grid-keyboard-decisions)).
- The pointer gesture that opens an editor, editor focus on pointer entry,
  pointer dismissal of the editor, and app-owned acceptance or rejection
  belong to the separate editing contract. Pointer activation of a cell in
  navigation mode is specified here
  ([Pointer activation](#grid-keyboard-pointer-activation)).

## Sections still to be drafted {#sections-still-to-be-drafted-under-520}

These sections must be written in this file before the specification can be
approved. Their
frontmatter entries are marked `applicable: false` only so the partial draft
passes `pnpm specs:check`; that marking does not mean the sections are
inapplicable, and nothing here decides their content.

- Public API: `GhostDataGrid`, `useGhostDataGrid`, and
  `editRequest({ rowId, columnId, previousValue, draftText })`.
- The editing workflow: touch entry, pointer dismissal, and app-owned
  acceptance or rejection with an accessible error.
- Consumer data: shared row-ID and accessor conventions with DataTable, and
  draft invalidation for insertion, reorder, removal, and external value
  changes.
- Rendering and customization, including the required **Customization
  scenarios** section.
- Environment behavior (SSR and hydration, touch), performance, composition,
  and the documentation plan.

## State model

The grid has two keyboard modes: **navigation mode**, in which a data cell (or
the empty grid) holds focus, and **edit mode**, in which an editable cell's
labeled editor holds focus. The keys that move between them are in
[Keyboard interaction: edit mode](#grid-keyboard-edit-mode). The separate
editing contract covers the rest of the state model, including draft state.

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
  grid).
- **Focus outside the grid.** When DOM focus is elsewhere, recovery and
  reordering only update the remembered entry target. The grid never moves DOM
  focus in that case, including after external data updates.
- **Empty to populated.** When the first data cell becomes available and the
  empty grid itself still holds DOM focus, real focus and the sole `Tab` stop
  move to the first body cell in reading order. If DOM focus has left the
  grid, that cell becomes the entry target and the user's focus stays where it
  is.

## Accessibility contract

### Semantics and focus model {#grid-keyboard-semantics}

- **Named grid.** The grid has an accessible name and follows the APG data
  grid pattern (`grid`, `row`, `columnheader`, `rowheader`, `gridcell`).
- **One page `Tab` stop in navigation mode, roving `tabindex`.** Focus rests
  on the actual cell element, so exactly one data cell (the active cell) is in
  the page `Tab` sequence and every other cell is focusable only
  programmatically. The grid does not use `aria-activedescendant`, because
  "focus rests on the actual cell".
- **Data cells.** Every data cell participates in navigation, whether or not
  it is editable. A read-only data cell exposes its read-only state to
  assistive technology. An editable cell has a labeled single-line editor
  that is mounted only in edit mode. "Data cell" and "body cell" mean the same
  thing in this specification.
- **Row headers.** A body cell that labels its row, such as Task, keeps its
  `rowheader` semantics and is a data cell for navigation. It participates in
  roving focus, including first entry, `Home`, and `Ctrl+Home` when it is the
  first column in reading order. `Enter` and `F2` on a read-only row header
  leave focus on it.
- **Cell content.** A cell holds display content or the specified single-line
  editor. Links, buttons, and other widgets inside cells are not supported in
  `0.3.0` (see [Non-goals](#non-goals)).
- **Column headers.** Plain column headers provide the cell's column label
  and are never focused by grid navigation. They contain no controls in
  `0.3.0`. A sorting control for the grid sits outside the grid in normal page
  `Tab` order.
- **Empty grid.** With no data cell available, the grid element itself is
  named and focusable, exposes an accessible empty state, and is the page `Tab`
  stop. `Tab` and `Shift+Tab` leave it like any other single stop.
- **Visible focus.** The focused cell, and the empty grid when it holds focus,
  must show a visible focus indicator. Styling belongs to the themed layer;
  the headless contract only guarantees that the focused element is the real
  cell (or grid) so `:focus-visible` applies.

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
| `Enter` / `F2`          | On an editable cell, open its labeled editor and move focus into it ([Edit mode](#grid-keyboard-edit-mode)). On a read-only cell, including a read-only row header, nothing opens and focus stays on the cell. These are the only keyboard paths into editing. |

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
  (clipped by any of those boundaries).
- The step is `max(1, count − 1)` rows in the same column, clamped at the first
  or last row, and the target is revealed.

A sliver of a row at an edge cannot inflate the step, and a row taller than the
visible area (count 0) still moves one row, so the key always makes progress
until the boundary.

#### Unhandled keys {#grid-keyboard-unhandled-keys}

In navigation mode the grid leaves `Space`, printable characters, `Delete`,
`Backspace`, and `Shift`+arrows unhandled. It does not call `preventDefault()`
for them, so their browser defaults (for example `Space` scrolling the page)
still apply. They never change the active cell, open an editor, or change the
cell's value; there is no type-to-edit or clear-on-`Delete` in `0.3.0`. Other
keys not listed in the table are also left to the browser.

### Pointer activation {#grid-keyboard-pointer-activation}

- A completed primary click or tap on a body cell makes that cell the active
  cell and the remembered `Tab` target, including a read-only cell or row
  header. In navigation mode the cell receives DOM focus, so later keyboard
  navigation starts from it.
- A press that becomes a scroll, or a press that is canceled (for example
  `pointercancel`, or a release outside the cell), does not activate the cell
  and leaves the active cell unchanged.
- The pointer gesture that opens an editor, editor focus on pointer entry, and
  pointer dismissal of an open editor belong to the separate editing contract.

### Keyboard interaction: edit mode {#grid-keyboard-edit-mode}

Edit mode starts from `Enter` or `F2` on an editable cell. Touch entry,
pointer dismissal, and the application's acceptance or rejection belong to
the separate editing contract. This table covers only the keyboard handoff.

| Key                      | Behavior                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Arrows, `Home`, `End`    | Native caret movement and text selection in the editor. The grid does not move between cells while editing.                           |
| Composition keys (IME)   | The editor owns IME composition. An `Enter` that confirms a composition must not also submit the edit.                                |
| `Enter` (not composing)  | Proposes a changed draft once, then restores focus to the cell. An unchanged draft proposes nothing.                                  |
| `Escape` (composing)     | Belongs to the IME. The editor stays open, the draft keeps its value apart from the IME's own change, and no edit request is emitted. |
| `Escape` (not composing) | Discards the draft and returns focus to the cell.                                                                                     |
| `Tab` / `Shift+Tab`      | Proposes a changed draft once and leaves the grid in the corresponding direction. The edited cell becomes the remembered active cell. |

An `Escape` the IME uses, for example to cancel a composition, never discards
the draft. A later ordinary `Escape`, pressed while no composition is active,
discards the draft and restores focus to the cell.

"Restores focus to the cell" means the cell identified by the same row and
column IDs. When the application accepts the edit and reorders the rows, focus
follows that cell to its new position (see
[Identity and recovery](#grid-keyboard-identity-and-recovery)). What the grid
shows after a rejected edit belongs to the separate editing contract.

### Assistive technology expectations {#grid-keyboard-at}

- Moving between cells announces the cell content with its column header, as
  the APG data grid pattern describes. Read-only cells announce their
  read-only state.
- Entering edit mode moves focus into a labeled input, so the editor's name and
  value are announced. Leaving edit mode returns focus to a real cell.
- Screen-reader table commands keep working because the grid exposes rows,
  column headers, and cells, not a flat list.
- Manual NVDA + Firefox and VoiceOver + Safari evidence is required before the
  grid is promoted to `stable`, per
  [assistive-technology-review.md](../standards/assistive-technology-review.md).
  Automated checks do not replace it.

## Test plan

These cases provide the keyboard and focus evidence required for the
implementation gate. The separate editing contract adds the editing, type,
and SSR cases.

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
- **Vue component tests:** exactly one cell has `tabindex="0"` at any time and
  it is the remembered active cell; read-only cells expose read-only state;
  editable cells mount a labeled editor only in edit mode; the empty grid is
  named, focusable, and exposes its empty state; a `rowheader` cell keeps its
  role and is part of roving focus; column headers contain no focusable
  controls; external data updates while focus is outside the grid do not move
  `document.activeElement`.
- **Playwright keyboard and focus (`chromium-e2e`):**
  - `Tab` into the grid focuses the first data cell in reading order on first
    entry, which is the Task row header when it is the first column; `Tab`
    and `Shift+Tab` leave in the corresponding direction; re-entry from either
    side lands on the remembered cell, including a read-only one.
  - Every arrow key, including at the first and last row and the first and
    last cell of a row. In LTR, `ArrowRight` on Build's Estimate stays put and
    `ArrowDown` reaches the next task's Estimate.
  - Horizontal navigation in `dir="rtl"`: `ArrowLeft` / `ArrowRight` follow
    the physical neighbor, and `Home` / `End` follow reading order.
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
  - `Space`, a printable character, `Delete`, `Backspace`, and `Shift`+arrows
    in navigation mode leave focus on the same cell, open no editor, leave the
    value unchanged, and are not default-prevented.
  - `Enter` and `F2` open the editor on Estimate and do nothing on a read-only
    cell or the read-only Task row header. While editing, arrows, `Home`, and `End` move the caret. An IME
    composition confirmed with `Enter` does not submit; the next `Enter`
    proposes the changed draft once and restores cell focus. An unchanged
    draft proposes nothing. `Escape` discards and returns focus.
  - **Composing `Escape`, then ordinary `Escape`:** with an IME composition
    active in Estimate's editor, `Escape` keeps the editor focused and open,
    keeps the draft apart from the IME's own change, and emits no edit request;
    a second `Escape` with no composition active discards the draft and
    returns focus to the Estimate cell. `Tab` and
    `Shift+Tab` propose once and leave the grid in the corresponding direction.
  - Editing Build's Estimate from 3 to 8, then the application accepting and
    reordering the rows, leaves focus on Build's Estimate in its new position.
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
- **axe:** zero `@axe-core/playwright` violations in navigation mode, edit
  mode, and the empty grid.
- **Regression:** the native DataTable keyboard fixture in
  `tests/e2e/ghost-data-table.spec.ts` (header sort buttons, checkboxes,
  expand buttons, focus on detail collapse) stays green unchanged, proving
  phase-one native semantics and `Tab` order are untouched.

## Compatibility and release impact

**Native DataTable phase one is unchanged.** `GhostDataTable`,
`GhostDataTableTable`, and `GhostDataTablePreset` keep native `<table>`
semantics, no `role="grid"`, no arrow-key cell movement, and the `Tab` order in
[Keyboard interaction](/specs/data-table#keyboard-interaction) and
[Keyboard, focus parity, RTL, touch, and motion](/specs/data-table#keyboard-focus-parity-rtl-touch-and-motion).
Nothing here is opt-in on `GhostDataTable`; it applies only to the separate
grid component this specification describes.

This specification is documentation only and needs no Changeset. The
remaining design will cover release-impact analysis for the new component.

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

Not part of `0.3.0`; the flat grid above assumes every displayed row is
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
   ([Unhandled keys](#grid-keyboard-unhandled-keys)).
4. **G4: In-cell controls.** Display content and the single-line editor only;
   embedded widgets are deferred ([Non-goals](#non-goals)).
5. **G5: Header controls.** Plain column headers; any sorting control sits
   outside the grid in page `Tab` order ([Non-goals](#non-goals),
   [Semantics](#grid-keyboard-semantics)).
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
this contract in this proposed GhostDataGrid specification, separate from the
approved DataTable specification.

These decisions settle the keyboard questions only. They do not approve the
specification: `GhostDataGrid` stays `specStatus: proposed` until the separate
editing contract is complete and a maintainer approves the whole
specification before implementation.
