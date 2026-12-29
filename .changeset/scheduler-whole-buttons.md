---
'@ghostvue/themes': patch
---

`recipes/scheduler.css` no longer cuts the Reschedule and Select buttons of an event
in half. When the title, time and buttons need more room than the block has, a button
that does not fit whole is left out until the row has focus. This was most visible in
narrow lanes and day columns, where the time wraps over several lines.
