---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Columns of a `GhostDataGrid` can be resized and pinned, with the same props as in the data table:
`columnWidths` and `pinnedColumns`. Put a `GhostDataTableColumnResizer` in a column's
`headerCell` for the handle. The active cell is never under a pinned one, and an open
draft stays when its column is resized, pinned or moved. The data grid recipe styles
pinned cells. Nothing changes in a grid without the two props.

A disabled `GhostDataTableColumnResizer` is no Tab stop now, also when it is given a `tabindex`.
