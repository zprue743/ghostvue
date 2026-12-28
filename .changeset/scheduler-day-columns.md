---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostScheduler` has a new view, `view="days"`: one column for each day that `range`
touches, with the headings above them. A day, a work week and a week are ranges that your
app chooses. All columns share one clock, so 9:00 AM is at one height in each, and a
column hatches the hour that its day skips or does not repeat. An event can be dragged to
another day at the same time, `ArrowLeft` and `ArrowRight` go from column to column, and
an event past midnight stays one event. The scheduler recipe styles all of it.

`SchedulerView` has one more member. A `switch` that must cover every view no longer
compiles until you add `'days'`.

New names: `eventAttrs` can no longer set `data-today`. With day columns your CSS meets
the parts `head`, `column-heading`, `missing-time` and `continuation` and the custom
properties `--ghost-scheduler-column` and `--ghost-scheduler-columns`. The recipe reads
`--ghost-scheduler-column-min-size`, 8rem without it.
