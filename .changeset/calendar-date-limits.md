---
'@ghostvue/vue': patch
---

`GhostCalendar` and `GhostDatePicker` no longer hang in December 9999, and January 0001 renders all of its days instead of an empty grid. Keys and the month buttons stop at 0001-01-01 and 9999-12-31, and the padding date before 0001-01-01 is disabled. Month headings and date labels show the real year below 100 with its era ("January 1 AD") instead of a year in the 1900s.
