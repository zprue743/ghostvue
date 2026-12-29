---
'@ghostvue/themes': patch
---

`recipes/scheduler.css` no longer cuts the Reschedule and Select buttons of an event
in half under a title of one line. In a wide lane the buttons now stand beside the text.
In a lane under 20rem, a button that does not fit whole below the text is left out until
the row has focus. In an event with a rejected or pending move, the reason and the time
now have a line of their own, and in a lane under 20rem the overlap note shows with focus
only.
