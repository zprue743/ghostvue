---
'@ghostvue/core': minor
'@ghostvue/vue': minor
---

`requestReschedule` of `GhostScheduler` can answer `{ status: 'canceled' }`, for an app
that asks something first, such as "This one or all?", and gets "never mind". An open
editor keeps its draft, a dragged event shows its saved times again, and nothing is shown
as an error or announced.

`SchedulerOutcome` has one more member. A `switch` over its `status` that must cover
every case no longer compiles until you add `'canceled'`.
