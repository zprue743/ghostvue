# Shared row virtualization for DataTable, DataGrid and Gantt (exploration)

**Status:** exploration note, 2026-12-17, measured on `master` at `12f358b`.
It recommends; it does not ship a shared virtualizer. Nothing under
`packages/**`, no public API, spec, manifest, budget or visual baseline
changes with it. A production change would follow a separate, approved
specification.

Section 8 was added on 2026-12-25. It proposes one contract for every long list
that windows its rows, and extends the prototype with removal, filtering and
resizing. @zprue743 approved it on
2026-12-25 as merged in [PR #1098](https://github.com/zprue743/ghostvue/pull/1098).
The [combobox](/specs/combobox#long-lists-amendment) and the [tree](/specs/tree#long-trees-amendment)
follow it.

**Related:** [DataTable virtualization](/specs/data-table-virtualization)
(shipped in [PR 864](https://github.com/zprue743/ghostvue/pull/864)),
[DataGrid: deferred virtualized rows](/specs/data-grid#grid-keyboard-deferred-virtualized-rows),
[Gantt performance](/specs/gantt#performance) and its "Virtualized rows or
columns" non-goal, [shared pointer drag session](/plans/pointer-drag-session)
(the precedent for "share only after two hosts show the same need").

## 1. Question and scope {#scope}

What do a windowed native table, a cell-focused grid and a Gantt task list
with an aligned timeline each need from row virtualization, and which of
those calculations can have one contract?

The exploration follows five decisions approved before the work started:

1. When rows are inserted above a scrolled viewport, the first visible row is
   anchored by stable ID and keeps its pixel offset, including a partially
   clipped top edge.
2. Keyboard navigation to an offscreen row scrolls only as far as needed to
   reveal it, then focuses the intended cell or row once it is mounted.
3. During a manual scroll, the row that owns keyboard focus stays mounted
   outside the normal window, focus is preserved, and the next navigation key
   starts from the focused item.
4. Fixed-height and variable-height rows are both tested, including wrapped
   Gantt labels with an aligned timeline.
5. An internal calculation is shared only after two views demonstrate the
   same need and behavior. Each host keeps its keyboard behavior and layout.

Out of scope: column virtualization, Scheduler, Board, any new public
component or primitive, and the separate 10,000-row benchmark comparison.

## 2. How to reproduce {#reproduce}

```sh
pnpm install --frozen-lockfile
node docs/plans/shared-row-virtualization/measure.mjs
```

The script starts two Vite dev servers and drives Chromium with real clicks
and key presses:

- `docs/plans/shared-row-virtualization/fixture/` serves the DataGrid and
  Gantt prototypes (`index.html?view=grid` or `?view=gantt`). They import the
  shipped `packages/vue/src/virtual-window.ts` directly, unchanged, so every
  window, size, reveal and anchoring number below comes from the DataTable's
  own math. `?anchor=off` disables the ID anchor and `?recover=off` disables
  active-row recovery (control runs). `?window=off` mounts every row (DOM
  baselines).
- `apps/playground` serves the shipped `GhostDataTableViewport` examples
  `data-table/virtual-ledger` and `data-table/virtual-audit-log`.

Every value is read from the DOM after two animation frames, never from
component state. The script writes
`docs/plans/shared-row-virtualization/traces.json` (all fields of every
step), prints the tables quoted in section 4, and exits with status 1 if any
of its 59 expected outcomes fails. Repeated runs produced identical tables.
`traces.json` also records, per step, the exposed `aria-rowcount`, the
largest mounted `aria-rowindex` and the focused row's index.

**Environment of the recorded run:** headless Chromium 159.0.8154.112
(Playwright 1.63 install; the script first tries the workspace's
`@playwright/test` and falls back to any resolvable `playwright` package),
page 1280×800 CSS px, device scale factor 1, prototype text in DejaVu Sans
14px/20px. Gantt row heights depend on font metrics, so another font can
change the variable heights and the offsets derived from them; the expected
outcomes are stated relative to the measured values and still apply. The run
on 2026-12-25 reproduced the 2026-12-17 Grid, Gantt and DataTable traces,
recorded with Chromium 158, without a difference.

### Field definitions

- **Visible rows:** rows whose box intersects the scroll element's client
  area. For the DataTable the area starts below its sticky header.
- **Mounted rows:** row elements in the DOM, in DOM order.
- **Rows / DOM nodes:** mounted row elements / all elements inside the scroll
  element (rows, cells, spacers, controls).
- **scrollTop:** the scroll element's offset in CSS px.
- **Anchor:** the first visible row, the offset of its top edge from the top
  of the visible area (negative means clipped) and its measured height.
- **Focused element:** `document.activeElement`, given as its row ID plus
  role and name.

## 3. Fixtures {#fixtures}

| View                      | Rows   | Viewport (CSS px) | Row heights (measured)                                                                          | Overscan | Fully mounted DOM nodes |
| ------------------------- | ------ | ----------------- | ----------------------------------------------------------------------------------------------- | -------- | ----------------------- |
| DataGrid prototype        | 1,000  | 480 × 320         | 32 (fixed mode)                                                                                 | 5        | 4,001                   |
| Gantt prototype           | 300    | 900 × 360         | 32 ×8, 52 ×67, 72 ×76, 112 ×74, 132 ×15, 152 ×60 (measured mode, estimate 32; 28,600 px in all) | 5        | 1,801                   |
| DataTable, virtual-ledger | 10,000 | 734 × 320         | 40 (fixed mode); sticky header inside the viewport                                              | 5        | not measured            |
| DataTable, audit log      | 5,000  | 734 × 288         | 36 (fixed mode); a Retry button in every 40th row only                                          | 5        | not measured            |

**DataGrid prototype.** A named `grid` with Task (`rowheader`), Owner and
Estimate columns, one page Tab stop through a roving `tabindex`, focus on the
real cell, and ArrowUp, ArrowDown, ArrowLeft, ArrowRight and Ctrl+End. Each
key computes its target from the row model by index, reveals it with the
minimum scroll, renders, and focuses with `preventScroll`. The pinned row is
the **active** row (section 5.2). Editing, Page Up and Page Down, Home and End
are not implemented. Recovery was added for section 8.

**Gantt prototype.** As in the shipped GhostGantt, the task list and the
timeline are cells of the same row on one scroll surface, so a bar is aligned
with its task by layout. The treegrid has one Tab stop with a roving
`tabindex` on rows; ArrowUp, ArrowDown, Home and End move it, and a click
focuses the row. Departures from the shipped component: labels wrap (the
shipped recipe fixes the row height), the list is flat, the header sits
outside the scroller, and connectors between consecutive tasks are
positioned in pixels from the size index (`offsetOf(i) + size / 2`) instead
of in whole rows. Build is task 151, between `task-150` and `task-151`.

Both prototypes keep the header outside the scroll element, so the pre-body
size the DataTable subtracts is 0, and set `overflow-anchor: none` as the
DataTable does.

## 4. Traces {#traces}

### 4.1 DataGrid, fixed height {#trace-grid}

| Step | Action                                                        | Visible rows      | Mounted rows            | Rows / DOM nodes | scrollTop | Anchor (ID, offset px) | Focused element                     |
| ---- | ------------------------------------------------------------- | ----------------- | ----------------------- | ---------------- | --------- | ---------------------- | ----------------------------------- |
| 1    | Place row 41 at the viewport top (setup)                      | row-41..row-50    | row-1, row-36..row-55   | 21 / 87          | 1280      | row-41, 0 (32 tall)    | body                                |
| 2    | Click row 50's Estimate cell                                  | row-41..row-50    | row-36..row-55          | 20 / 83          | 1280      | row-41, 0 (32 tall)    | row-50 gridcell "estimate"          |
| 3    | ArrowDown                                                     | row-42..row-51    | row-37..row-56          | 20 / 83          | 1312      | row-42, 0 (32 tall)    | row-51 gridcell "estimate"          |
| 4    | Reload, place row 41 at the top, click row 50's Estimate      | row-41..row-50    | row-36..row-55          | 20 / 83          | 1280      | row-41, 0 (32 tall)    | row-50 gridcell "estimate"          |
| 5    | Scroll the viewport so row 100 is at the top (scrollTop 3168) | row-100..row-109  | row-50, row-95..row-114 | 21 / 88          | 3168      | row-100, 0 (32 tall)   | row-50 gridcell "estimate"          |
| 6    | ArrowDown                                                     | row-51..row-60    | row-46..row-65          | 20 / 83          | 1600      | row-51, 0 (32 tall)    | row-51 gridcell "estimate"          |
| 7    | Place row 41 with 12px clipped at the top (setup)             | row-41..row-51    | row-36..row-56          | 21 / 87          | 1292      | row-41, -12 (32 tall)  | row-51 gridcell "estimate"          |
| 8    | Click "Insert 3 rows above row 21"                            | row-41..row-51    | row-36..row-56          | 21 / 87          | 1388      | row-41, -12 (32 tall)  | button "Insert 3 rows above row 21" |
| 9    | Tab from the Insert button back into the grid                 | row-42..row-51    | row-37..row-56          | 20 / 83          | 1408      | row-42, 0 (32 tall)    | row-51 gridcell "estimate"          |
| 10   | Ctrl+End                                                      | row-991..row-1000 | row-986..row-1000       | 15 / 62          | 31776     | row-991, 0 (32 tall)   | row-1000 gridcell "estimate"        |
| 11   | Control (anchor off): place row 41 with 12px clipped (setup)  | row-41..row-51    | row-1, row-36..row-56   | 22 / 91          | 1292      | row-41, -12 (32 tall)  | body                                |
| 12   | Control (anchor off): click "Insert 3 rows above row 21"      | row-38..row-48    | row-1, row-33..row-53   | 22 / 91          | 1292      | row-38, -12 (32 tall)  | button "Insert 3 rows above row 21" |
| 13   | Baseline: every row mounted (window off), no scroll           | row-1..row-10     | row-1..row-1000         | 1000 / 4001      | 0         | row-1, 0 (32 tall)     | body                                |

- **Down from a visible row (steps 2 to 3).** Rows 42 to 51 are visible and
  row 51's Estimate cell has real focus; the scroll moved by one row (32 px).
- **Manual scroll with focus (steps 4 to 6).** While rows 100 to 109 are
  visible, row 50 stays mounted before the window between two spacers
  (1,568 px and 1,408 px) and keeps focus. Down then targets row 51 by index,
  reveals it with the minimum scroll (it is above the viewport, so its top
  aligns with the viewport top: scrollTop 1600 = 50 × 32) and focuses its
  Estimate cell.
- **Insertion above a clipped row (steps 7 to 8).** Three rows inserted at
  index 20 move scrollTop by exactly 96 px (3 × 32); row 41 stays first with
  the same -12 px offset. Without the ID anchor (steps 11 to 12) the offset
  stays, so row 38 takes row 41's place.
- **Re-entry (step 9).** Native Tab from the button before the grid lands on
  the remembered active cell, which stayed mounted because the active row is
  pinned. The browser's own focus scroll revealed it (scrollTop 1388 to
  1408); the grid intercepted no key.
- **Unmounted target (step 10).** Ctrl+End focuses row 1,000's Estimate cell,
  never mounted before, in one press.
- **DOM size.** 15 to 22 rows and 62 to 92 elements are mounted at every
  step, against 4,001 elements with every row mounted.

### 4.2 Gantt, variable height {#trace-gantt}

| Step | Action                                                      | Visible rows                     | Mounted rows                                                        | Rows / DOM nodes | scrollTop | Anchor (ID, offset px)  | Focused element                        |
| ---- | ----------------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------- | ---------------- | --------- | ----------------------- | -------------------------------------- |
| 1    | Place Build with 10px clipped at the top (setup)            | build, task-151..task-154        | task-1, task-146..task-150, build, task-151..task-159               | 16 / 98          | 6130      | build, -10 (72 tall)    | body                                   |
| 2    | Click "Insert five tasks above Build"                       | build, task-151..task-154        | task-1, new-1..new-5, build, task-151..task-159                     | 16 / 98          | 6570      | build, -10 (72 tall)    | button "Insert five tasks above Build" |
| 3    | Click the visible part of Build's row                       | build, task-151..task-154        | new-1..new-5, build, task-151..task-159                             | 15 / 93          | 6560      | build, 0 (72 tall)      | build row                              |
| 4    | ArrowUp (to the inserted task directly above Build)         | new-5, build, task-151..task-153 | task-150, new-1..new-5, build, task-151..task-158                   | 15 / 93          | 6508      | new-5, 0 (52 tall)      | new-5 row                              |
| 5    | End                                                         | task-296..task-299               | task-291..task-299                                                  | 9 / 56           | 13180     | task-296, -28 (52 tall) | task-299 row                           |
| 6    | Control (anchor off): place Build with 10px clipped (setup) | build, task-151..task-154        | task-1, task-146..task-150, build, task-151..task-159               | 16 / 98          | 6130      | build, -10 (72 tall)    | body                                   |
| 7    | Control (anchor off): click "Insert five tasks above Build" | new-1..new-4                     | task-1, task-146..task-150, new-1..new-5, build, task-151..task-153 | 15 / 92          | 6130      | new-1, -10 (52 tall)    | button "Insert five tasks above Build" |
| 8    | Baseline: every row mounted (window off), no scroll         | task-1..task-4                   | task-1..task-150, build, task-151..task-299                         | 300 / 1801       | 0         | task-1, 0 (32 tall)     | body                                   |

At every step the largest distance between a bar's center and its row's
center was 0 px, and the largest distance between a connector end (placed
from the size index) and the measured bar center was 0 px, over 14, 14, 14,
14, 8, 14, 13 and 299 connectors in steps 1 to 8.

- **Insertion above a clipped, wrapped row (steps 1 to 2).** Build keeps its
  -10 px offset after five tasks of 1 to 4 label lines are inserted directly
  above it. The 440 px scroll change has two parts: 160 px from the ID anchor
  (five unmeasured rows at the 32 px estimate) and 280 px from the shipped
  size-change anchoring once those rows mounted in the overscan and were
  measured. Without the ID anchor (steps 6 to 7) the new tasks take Build's
  place.
- **Minimum reveal (steps 3 to 4).** A click on Build's visible part scrolls
  10 px, exactly the clipped amount. ArrowUp to `new-5` scrolls 52 px, its
  measured height, and leaves it at offset 0 with focus. `new-5` was
  already mounted in the overscan and measured, so one reveal sufficed.
- **End (step 5).** Focus reaches the last task and the viewport is at the
  end of the content. `task-299` had never been mounted, so its size was the
  32 px estimate until it mounted (it measured 152 px). The prototype's
  reveal re-runs after each measurement until the offset is stable, and the
  step still ends exactly at the end of the content. The content was 13,540 px tall at that step against
  28,600 px when fully mounted, because unmounted rows still count at the
  32 px estimate: in measured mode the scroll height is an estimate until
  rows are seen, as in the DataTable's measured mode.
- **Alignment.** Bars live in their task's row, so wrapping cannot misalign
  them. Connectors that span rows only stay aligned because they are placed
  from the same size index that sizes the spacers.

### 4.3 Native DataTable comparison (shipped) {#trace-data-table}

`data-table/virtual-ledger` (a checkbox in every row):

| Step | Action                                                 | Visible rows           | Mounted rows                    | Rows / DOM nodes | scrollTop | Anchor (ID, offset px)    | Focused element                  |
| ---- | ------------------------------------------------------ | ---------------------- | ------------------------------- | ---------------- | --------- | ------------------------- | -------------------------------- |
| 1    | Load virtual-ledger                                    | entry-1..entry-7       | entry-1..entry-12               | 12 / 87          | 0         | entry-1, 0 (40 tall)      | body                             |
| 2    | Focus entry-11's checkbox (second-to-last mounted row) | entry-7..entry-14      | entry-1..entry-19               | 19 / 129         | 280       | entry-7, 0.5 (40 tall)    | entry-11 input "Select entry-11" |
| 3    | Tab                                                    | entry-7..entry-14      | entry-1..entry-19               | 19 / 129         | 280       | entry-7, 0.5 (40 tall)    | entry-12 input "Select entry-12" |
| 4    | Tab (first row past the initial window)                | entry-7..entry-14      | entry-1..entry-19               | 19 / 129         | 280       | entry-7, 0.5 (40 tall)    | entry-13 input "Select entry-13" |
| 5    | Shift+Tab                                              | entry-7..entry-14      | entry-1..entry-19               | 19 / 129         | 280       | entry-7, 0.5 (40 tall)    | entry-12 input "Select entry-12" |
| 6    | Shift+Tab                                              | entry-7..entry-14      | entry-1..entry-19               | 19 / 129         | 280       | entry-7, 0.5 (40 tall)    | entry-11 input "Select entry-11" |
| 7    | Focus entry-3's checkbox                               | entry-1..entry-7       | entry-1..entry-12               | 12 / 87          | 0         | entry-1, 0 (40 tall)      | entry-3 input "Select entry-3"   |
| 8    | Scroll the viewport to scrollTop 120000                | entry-3000..entry-3007 | entry-3, entry-2994..entry-3012 | 20 / 139         | 120000    | entry-3000, 0.5 (40 tall) | entry-3 input "Select entry-3"   |
| 9    | Tab (next stop is in unmounted entry-4)                | entry-3..entry-10      | entry-1..entry-16               | 16 / 111         | 121       | entry-3, -0.5 (40 tall)   | entry-4 input "Select entry-4"   |
| 10   | Shift+Tab                                              | entry-1..entry-7       | entry-1..entry-12               | 12 / 87          | 0         | entry-1, 0 (40 tall)      | entry-3 input "Select entry-3"   |

`data-table/virtual-audit-log` (a Retry button in every 40th row only):

| Step | Action                                                                     | Visible rows       | Mounted rows       | Rows / DOM nodes | scrollTop | Anchor (ID, offset px)   | Focused element                  |
| ---- | -------------------------------------------------------------------------- | ------------------ | ------------------ | ---------------- | --------- | ------------------------ | -------------------------------- |
| 1    | virtual-audit-log (rowHasTabbable hint on): focus the Action header button | event-1..event-7   | event-1..event-12  | 12 / 73          | 0         | event-1, 0 (36 tall)     | button "Action"                  |
| 2    | Tab                                                                        | event-33..event-40 | event-28..event-46 | 19 / 111         | 1189      | event-33, -0.5 (36 tall) | event-40 button "Retry event-40" |
| 3    | Tab                                                                        | event-73..event-80 | event-68..event-86 | 19 / 111         | 2629      | event-73, -0.5 (36 tall) | event-80 button "Retry event-80" |
| 4    | Shift+Tab                                                                  | event-40..event-47 | event-35..event-53 | 19 / 111         | 1441      | event-40, -0.5 (36 tall) | event-40 button "Retry event-40" |
| 5    | Shift+Tab                                                                  | event-1..event-7   | event-1..event-12  | 12 / 73          | 0         | event-1, 0 (36 tall)     | button "Action"                  |
| 6    | Hint off: focus the Action header button                                   | event-1..event-7   | event-1..event-12  | 12 / 73          | 0         | event-1, 0 (36 tall)     | button "Action"                  |
| 7    | Hint off: Tab press 1                                                      | event-33..event-40 | event-28..event-46 | 19 / 111         | 1189      | event-33, -0.5 (36 tall) | event-40 button "Retry event-40" |

Row IDs are the examples' own (`entry-N`, `event-N`, from
`data-virtual-index + 1`). The ±0.5 px anchor offsets come from the sticky
header's fractional bottom edge.

- **Native Tab near the window boundary (steps 2 to 6).** Focusing
  entry-11 programmatically let the browser scroll it into view (scrollTop
  280), which moved the window to entries 1 to 19. Tab and Shift+Tab then
  moved through entries 11, 12, 13, 12 and 11 natively, without any scroll,
  because the next control was always mounted.
- **Pinned focus and an unmounted next stop (steps 7 to 10).** entry-3 stays
  mounted and focused while entries 3,000 to 3,007 are visible. Tab, whose
  next stop entry-4 was not mounted, is handled by the viewport: it reveals
  entry-4 below the sticky header (scrollTop 121) and focuses its checkbox in
  one press. Shift+Tab back to the mounted entry-3 is native; the browser's
  focus scroll chose scrollTop 0.
- **Long runs without controls (audit log).** One Tab press reaches the next
  Retry 40 rows away (scrollTop 1189: the row is revealed at the bottom
  edge), with the `rowHasTabbable` hint and, in this run, also without it.
  Shift+Tab reveals event-40 at the top edge (scrollTop 1441) and the next
  Shift+Tab returns to the header.

The comparison with the prototypes: the DataTable's stops are ordinary
controls, so most presses stay native and the browser picks the scroll; the
viewport only intervenes when the next stop is unmounted. Grid and Gantt own
every movement key, so they always compute the target by index, reveal it
with the shared `'nearest'` math and focus with `preventScroll`.

## 5. Calculations: shared or local {#calculations}

### 5.1 Candidates that meet the two-view rule {#shared}

All but the last row below already live in the internal, unexported
`packages/vue/src/virtual-window.ts`, and the prototypes used them unchanged.

| Calculation                                                                                     | Inputs                                                                                                                                     | Result                                                                                           | Views that pass with it                                                                                                                                                              |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Size index (`createFixedSizeIndex`, `createPrefixSizeIndex`)                                    | Row count; a fixed size, or a size per row (measured, else the estimate)                                                                   | `offsetOf(i)`, `indexAt(offset)`, `totalSize`                                                    | DataTable (shipped, both traces); Grid, fixed (4.1, every step); Gantt, measured (4.2, spacers and connectors at 0 px error)                                                         |
| Window with one pinned index (`computeVirtualWindow`)                                           | Size index, body offset, viewport size, overscan, pinned index                                                                             | `start`, `end`, `visibleStart`, `visibleEnd`, `pinned`, spacers in DOM order                     | DataTable (4.3 ledger step 8, entry-3 pinned); Grid (4.1 step 5, row-50 pinned); Gantt (4.2 steps 1 to 2, the active row pinned)                                                     |
| Minimum reveal (`getScrollOffsetForIndex`, `'nearest'`)                                         | Size index, target index, viewport size, current offset                                                                                    | Body offset that fully reveals the row with the least movement, clamped                          | DataTable `scrollToRow` and Tab into unmounted rows (4.3 ledger step 9, audit steps 2 to 4); Grid (4.1 steps 3, 6 and 10); Gantt (4.2 steps 3 to 5)                                  |
| Size-change anchoring (`getAnchorAdjustment`)                                                   | First visible index; size changes `{ index, previousSize, nextSize }`                                                                      | Scroll delta that keeps the first visible row in place                                           | DataTable measured mode (shipped browser test "measures wrapping rows, keeps rows contiguous, and anchors expansion", not re-traced here); Gantt (4.2 step 2, the 280 px correction) |
| Size cache by row ID and source identity (`createVirtualSizeCache`)                             | Row ID, row object, measured size                                                                                                          | Cached size, or none when the row object was replaced                                            | DataTable measured mode (shipped); Gantt (4.2, every measured step)                                                                                                                  |
| **New: ID anchor across a row-set change** (prototype `replaceRows` in `fixture/row-window.js`) | Before: the first visible row's ID and its offset `offsetOf(visibleStart) - bodyOffset`. After: the new size index and that ID's new index | New body offset `offsetOf(newIndex) - offset`, so the row keeps its pixel offset, clipped or not | Grid (4.1 steps 7 to 8: row-41 keeps -12 px; control steps 11 to 12 fail without it); Gantt (4.2 steps 1 to 2: Build keeps -10 px; control steps 6 to 7 fail without it)             |

The ID anchor is the one calculation the shipped module lacks.
`getAnchorAdjustment` covers size changes at stable indices; an insertion
changes the indices themselves, so the anchor has to be found again by ID.
The two compose: in the Gantt insertion the ID anchor applied the estimates
and the size-change anchoring then corrected for the measured heights. The
DataTable does not need the ID anchor today: its approved V4 policy resets the
offset on sort, filter and page changes and keeps the raw offset on refresh.
Adopting it there would change shipped behavior and is a maintainer decision,
not part of this recommendation.

### 5.2 Calculations that stay local {#local}

| Calculation                                           | Why it stays in the host                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Which row is pinned                                   | The window takes one pinned index; the hosts choose it differently. The DataTable pins the row that holds DOM focus (`focusin` / `focusout`). A roving-tabindex grid or treegrid must pin its **active** row even when focus is outside, or its only Tab stop unmounts and Tab skips the widget: 4.1 step 1 keeps row-1 mounted with nothing focused, and step 9 re-enters on the pinned cell. |
| Tab traversal, `rowHasTabbable`, probe, focus catcher | DataTable only. Grid and Gantt have one Tab stop, and native Tab reached it without interception (4.1 step 9).                                                                                                                                                                                                                                                                                 |
| Focus-driven neighbor mounting (`i - 1`, `i + 1`)     | Serves native Tab to the adjacent row's control. Grid and Gantt move focus themselves and mount the target before focusing.                                                                                                                                                                                                                                                                    |
| Target selection for movement keys                    | Grid moves by cell and column, Gantt by row and hierarchy. Both compute the target in the row model by index; only the reveal is shared.                                                                                                                                                                                                                                                       |
| Reveal wrappers                                       | The DataTable subtracts its pre-body size and `scroll-padding` around the shared reveal; the prototypes have neither. The Gantt prototype also repeats the reveal after an unmeasured target mounts (4.2 step 5). Only one view has shown that need so far.                                                                                                                                    |
| Page Up / Page Down step                              | Grid (G2) and Gantt both count fully visible rows, so the step is a likely future candidate, but the prototypes do not implement it and there is no trace. Not proposed for sharing.                                                                                                                                                                                                           |
| ARIA positions                                        | The DataTable counts detail and footer rows (`data-table-virtual.ts`); the grid uses `index + 2`; the treegrid needs `aria-level`, `aria-posinset` and `aria-setsize`.                                                                                                                                                                                                                         |
| Timeline geometry                                     | Gantt only. Connectors and the today marker must be placed in pixels from the size index once rows can wrap (section 6.2).                                                                                                                                                                                                                                                                     |
| Measurement scheduling                                | The DataTable measures from a `ResizeObserver` and `nextTick`; the prototypes measure synchronously so each step is settled. The cadence belongs to the host's renderer.                                                                                                                                                                                                                       |

## 6. Questions from the specs {#questions}

### 6.1 DataGrid "Deferred: virtualized rows" {#grid-questions}

1. **How movement keys reach an unmounted row, and the page step with
   variable heights.** Answered for arrows and Ctrl+End: the grid resolves the
   target index in the row model, applies the shared `'nearest'` reveal,
   renders in the same task and focuses the cell with `preventScroll` (4.1
   steps 6 and 10). The same path would serve Ctrl+Home and Page Up / Page
   Down. The page step with variable heights is **deferred**: the prototype
   has fixed rows and no paging. The likely answer is to count fully visible
   rows from the size index rather than from the DOM, so unmounted rows count
   too; it needs its own trace.
2. **Keeping the active row mounted and the re-entry target.** Answered: pin
   the active row, not the focused row. Row 50 stayed mounted and focused
   through a manual scroll (4.1 step 5), and Tab from outside re-entered on
   the remembered cell, which was mounted only because it was pinned (step 9).
   The cost is at most one extra mounted row (21 rows instead of 20).
3. **Whether recovery's "next surviving row" may be unmounted.** Answered in
   section 8 (trace step 6): yes. Recovery
   already resolves IDs against the pre-update order in the row model, so it
   does not depend on mounting; the grid would then mount and reveal the
   result through the same reveal path before moving focus, as in question 1.
4. **`aria-rowcount` / `aria-rowindex` scope.** Answered by reasoning, not by
   assistive technology testing: follow the DataTable's V3 rule, positions
   relative to the windowed set. For the flat grid that set is every displayed
   row, so the prototype's `aria-rowcount` is rows + 1 and each row's index is
   its display index + 2. Both follow the current row model: after the
   insertion in 4.1 step 8 the count is 1,004, and Ctrl+End in step 10 focuses
   the row with index 1,004. In every Grid and DataTable step no mounted index
   exceeds the count. Screen reader verification is deferred to the
   implementation.
5. **Grid mode replaces Tab traversal and the focus catcher.** Answered: yes.
   With the active row pinned, the grid's only Tab stop is always in the DOM,
   so native Tab and Shift+Tab work without a keydown handler or a catcher
   (4.1 step 9).
6. **An open editor's row, and whether unmounting counts as removal.**
   Deferred for evidence: the prototype has no editor. The proposed answer
   follows from question 2: the editor sits in the active cell, whose row is
   pinned, so it never unmounts while editing; unmounting is therefore never
   a removal, and draft invalidation keeps keying on row-set membership and
   value changes only.

### 6.2 Gantt "Virtualized rows or columns" non-goal {#gantt-question}

The traces show that windowing itself does not break task and timeline
alignment, because both are cells of the same row. Two shipped assumptions
would change in a variable-height design: the recipe fixes the row height,
and connectors and the today marker are laid out in whole rows through
`--ghost-gantt-from-row` and `--ghost-gantt-to-row`. With wrapped labels they
need pixel offsets from the size index, which the prototype's connectors
showed at 0 px error. A fixed-height Gantt would avoid that change and could
use fixed mode, like the grid.

## 7. Recommendation {#recommendation}

**Do not build a shared virtualizer component, composable or primitive.** The
shared layer already exists: the internal `virtual-window.ts` module served a
cell-focused grid and a wrapped-label Gantt unchanged, for window range,
pinning, sizes, minimum reveal and size-change anchoring. Everything the three
views do differently (which row is pinned, Tab handling, keyboard targets,
ARIA positions, pre-body and scroll padding, timeline geometry, measurement
cadence) is host behavior and stays in each component.

**Extraction trigger.** Add the ID anchor (section 5.1, last row) to
`virtual-window.ts` as a pure function in the implementation change of
whichever of DataGrid or Gantt virtualization is approved first, with unit
tests for the clipped, unclipped and anchor-removed cases. Both views already
showed the same need and behavior, so the second host reuses it instead of
copying it. Add a reveal-after-measure helper or a shared Page Up / Page Down
step only when a second view traces the same need.

**Spec-first follow-ups** (in this order, each approved before code):

1. **DataGrid virtualized rows amendment.** Lift the deferral with the
   answers in section 6.1: pin the active row, reveal by index with
   `'nearest'`, page step from the size index, recovery through the model,
   editor row pinned. It needs a public opt-in (row height, overscan and a
   bounded viewport), which is a maintainer decision.
2. **Gantt virtualized rows amendment.** Lift the non-goal. First decide
   between keeping the fixed row height (fixed mode, no geometry change) and
   allowing wrapped labels (measured mode, connectors and today marker in
   pixels from the size index, and a recipe change).
3. **Optional DataTable decision.** Whether a data refresh should anchor the
   first visible row by ID instead of keeping the raw offset (a change to the
   approved V4 policy). Only if the maintainer wants it; nothing in this
   exploration requires it.

**Limitations.** The Grid and Gantt are prototypes, not the shipped
components, and implement only the keys listed in section 3. Manual scrolls
set `scrollTop`, which fires the same scroll event as wheel or scrollbar
input, because a headless wheel gesture does not scroll an exact distance. The
runs are headless Chromium only, without assistive technology. Hierarchy
collapse and DataTable insertion were not traced.

## 8. Shared contract for long lists {#shared-contract}

This section covers every GhostVue list, tree or grid that keeps only part of
its items in the DOM. "Host" means the component that does it. A host's own
specification may narrow a rule. It may not drop one without saying so.

### 8.1 Words {#contract-words}

- **Item:** one row, node or option, known by a key.
- **Active item:** the one that arrow keys start from. It is the only Tab stop of a
  grid, tree or listbox with roving focus, or the target of
  `aria-activedescendant`.
- **Place:** the first visible item that still exists, and the distance from its
  top edge to the top of the viewport, below a sticky header if there is one. The distance is negative when the item is
  clipped.

### 8.2 Rules {#contract-rules}

1. **Keys.** Every item has a stable, unique key from the consumer. The index is
   never a key. Focus, active state, selection, measured sizes and place are
   stored by key.
2. **Bounds.** A host mounts the visible items, `overscan` items on each side,
   and at most one more: the pinned item. (The DataTable also mounts the
   neighbours of a focused row, because native Tab needs them.) `overscan` is a whole number
   of at least 1, and 5 by default. The number of mounted items does not depend on the number of items.
3. **Pinned item.** The active item is always mounted. In a list with one Tab
   stop this holds even when focus is elsewhere, because Tab could not enter
   otherwise. The DataTable has a stop in each row and pins the row that holds
   focus.
4. **Scroll to an item.** The host finds the item by key in the data, not in the
   DOM. Keyboard movement scrolls the least distance that shows all of it, mounts
   it and then moves focus, all from one key press. An item taller than the
   viewport aligns its top. An unknown key does nothing.
5. **Data changes above the viewport.** After an insertion, a removal or a
   reorder that the reader did not ask for, the place is unchanged to within
   1 px. If the first visible item is gone, the next visible survivor keeps its
   own distance. If no visible item survives, the next survivor in the old order
   goes to the top, or else the last one before it. When
   nothing survives, as with a new page from a server, the list goes to the start. If
   the content has become too short to scroll that far, the nearest possible position
   is right.
6. **A new question.** Sorting, filtering, searching or changing page is a new
   question from the reader. A host either keeps the place as in rule 5 or goes
   to the start, and its specification says which. The DataTable goes to the
   start. Rule 7 applies in both cases.
7. **Active item removed.** The host recovers from the order before the change:
   the next survivor, or else the previous one. If nothing survives, it is
   the first new item, or the empty list itself when there is none. A
   host with its own approved order, such as the tree's step to a parent, keeps
   it.
   - Focus moves to the recovered item only when the removed one had focus.
   - The viewport moves to show the recovered item only when the removed one was
     visible and had focus. This may change the place that rule 5 keeps. A host that
     goes to the start under rule 6 stays at the start.
   - The recovered item may be one that was not mounted.
   - Leaving the window is not removal. It changes no state and emits nothing.
8. **Resizing.** A new height changes how many items are mounted and keeps the
   place. A new width makes every measured size stale, including those of
   unmounted items, and keeps the place after measuring again. If the first
   item becomes shorter than its clipped part, 1 px of it stays visible.
9. **Counts for assistive technology.** Mounted items carry their position in the
   data, not in the mounted part: `aria-rowindex` with `aria-rowcount` on a grid, table or treegrid,
   and `aria-posinset` with `aria-setsize` in a listbox, or in a tree and
   treegrid among the item's siblings. Both follow the
   current data in the same update. Spacers are hidden from assistive
   technology.

Selection of an unmounted item stays in the model, and copying or submitting it
works from the model.

### 8.3 Verified in the prototype {#contract-trace}

Rows 41 to 51 are visible at the start of each grid run, with row 41 clipped by
12 px and focus in row 50. The changes come from the application; focus and keys
are real input.

| Step   | Change                                                  | Place after              | Focus after                    | Rule |
| ------ | ------------------------------------------------------- | ------------------------ | ------------------------------ | ---- |
| 1      | Remove rows 10 to 12                                    | row 41, -12 px           | row 50                         | 5    |
| 2      | Remove row 41, the first visible row                    | row 42 stays at 20 px    | row 50                         | 5    |
| 3, 4   | Remove rows 50 and 51, then Down                        | unchanged by the removal | row 52, then row 53            | 7    |
| 5, 6   | Scroll to row 301, then remove row 50                   | row 301, 0 px            | row 51, not visible            | 3, 7 |
| 7, 8   | Focus a button outside, remove row 50, then Shift+Tab   | row 41, -12 px           | the button, then row 51        | 7    |
| 9      | Filter to every fourth row, which removes row 41        | row 42 stays at 20 px    | row 50, still visible          | 5, 7 |
| 10     | Filter to nothing                                       | none                     | the empty grid                 | 7    |
| 11, 12 | Replace every row with a new page of 200, then Down     | the start                | the first, then second new row | 5, 7 |
| 13     | Viewport from 320 to 480 px                             | row 41, -12 px           | row 50                         | 8    |
| 14     | Viewport to 160 px                                      | row 41, -12 px           | row 50, not visible            | 3, 8 |
| 16     | Gantt: Task column from 180 to 360 px, rows get shorter | Build, -30 px            | task 152                       | 8    |
| 17     | Gantt: Task column to 120 px, rows get taller           | Build, -30 px            | task 152                       | 8    |

Insertion above the viewport was already traced in 4.1 steps 7 and 8 and 4.2
steps 1 and 2. Between 13 and 26 rows were mounted while rows existed.

**Two deliberately broken runs** show what the rules prevent:

- **Without the anchor** (step 18) the scroll offset stays the same number.
  After removing rows 10 to 12 the reader sees row 44 where row 41 was.
- **Without recovery** (step 19) removing row 50 drops focus to the page, and the
  grid has no Tab stop left. A keyboard user cannot get back in.

Not verified here: reordering, an item taller than the viewport, touch scrolling,
other browser engines and screen readers. The adopting change supplies them.

### 8.4 What an adopting change must supply {#contract-evidence}

Each host runs the same cases against its real component, in Chromium, Firefox
and WebKit, and reads every value from the DOM.

| Invariant                                                                                                                   | Violating example                                      |
| --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Mounted items ≤ visible + 2 × `overscan` + 1, at 100 and at 10,000 items. DataTable: + 3.                                   | Every item that ever had focus stays mounted.          |
| The place moves by at most 1 px after prepend, removal, reorder and resize, except where rules 5 and 8 allow it.            | `scrollTop` is kept as a number.                       |
| With roving focus: exactly one item is a Tab stop, and it is in the DOM, after every case. In an empty list it is the list. | The active item unmounts while focus is outside.       |
| With roving focus: when the removed item had focus, `document.activeElement` is the recovered item.                         | Focus falls to `body`.                                 |
| Focus outside the host never moves into it.                                                                                 | A background refresh takes focus from a comment field. |
| One key press reaches an unmounted target.                                                                                  | The first press only scrolls.                          |
| The largest mounted position ≤ its count, and the count equals the current data (of its siblings, in a tree).               | A filter leaves the old `aria-rowcount`.               |
| `aria-activedescendant`, where used, always names an element in the DOM.                                                    | A combobox points to an option that was scrolled away. |

Shared parts: a unit test for the place calculation with a clipped, an unclipped
and a removed anchor belongs next to `virtual-window.ts`. The browser cases
belong in one helper under `tests/` that takes a host's selectors, so that the
second host reuses the cases instead of copying them. The first adopting change
adds both. Manual checks with NVDA and VoiceOver are recorded per host.

### 8.5 Compatibility {#contract-compatibility}

- The DataTable already follows rules 1 to 4 and 9 and chooses "go to the start"
  under rule 6. It has two exceptions. It keeps the raw scroll offset when data
  refreshes, which differs from rule 5. When the focused row is removed, focus goes to
  the viewport and not to the next row, which differs from rule 7. Both are approved
  behavior and stay until its own specification changes. Whether it follows rule 8 is
  checked when that happens.
- No host starts to window its items because of this section. Each needs an
  approved opt-in in its own specification, since windowing breaks the browser's
  find-in-page and printing for the items that are not mounted.
- `virtual-window.ts` stays internal. The place calculation is the only addition
  that this contract asks of it, and it arrives with the first host.

**Declined:** a public virtualizer component or composable, windowed columns, and
pinning more than one item.
