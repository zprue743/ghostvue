---
'@ghostvue/vue': minor
---

`GhostScheduler` can now show several resources, such as two rooms, on one timeline. Two optional props are new, and without them nothing changes:

- `countsAsOverlap(a, b)` narrows which events overlap. The scheduler calls it for events whose times intersect; return `false` when the pair does not count, for example because the events are in different rooms. It decides the timeline lanes and every overlap text and announcement. Events that share time but do not count can get the same lane, so place them apart with your own CSS.
- `eventAttrs(event)` adds a `class` and `data-*` attributes to each event's timeline row or agenda item, so your CSS can style events by their data. Other names, and the scheduler's own `data-*` names, are dropped with a development warning.

The types `SchedulerOverlapPredicate` and `SchedulerEventAttrs` are exported from `@ghostvue/vue`.
