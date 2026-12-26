---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostCalendar` has `selection-mode="multiple"` for several single dates, such as days off. Activating a day adds or removes it, and `v-model` holds a sorted `CalendarDate[]`. The slot and `useGhostCalendar` report an array in this mode only. `GhostCalendarSelectionMode` gains `'multiple'`, so an exhaustive `switch` or a `Record` over it needs the new case.
