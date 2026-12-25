---
'@ghostvue/vue': patch
---

Leave browser and system shortcuts alone in `GhostCalendarGrid`: arrow, Home, End and Page keys pressed with Alt, Control or Meta no longer move the date. `Shift+PageUp` and `Shift+PageDown` still move by a year. The grid also keeps its accessible name when a `GhostCalendarHeading` is replaced by another one.
