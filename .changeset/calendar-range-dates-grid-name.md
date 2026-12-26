---
'@ghostvue/vue': patch
---

`GhostCalendar` emits `CalendarDate` for both ends of a range, also when the bound range holds a `CalendarDateTime`. A `GhostCalendarGrid` without a heading, `aria-label` or `aria-labelledby` takes the visible month, such as "June 2024", as its name. An uncontrolled `GhostDatePicker` whose `defaultValue` has the shape of the other mode resets to empty instead of emitting that value.
