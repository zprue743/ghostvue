---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

A `GhostDataGrid` can show a total row. Give a column a `footerCell`, as in the data table: a function that gets
every row and returns what to show. The total follows each edit that your app accepts. `ArrowDown` in the last row reaches it, it can be copied
but not edited, and with a `rowWindow` it stays at the bottom while the rows scroll. For custom markup, `useGhostDataGrid` has
`getFooterCellProps`. The new type is `DataGridFooterCellContext`. The data grid recipe styles the row.

Nothing changes in a grid without a `footerCell`, except for one fix: `Page Down` and `Page Up` no longer
skip rows that lie under a sticky header.
