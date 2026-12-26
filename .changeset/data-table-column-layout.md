---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `useGhostDataTableColumnLayout`, which lets people hide, show and reorder
the columns of a `GhostDataTable`. It keeps a small JSON layout that the app can
store, matches a saved layout to columns that were added or removed since, and
returns the columns to pass to the renderer. A virtualized
`GhostDataTablePreset` now measures its rows again when the columns it shows
change.
