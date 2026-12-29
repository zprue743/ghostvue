---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

People can link two tasks of a `GhostGantt` by dragging from the start or finish of one to
another. Pass `startDependency` to turn on the handles. It gets the two tasks and the type of the link,
which your app adds to `dependencies` or refuses. The handles need a pointer, so also offer
a form that adds a link. The guide has an example with one. The Gantt recipe styles the
handles and the dashed line. New type: `GanttDependencyDraft`.
