---
'@ghostvue/core': minor
---

`@ghostvue/core/scheduler` has the times and overlap rules of `GhostScheduler` without Vue. A server can find what a proposed time overlaps with `layoutSchedule` and `findScheduleOverlaps`, check a local time that a clock change skips or repeats with `classifyTypedTime`, and move an event without changing its length with `buildSchedulerRequest`.
