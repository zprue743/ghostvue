---
'@ghostvue/vue': patch
---

`GhostScheduler`'s `PageUp` and `PageDown` now page by the hour size the timeline is drawn with when `--ghost-scheduler-hour-size` uses a unit other than pixels or a `calc()`. They measure it the way a drag does instead of reading the number at the start of the raw value, which paged `3rem` as 3 pixels and fell back to 48 pixels for a `calc()`. They still page by 48 pixels per hour when the variable does not resolve.
