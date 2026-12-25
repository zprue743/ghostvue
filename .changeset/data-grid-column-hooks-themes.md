---
'@ghostvue/themes': minor
---

The opt-in `recipes/data-grid.css` aligns `GhostDataGrid` columns and keeps a long cell error inside its column.

- `data-align="start"` and `data-align="end"` on a column's cells set logical `text-align` on the header and the values. The error sentence stays start-aligned.
- A cell error no longer widens its column. It wraps in the width the column already has, and an unbroken URL or ID breaks inside the cell, so adding or removing an error does not move the columns.

Two visible changes when you upgrade: rows with a cell error can get taller, because the sentence wraps, and the editor now takes its cell's text alignment, so in a column you already end-align with your own CSS the text you edit moves to the end edge.
