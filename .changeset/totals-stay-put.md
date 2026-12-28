---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

**Data tables can have a total row.** Give a column a `footerCell`, and `GhostDataTablePreset` and `GhostDataTableTable` add a row below the others. It receives every row that matches the filters, on all pages. In a virtualized table the row stays in view, and controls with keyboard focus never stop below it. Tables without a `footerCell` do not change.

**When you upgrade:** cells of a `GhostTableFoot` that you wrote yourself inside a themed `GhostDataTable` now have the padding and background of the table's other cells. Remove your own styles for that if you added any.
