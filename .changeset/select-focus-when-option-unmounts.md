---
'@ghostvue/vue': patch
---

Keep keyboard focus in an open single `GhostSelect` when the focused option is removed: it moves to the next option, then the previous one, then the list. In both single and multiple mode, focus now stays on the same option when a refresh gives every option a new `key`.
