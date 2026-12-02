---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add an `accessibleLabel` prop to the `GhostCalendarGrid` `#cell` slot and the `GhostCalendarCell` default slot. It is the full localized date the cell already uses as its `aria-label`, such as "Saturday, June 15, 2024", and is not the visible day; render `date.day` for the day number. The `formattedDate` slot prop is deprecated: it is still passed with the same value and type, and will not be removed before 1.0. Themed `GhostCalendarGrid` and `GhostCalendarCell` now type their slots the same way, and `@ghostvue/themes` re-exports `GhostCalendarGridCellSlotProps`. The Calendar guide adds a themed custom day cell example that keeps the day number and marks days with a dot.
