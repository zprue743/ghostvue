---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

People can select a rectangle of cells in a `GhostDataGrid` and copy, cut and paste it, also
to and from a spreadsheet. Import `useGhostDataGridRanges` and pass its result to the new `ranges`
prop. A paste is one request with all its edits, so your app can save it as a whole and undo it in one
step. If one cell can't be changed, nothing is, and `onReject` gets the sentence that says why. The
data grid recipe styles selected cells, and `dataGridRanges` in `GhostConfigProvider` replaces the texts.

Nothing changes in a grid without `ranges`: its keys, pointer behavior and events stay as they are. One fix
applies to every grid: a cell with an empty text no longer causes a hydration warning.
