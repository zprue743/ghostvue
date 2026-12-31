---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

A column of `GhostDataTable` can name its row. Set `rowHeader: true` on one
column, and `GhostDataTableTable` and `GhostDataTablePreset` render its body
cells as row headers, so a screen reader reads the row's name with each value.
Its total cell is a row header too when the column has a `footerCell`.
CSS or tests of yours that look for `td` do not find the cells of that column.
Development warns with `GHOST073` about a second such column.
