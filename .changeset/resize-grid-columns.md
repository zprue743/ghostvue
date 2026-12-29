---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Columns of a `GhostDataGrid` can be resized and pinned, with the same props as in the data table:
`columnWidths` and `pinnedColumns`. Put a `GhostDataTableColumnResizer` in a column's
`headerCell` for the handle. The active cell is never under a pinned one. An open
draft stays when your code changes the width, pin or place of its column. Pressing the
handle discards it, like any press on a header control. The data grid recipe styles
pinned cells. Nothing changes in a grid without the two props.

A disabled `GhostDataTableColumnResizer` is no Tab stop now, also when it is given a `tabindex`.
