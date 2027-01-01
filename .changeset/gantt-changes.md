---
'@ghostvue/core': minor
---

Describe every edit of a Gantt plan as data. `@ghostvue/core/gantt` has the new functions `applyGanttChanges`, `invertGanttChanges` and `setGanttTask`, which apply and undo changes of tasks, links and people without Vue. A task can have a `duration`, `constraints`, a `deadline`, a `calendarId` and be `manual`. The chart does not use these fields yet.
