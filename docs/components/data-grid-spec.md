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
  - question: 'Partial draft. The rest of the GhostDataGrid spec (#520: public API, editRequest, consumer data, rendering, environment, performance, composition, documentation plan, customization scenarios) is not yet written; the whole spec, including the #319 keyboard contract, needs Zac sign-off before #522 implementation.'
    blocking: false
    reviewer: Zac
  - question: 'G1 (#319 keyboard contract), Modifier on macOS: Do `Ctrl+Home` / `Ctrl+End` also accept `Cmd+Home` / `Cmd+End` (or `Cmd+ArrowUp` / `Cmd+ArrowDown`) on macOS, or only the `Ctrl` chords?'
    blocking: false
    reviewer: Zac
  - question: 'G2 (#319 keyboard contract), Visible page measurement: For `Page Up` / `Page Down`, is a partially visible row counted as visible, and which viewport counts when the grid has no scroll container of its own (the document viewport)?'
    blocking: false
    reviewer: Zac
  - question: 'G3 (#319 keyboard contract), Unlisted keys in navigation mode: Should `Space`, printable characters (type-to-edit), `Delete` / `Backspace`, and `Shift`+arrows be ignored in `0.3.0`, or does any of them have a behavior?'
    blocking: false
    reviewer: Zac
  - question: "G4 (#319 keyboard contract), Interactive content in cells: If a cell contains a link or button rather than an editor, how is it reached (APG suggests `Enter` / `F2` to move into the cell's widgets), or are such cells out of scope for `0.3.0`?"
    blocking: false
    reviewer: Zac
  - question: 'G5 (#319 keyboard contract), Header cells with controls: If a column header contains a sort button, does the button stay in the page `Tab` order as a separate stop, or does a later design bring headers into grid navigation?'
    blocking: false
    reviewer: Zac
  - question: 'G6 (#319 keyboard contract), Row headers: Is a first column marked as `rowheader` (for example Task) a navigable data cell, as the read-only rule implies, or excluded?'
    blocking: false
    reviewer: Zac
  - question: 'G7 (#319 keyboard contract), Combined removal: When the active row and active column disappear in the same update, is the row rule applied first, then the column rule?'
    blocking: false
    reviewer: Zac
  - question: 'G8 (#319 keyboard contract), Leaving the empty state: When rows arrive while the empty grid holds focus, does focus move to the first data cell, or stay on the grid until the next interaction?'
    blocking: false
    reviewer: Zac
  - question: 'G9 (#319 keyboard contract), `Escape` during composition: Confirm that an `Escape` pressed while an IME composition is active belongs to the IME and does not discard the draft.'
    blocking: false
    reviewer: Zac
  - question: "G10 (#319 keyboard contract), Pointer activation: Does clicking or tapping a cell make it the active cell (and the remembered `Tab` target), or is that #520's touch contract?"
    blocking: false
    reviewer: Zac
---

# GhostDataGrid specification

