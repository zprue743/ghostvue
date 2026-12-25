---
'@ghostvue/vue': patch
---

Fix lists and calendars that opened behind their own dialog. When a dialog mounted already open, a `GhostSelect`, `GhostDatePicker` or other overlay inside it could land before the dialog in `<body>` and render underneath it on a themed page. This hid the Column and Position lists in the `GhostBoard` Move to… dialog and the calendar in the `GhostScheduler` Reschedule dialog. `GhostPortal` now moves a nested portal after the portal that contains it, and appends to the end of the target each time it is enabled. Portals that move in the same update keep their declared order, so a dialog that the app opens in its own mounted hook stays above its backdrop.
