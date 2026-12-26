---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostGantt` can show weeks, months and quarters. Set the new `timeScale` prop (type `GanttTimeScale`) from your own control; the default stays `day`. The bar of the focused row, or the date in the middle, keeps its place when the scale changes. Bars can be dragged by days and weeks; in the month and quarter scales, use Edit dates.

The root now has a `data-time-scale` attribute, and `messages.quarter` sets the quarter labels. It is a new required member of `GanttMessages`: the `messages` prop takes any part of it, but code that builds the whole object has to add it. The Gantt recipe has a day width for each scale. If you set `--ghost-gantt-day-width`, your width applies at every scale.
