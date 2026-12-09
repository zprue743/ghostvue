---
'@ghostvue/vue': minor
---

Add opt-in row virtualization for `GhostDataTable`. Wrap the table in the new `GhostDataTableViewport` and give it a bounded block size: it becomes the table's named, focusable vertical scroll container, mounts only the rows near the visible area, and keeps the full scroll height with hidden spacer rows. Rows can have a fixed height (`rowHeight`) or be measured (`rowHeightMode="measured"`), and rows above the view are anchored when their size changes.

The table reports positions with `aria-rowcount` and `aria-rowindex`. `Tab` and `Shift+Tab` keep display order across unmounted rows, including entry from before and after the table; pass `rowHasTabbable` when only some rows have controls. A focused row stays mounted while it scrolls away. A new sort, filter, or page starts at the top. The viewport ref exposes `scrollToRow`, `scrollToOffset`, `getScrollOffset`, `range`, and `invalidateTabbableCache`.

The root's slot gains `virtualItems`, `virtualRange`, `headerRowProps`, `isVirtualized`, and `getFooterRowProps`. Without a viewport they list every row and add no attributes, so existing tables render exactly as before. `GhostDataTableTable` renders `virtualItems` and now builds cell contexts only for rows that render. `dataTableSpacerKeys` and the `DataTableVirtual*` types are exported.
