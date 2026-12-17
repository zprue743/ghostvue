---
'@ghostvue/vue': patch
---

Fix `GhostCalendar` keyboard focus and month announcements. The grid keeps one tab stop when the visible month does not contain the focused date (after the previous/next buttons, a controlled `visibleMonth` change, or an initial month without `today`). `PageUp` / `PageDown`, with or without `Shift`, now stop at `minValue` / `maxValue` instead of dropping focus. `GhostCalendarHeading` no longer sets `aria-live`, so a month change is announced once. Non-button cells are no longer tab stops while the calendar is disabled.
