---
'@ghostvue/vue': patch
---

`GhostScheduler` writes the times of its events faster. After a change to one of 600 events, the day columns are up to date about 20% sooner than in 0.10.0, and a timeline about 40% sooner. The texts are the same, except that an event in another calendar than the Gregorian one no longer gets a wrong "first" or "second" on days near a clock change.
