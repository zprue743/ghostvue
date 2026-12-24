---
'@ghostvue/vue': minor
---

`@ghostvue/vue` now re-exports `parseZonedDateTime` and `toZoned` from `@internationalized/date`, with the `ZonedDateTime`, `CalendarDateTime` and `Time` types that the `GhostScheduler` types use. An app can build event times from `@ghostvue/vue` without installing its own copy of `@internationalized/date`. The values come from the same copy that `GhostScheduler` compares them with; a `ZonedDateTime` made by a different copy is read by `compare()` as a clock time without its zone. The Scheduler docs and examples now import them from `@ghostvue/vue`. `@ghostvue/themes` does not mirror them, because `GhostScheduler` has no themed wrapper.
