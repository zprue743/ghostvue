---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Move the last six components from `experimental` to `beta`: GhostBarChart,
GhostBoard, GhostDiff, GhostHeatmap, GhostScatterChart, and GhostScheduler, with
their parts and themed versions. Six parts of components that are already `beta`
follow: GhostCalendarCell, GhostContextMenuGroup, GhostMenubarGroup,
GhostSegmentedControlIndicator, GhostSelectGroup, and GhostSelectLabel.

Every component is now at least `beta`. Behavior and types do not change. A
breaking change to one of these components now needs migration notes. Their manual
screen reader reviews are not done yet; those are due before `stable`.
