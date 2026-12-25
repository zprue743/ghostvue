---
'@ghostvue/vue': patch
---

`GhostForm` no longer shows a server error on a value the user typed after submitting. The submit event's `setFieldErrors` does nothing once that field has changed, or its list row has moved or been removed. Errors for unchanged fields now also stay when another field is still being checked.
