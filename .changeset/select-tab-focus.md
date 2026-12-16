---
'@ghostvue/vue': patch
---

Fix `Tab` and `Shift+Tab` from an open `GhostSelect` list. They close the list without selecting and move to the stop after or before the trigger. They used to continue from the end of the page, where the list is portaled, and focus was lost to the page body.
