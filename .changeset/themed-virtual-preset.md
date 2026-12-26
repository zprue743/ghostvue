---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`virtualization` now works fully on the themed `GhostDataTablePreset`. The theme styles the virtualized table like any other, sizes fixed rows to `rowHeight`, and keeps a `stickyHeader` inside the viewport without covering a focused row. The preset's template ref exposes `scrollToRow`, `scrollToOffset`, `getScrollOffset` and `invalidateTabbableCache`, as the headless one does.

If your app styled the themed preset's viewport and rows itself, your rules still win, and most of them can go.

`GhostDataTablePreset` and `GhostDataTableTable` put `data-column-id` on each data column's header cell, so a column's width can follow it when columns are hidden or moved.
