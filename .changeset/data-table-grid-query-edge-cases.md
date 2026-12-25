---
'@ghostvue/vue': patch
---

Fix sorting, focus and editing edge cases in `GhostDataTable`, `GhostDataGrid` and `GhostQueryBuilder`.

- `GhostDataTable`: one `NaN` or invalid date in a sorted column no longer leaves the other rows out of order. Without a `sortFn`, these values are placed like missing values, so `sortUndefined` decides where they go (last by default).
- `GhostDataTable`: when a detail row collapses and your app moves focus somewhere else, the expand button no longer takes it back.
- `GhostDataGrid`: an open editor keeps its text, selection and focus when its column becomes the row header.
- `GhostDataGrid`: when a focus trap cancels `Tab`, the editor closes and focus returns to its cell. Before, the editor stayed open but ignored `Enter` and `Escape`.
- `GhostQueryBuilder`: after a clear, reset, restore or remove, focus stays where your app moved it.
- `GhostQueryBuilder`: the default heading of a NOT group no longer depends on the browser's language, which could differ from the server-rendered text.
