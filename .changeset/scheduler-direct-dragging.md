---
'@ghostvue/vue': minor
---

`GhostScheduler` events can now be dragged on the timeline. An editable event moves with the mouse or a pen after 4 px of vertical movement, or on touch after a 500 ms press and hold (an earlier swipe still scrolls). The drag snaps to `snapMinutes` on the display zone's wall clock, keeps the event's elapsed duration across clock changes, stays inside `range`, previews the proposed times and overlaps on the row (`data-state="previewing"`), and scrolls the timeline near its top and bottom edges without scrolling the page. Release calls `requestReschedule` once with the same request the Reschedule editor makes for that start; the Reschedule action stays available in both views. `Escape` and interruptions cancel without a request, and a time change, removal or read-only change by the app cancels the drag and announces why. Set `--ghost-scheduler-hour-size` for dragging to start.
