---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostGantt` shows all four dependency types: `finish-to-start`, `start-to-start`, `finish-to-finish` and `start-to-finish`. The text of each row and the connector name the same two edges. The new `lagDays` on a dependency adds "2 days lag" or "1 day lead" to the text; the chart never checks or moves a date by it.

`GanttDependencyType` grows from one member to four, so a `switch` or `Record` that must cover every member no longer compiles until you add the others. If you replace the `dependencyBefore` or `dependencyAfter` message, read `dependency.type` before you supply other types. A dependency with an unknown `type` was described as finish-to-start; now it is left out, with a warning in development. Connectors have a `data-type` attribute, and the Gantt recipe draws each type.
