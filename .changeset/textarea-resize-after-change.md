---
'@ghostvue/vue': patch
---

Fix the height of a `GhostTextarea` with `auto-resize` when the app sets the text, for example when it clears the field after sending. The field was measured before the new text was in it.
