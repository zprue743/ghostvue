---
'@ghostvue/vue': minor
---

**Data table columns can be resized and pinned.** `GhostDataTableTable` and `GhostDataTablePreset` take `columnWidths` and `pinnedColumns`, and the new `GhostDataTableColumnResizer` is a handle for the column header that works with a mouse, touch and the keyboard. Resizing one column leaves the others as they are, pinned columns never cover the control that has keyboard focus, and pins switch off on screens too narrow for them.

`useGhostDataTableColumnLayout` stores both, with `setColumnWidths` and `setColumnPinned`. Layouts saved before still load.

**A column header can hold a control of your own**, such as a filter button. List the columns in `headerControls` and render the control in `#headerControl`. It sits beside the sort button and never sorts.

**When you upgrade:** if `onLayoutChange` builds a new `{ order, hidden }` object, copy `widths` and `pinned` too, or they get lost. Storing the object you receive needs no change.
