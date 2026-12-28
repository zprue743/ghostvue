---
'@ghostvue/core': minor
---

`@ghostvue/core/gantt` has three functions for plans with links. `pushGanttSuccessors`
finds the later tasks that must move after a delay, `rollUpGanttParents` the dates of
parents from the tasks below them, and `findGanttSlack` how many working days each task
can slip. They skip the days off that you name, report circles and links they could not
count, and change none of your data. New types: `GanttPlanOptions`,
`GanttScheduleChange` and `GanttPlanProblem`.