> [!IMPORTANT]
> **Status:** Proposed, partial draft. This is a draft specification only. It
> is **held for Zac's approval before any implementation**, and it is not
> covered by the approved [GhostDataTable specification](/specs/data-table).
> It currently contains only the flat grid keyboard navigation contract from
> [#319](https://github.com/zprue743/ghostvue/issues/319)
> ([GHO-252](https://linear.app/ghost-vue/issue/GHO-252)), which records the
> "Flat DataGrid keyboard decisions for 0.3.0" Zac added to #319 for the fully
> mounted, single-cell estimate editor. The editing workflow, public API,
> `editRequest`, and customization scenarios are drafted here under
> [#520](https://github.com/zprue743/ghostvue/issues/520) and are
> [not yet written](#sections-still-to-be-drafted-under-520).
> [#522](https://github.com/zprue743/ghostvue/issues/522) implements the
> approved result. Hierarchical treegrid and virtualized-row navigation remain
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
- the handoff between navigation mode and a cell's single-line editor;
- active-cell identity and focus recovery across insertion, reordering, and
  removal, including the empty grid; and
- the evidence the implementation in #522 must provide.

It does **not** yet define public props, events, or the edit request
payload. [#520](https://github.com/zprue743/ghostvue/issues/520) drafts
`GhostDataGrid`, `useGhostDataGrid`, and `editRequest` in this file and must
reconcile its editor handoff with the keyboard contract before approval (see
[Sections still to be drafted](#sections-still-to-be-drafted-under-520)).

## Non-goals

- Hierarchy, expand and collapse, and `role="treegrid"`
  ([deferred](#grid-keyboard-deferred-treegrid)).
- Rows that are not mounted
  ([deferred](#grid-keyboard-deferred-virtualized-rows)).
- Range or multi-cell selection and `Shift`+arrow extension. Issue #522 lists
  range selection, custom editors, and themed wrappers as separate work.
- Header cells as focus targets. Plain column headers label cells and are
  outside the navigation sequence (see [open question G5](#grid-keyboard-open-questions)
  for headers that contain controls).
- Pointer dismissal of the editor and app-owned acceptance or rejection, which
  #520 owns.

## Sections still to be drafted under #520

[#520](https://github.com/zprue743/ghostvue/issues/520) writes these
sections in this file before the specification can be approved. Their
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
- Rendering and customization, including the **Customization scenarios**
  section #520 requires.
- Environment behavior (SSR and hydration, touch), performance, composition,
  and the documentation plan.

## State model

The grid has two keyboard modes: **navigation mode**, in which a data cell (or
the empty grid) holds focus, and **edit mode**, in which an editable cell's
labeled editor holds focus. The keys that move between them are in
[Keyboard interaction: edit mode](#grid-keyboard-edit-mode). The rest of the
state model, including draft state, is #520's.

### Identity and recovery {#grid-keyboard-identity-and-recovery}

- **Identity.** The active cell is a pair of a row ID and a column ID, not a
  DOM position or index. Row IDs follow DataTable's required `getRowId`
  convention ([Row identity](/specs/data-table#row-identity)); column IDs are
  the column definition IDs. Inserting or reordering rows or columns keeps the same cell
  active.
- **Row removal.** If the active cell's row disappears, the new active row is
  the next surviving row from the previous display order, else the previous
  surviving row, keeping the same column where possible.
- **Column removal.** If the active cell's column disappears, the new active
  column is its next surviving neighbor in reading order, else its previous
  surviving neighbor.
- **No data cell left.** The grid becomes the named, focusable empty grid with
  an accessible empty state and an ordinary `Tab` exit.
- **Focus inside the grid.** When the active cell holds DOM focus and is
  replaced by recovery, focus moves to the recovered cell (or to the empty
  grid).
- **Focus outside the grid.** When DOM focus is elsewhere, recovery and
  reordering only update the remembered entry target. The grid never moves DOM
  focus in that case, including after external data updates.

## Accessibility contract

### Semantics and focus model {#grid-keyboard-semantics}

- **Named grid.** The grid has an accessible name and follows the APG data
  grid pattern (`grid`, `row`, `columnheader`, `gridcell`).
- **One page `Tab` stop in navigation mode, roving `tabindex`.** Focus rests
  on the actual cell element, so exactly one data cell (the active cell) is in
  the page `Tab` sequence and every other cell is focusable only
  programmatically. The grid does not use `aria-activedescendant`, because
  "focus rests on the actual cell".
- **Data cells.** Every data cell participates in navigation, whether or not
  it is editable. A read-only data cell exposes its read-only state to
  assistive technology. An editable cell has a labeled single-line editor
  (#520) that is mounted only in edit mode.
- **Column headers.** Plain column headers provide the cell's column label
  and are never focused by grid navigation.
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

| Key                     | Behavior                                                                                                                                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Tab` (into the grid)   | First entry focuses the first data cell in reading order. Re-entry focuses the remembered active cell when it still exists (see [Identity and recovery](#grid-keyboard-identity-and-recovery)). With no data cell, focuses the named empty grid. |
| `Shift+Tab` (into grid) | Same target as `Tab`: the grid has one stop, so reverse entry lands on the same remembered or first cell.                                                                                                                                        |
| `Tab` / `Shift+Tab`     | From a focused cell or the empty grid, leave the grid in the corresponding direction. The active cell is remembered for re-entry.                                                                                                                |
| `ArrowRight`            | Move to the physical right-hand neighbor in the same row. In RTL that is the previous cell in reading order. Stops at the boundary: in LTR, `ArrowRight` on Build's last cell, Estimate, keeps focus there.                                      |
| `ArrowLeft`             | Move to the physical left-hand neighbor in the same row. In RTL that is the next cell in reading order. Stops at the boundary.                                                                                                                   |
| `ArrowDown`             | Move one displayed row down in the same column. From Build's Estimate, reach the next task's Estimate if one exists; on the last row, focus stays.                                                                                               |
| `ArrowUp`               | Move one displayed row up in the same column. On the first row, focus stays.                                                                                                                                                                     |
| `Home`                  | First data cell of the current row in reading order (the rightmost cell in RTL).                                                                                                                                                                 |
| `End`                   | Last data cell of the current row in reading order (the leftmost cell in RTL).                                                                                                                                                                   |
| `Ctrl+Home`             | First data cell of the whole grid in reading order (first row, first cell).                                                                                                                                                                      |
| `Ctrl+End`              | Last data cell of the whole grid in reading order (last row, last cell).                                                                                                                                                                         |
| `Page Down`             | Same column, forward by one visible page with one row of overlap: the step is the number of visible rows minus one, and at least one row. Clamped to the last row.                                                                               |
| `Page Up`               | Same column, back by the same step. Clamped to the first row.                                                                                                                                                                                    |
| `Enter` / `F2`          | On an editable cell, open its labeled editor and move focus into it ([Edit mode](#grid-keyboard-edit-mode)). On a read-only cell, nothing opens and focus stays on the cell.                                                                     |

Every movement key reveals its target as needed, so a cell reached by
`Page Down`, `Ctrl+End`, or an arrow key in a scrolled viewport is scrolled into
view. At every boundary (first and last row, first and last cell of a row) a
movement key leaves focus where it is; it never wraps to another row or leaves
the grid.

Keys not listed here are not handled by the grid in navigation mode (see
[open question G3](#grid-keyboard-open-questions)).

### Keyboard interaction: edit mode {#grid-keyboard-edit-mode}

Edit mode starts from `Enter` or `F2` on an editable cell. Touch entry,
pointer dismissal, and the application's acceptance or rejection belong to
#520; this table covers only the keyboard handoff.

| Key                     | Behavior                                                                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Arrows, `Home`, `End`   | Native caret movement and text selection in the editor. The grid does not move between cells while editing.                           |
| Composition keys (IME)  | The editor owns IME composition. An `Enter` that confirms a composition must not also submit the edit.                                |
| `Enter` (not composing) | Proposes a changed draft once, then restores focus to the cell. An unchanged draft proposes nothing (#520).                           |
| `Escape`                | Discards the draft and returns focus to the cell.                                                                                     |
| `Tab` / `Shift+Tab`     | Proposes a changed draft once and leaves the grid in the corresponding direction. The edited cell becomes the remembered active cell. |

"Restores focus to the cell" means the cell identified by the same row and
column IDs. When the application accepts the edit and reorders the rows, focus
follows that cell to its new position (see
[Identity and recovery](#grid-keyboard-identity-and-recovery)). What the grid
shows after a rejected edit is #520's contract.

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

These cases are the keyboard and focus evidence required for the #522
implementation gate. #520 adds the editing, type, and SSR cases.

The fixture is a fully mounted, rectangular grid of tasks (for example Design,
Build, and Test) whose last column, Estimate, is editable and whose other
columns are read-only. Every Playwright case presses the documented key and
asserts real DOM focus (`toBeFocused()`) and accessible state, never only
`tabindex` values or pointer paths.

- **Framework-neutral unit tests (navigation helpers):** next-cell computation
  for every key in LTR and RTL, including all four boundaries; `Page Up` /
  `Page Down` steps for visible-row counts of 1, 2, and more, with clamping;
  row-removal recovery (next survivor, then previous, keeping the column);
  column-removal recovery (next neighbor in reading order, then previous); and
  the transition to the empty grid.
- **Vue component tests:** exactly one cell has `tabindex="0"` at any time and
  it is the remembered active cell; read-only cells expose read-only state;
  editable cells mount a labeled editor only in edit mode; the empty grid is
  named, focusable, and exposes its empty state; external data updates while
  focus is outside the grid do not move `document.activeElement`.
- **Playwright keyboard and focus (`chromium-e2e`):**
  - `Tab` into the grid focuses the first data cell in reading order on first
    entry; `Tab` and `Shift+Tab` leave in the corresponding direction; re-entry
    from either side lands on the remembered cell, including a read-only one.
  - Every arrow key, including at the first and last row and the first and
    last cell of a row. In LTR, `ArrowRight` on Build's Estimate stays put and
    `ArrowDown` reaches the next task's Estimate.
  - Horizontal navigation in `dir="rtl"`: `ArrowLeft` / `ArrowRight` follow
    the physical neighbor, and `Home` / `End` follow reading order.
  - `Home`, `End`, `Ctrl+Home`, and `Ctrl+End`.
  - `Page Up` / `Page Down` in a scrolled viewport, asserting the step (visible
    rows minus one, at least one), clamping, and that the target is revealed.
  - `Enter` and `F2` open the editor on Estimate and do nothing on a read-only
    cell. While editing, arrows, `Home`, and `End` move the caret. An IME
    composition confirmed with `Enter` does not submit; the next `Enter`
    proposes the changed draft once and restores cell focus. An unchanged
    draft proposes nothing. `Escape` discards and returns focus. `Tab` and
    `Shift+Tab` propose once and leave the grid in the corresponding direction.
  - Editing Build's Estimate from 3 to 8, then the application accepting and
    reordering the rows, leaves focus on Build's Estimate in its new position.
  - Removing the focused row and removing the focused column recover focus per
    [Identity and recovery](#grid-keyboard-identity-and-recovery); removing the
    last row leaves a named, focusable empty grid that `Tab` exits.
  - An external update while focus is outside the grid leaves focus where it
    was and changes the re-entry target.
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
remaining release-impact analysis for the new component is drafted under #520.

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
[Relationship to #319](/specs/data-table-virtualization#relationship-to-319-grid-and-treegrid-navigation)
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

## Open questions for Zac (`0.3.0` sign-off) {#grid-keyboard-open-questions}

These are not covered by the recorded keyboard decisions. Implementation must
not begin until Zac approves this specification and resolves them, or
confirms they belong to the #520 editing contract.

1. **G1: Modifier on macOS.** Do `Ctrl+Home` / `Ctrl+End` also accept
   `Cmd+Home` / `Cmd+End` (or `Cmd+ArrowUp` / `Cmd+ArrowDown`) on macOS, or only
   the `Ctrl` chords?
2. **G2: Visible page measurement.** For `Page Up` / `Page Down`, is a
   partially visible row counted as visible, and which viewport counts when
   the grid has no scroll container of its own (the document viewport)?
3. **G3: Unlisted keys in navigation mode.** Should `Space`, printable
   characters (type-to-edit), `Delete` / `Backspace`, and `Shift`+arrows be
   ignored in `0.3.0`, or does any of them have a behavior?
4. **G4: Interactive content in cells.** If a cell contains a link or button
   rather than an editor, how is it reached (APG suggests `Enter` / `F2` to
   move into the cell's widgets), or are such cells out of scope for `0.3.0`?
5. **G5: Header cells with controls.** If a column header contains a sort
   button, does the button stay in the page `Tab` order as a separate stop, or
   does a later design bring headers into grid navigation?
6. **G6: Row headers.** Is a first column marked as `rowheader` (for example
   Task) a navigable data cell, as the read-only rule implies, or excluded?
7. **G7: Combined removal.** When the active row and active column disappear
   in the same update, is the row rule applied first, then the column rule?
8. **G8: Leaving the empty state.** When rows arrive while the empty grid holds
   focus, does focus move to the first data cell, or stay on the grid until the
   next interaction?
9. **G9: `Escape` during composition.** Confirm that an `Escape` pressed while
   an IME composition is active belongs to the IME and does not discard the
   draft.
10. **G10: Pointer activation.** Does clicking or tapping a cell make it the
    active cell (and the remembered `Tab` target), or is that #520's touch
    contract?

**Resolved: spec placement.** On
[PR #625](https://github.com/zprue743/ghostvue/pull/625), Zac chose to keep
this contract in this proposed GhostDataGrid specification, separate from the
approved DataTable specification. That is a placement decision only; it does
not approve G1–G10 or the rest of the specification.
