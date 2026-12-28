---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

The days of a `GhostCalendar` can have the text they show in their accessible name.
Pass `cellText` to `GhostCalendarGrid`, or to a `GhostCalendarCell` that you place
yourself: a function that gets the props of the `#cell` slot and returns the text of
that day. "Wednesday, December 15, 2027" becomes "Wednesday, December 15, 2027, 15 Yoga
2 more", so a screen reader reads the titles in the day and voice control finds them.

Without the prop, or for a day without text, the name stays the date. The new type is
`GhostCalendarCellText`.
