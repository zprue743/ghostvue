---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostGantt` can show your own columns, such as Owner and Status, between the dates and
the timeline. Pass `columns` with an `id`, a `header` and a `text` function for each, and
`'dependencies'` where you want that column. A `cell` slot fills a cell with more than
text. When you leave Dependencies out, it is out of view and screen readers still read it.
The Gantt recipe sets the width from `--ghost-gantt-column-width`, `8rem` by default. New
types: `GanttColumn` and `GanttCellSlotProps`.
