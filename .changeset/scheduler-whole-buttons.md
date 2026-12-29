---
'@ghostvue/themes': patch
---

`recipes/scheduler.css` no longer cuts the Reschedule and Select buttons of an event
in half under a title of one line. When the time and buttons need more room than the
block has, a button that does not fit whole is left out until the row has focus. This was most visible in
narrow lanes and day columns, where the time wraps over several lines.
In an event with a rejected or pending move, the reason, the time and each button now
have a line of their own.
