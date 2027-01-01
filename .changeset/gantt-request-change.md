---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostGantt` sends every change to one function, `requestChange`: new dates from a drag or
from Edit dates, and drawn links. Return `accepted`, `rejected` with a sentence, or
`canceled`, also from a promise. While your server saves, the chart shows the change as
requested, with `data-gantt-pending`, and starts no other one. A refused change goes back,
and the chart shows and announces your reason. Apply the changes to your data with
`applyGanttChanges` from `@ghostvue/core/gantt`.

Send changes from your own buttons through the same function with `request()` of the
template ref or of `useGhostGantt()`.

`edit-request` and `startDependency` are deprecated. They work as before through all of 1.x,
and only without `requestChange`. With it, `linkHandles` turns on the handles for links.

New props `calendars`, `resources` and `assignments` hold working days of single tasks and who
works on what. `features` takes the features of the chart, each from a composable of its own.

`GhostGantt` grows by 4.1 kB and `gantt.css` by 0.1 kB (gzip).
