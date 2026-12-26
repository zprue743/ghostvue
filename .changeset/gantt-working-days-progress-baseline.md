---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostGantt` shows non-working days, progress and baseline dates.

- `isNonWorkingDay` answers for one date. The chart shades those days in the day and week scales and counts the working days of each span. Dragging and Edit dates still accept every date.
- `progress` (0 to 100) and `baseline` on a task are drawn with its bar.
- The row's description starts with the three as text, such as "3 working days. 40% complete. Baseline June 3 to June 4, 2 days." The new `taskDetails` message (context type `GanttTaskDetailsContext`) replaces it.

The chart now reads `progress` and `baseline` from your task records. If a record already has a field with one of these names, the chart starts to show it: a `progress` of 0.4 reads as "0% complete". A type that extends `GanttTask` with another type for one of them no longer compiles. Rename your field, or map your records before you pass them.
