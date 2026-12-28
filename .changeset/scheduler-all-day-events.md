---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostScheduler` shows holidays, conferences and other events that have dates and no
times. Pass them as `allDayEvents`, each with a `start` and an `end` date that are both
included. In day columns they are banners over their days, on the timeline a list above
the hours, and in the agenda the first items of each date. They are for reading: no
drag, selection or overlap. The new `allDayEvent` slot replaces the title and may hold
your own link or button.

Your CSS meets two new parts, `all-day-list` and `all-day-event`, and a banner has its
width in days in `--ghost-scheduler-column-span`. Without the prop nothing changes.
