---
'@ghostvue/vue': patch
---

`GhostScheduler` no longer hangs when its range ends on 9999-12-31, the last date `CalendarDate` can hold.
