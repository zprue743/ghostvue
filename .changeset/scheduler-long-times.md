---
'@ghostvue/themes': patch
---

`recipes/scheduler.css` no longer lets a long time hide the Reschedule button of an event
in a lane under 20rem, or cuts the last line of that time in half. The time ends after a
whole line and leaves room for a button, if at least two lines of it still show. Focus
from the keyboard shows all of it.
