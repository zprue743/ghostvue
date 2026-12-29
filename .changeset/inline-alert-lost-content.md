---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Warn in development when `GhostInlineAlert` gets content outside its named slots (GHOST290), or has neither a title nor a message (GHOST291). Such an alert showed an empty box without any hint. An alert with `announce="status"` or `"alert"` may still start empty.
