---
'@ghostvue/core': minor
---

`@ghostvue/core/gantt` has the date, hierarchy and dependency rules of `GhostGantt` without Vue. A server can tell what a date change did with `deriveGanttEditIntent`, find missing parents and loops with `buildGanttHierarchy`, and find dependencies that the chart cannot draw with `checkGanttDependencies`.
