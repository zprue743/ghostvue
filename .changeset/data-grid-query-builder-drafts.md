---
'@ghostvue/vue': patch
---

Fix lost drafts, focus and Apply in `GhostDataGrid` and `GhostQueryBuilder`.

- `GhostDataGrid`: selecting text in a cell's editor with the mouse no longer discards the draft when the drag ends on the cell's padding.
- `GhostDataGrid`: when your app moves focus out of the grid during an update, for example to an undo button after it removes the focused row, the grid no longer takes focus back.
- `GhostQueryBuilder`: a half-typed value no longer blocks Apply after `readonly` turns on, because its editor and text are gone.
