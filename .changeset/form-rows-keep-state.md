---
'@ghostvue/vue': patch
---

Keep errors, touched state and focus with their list row in a `GhostForm`. Before, they belonged to the index, so moving or removing a row left its error on another one. A row is recognized by its object, so nothing changes for lists of plain strings or for rows that you replace with copies. An error from a save that is still running now follows a row that moved, instead of being dropped.
