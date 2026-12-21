---
'@ghostvue/themes': patch
---

Forward what the themed manifests already describe. The themed `GhostAccordion` and `GhostAccordionContent` now forward `element`, `focus()` and `blur()` from the headless parts, as the themed trigger does. The themed `GhostCalendarHeader`, `GhostCalendarHeading`, `GhostCalendarPrevButton`, `GhostCalendarNextButton` and `GhostCalendarCell` forward `element`, `focus()` and `blur()` like the themed grid, and a ref on the themed `GhostCalendar` root now exposes `element` as its `.ghost-themed-scope` container. The themed `GhostPagination` now passes the `page` and `ellipsis` slots, with their slot props, to the headless component instead of always rendering the defaults.
