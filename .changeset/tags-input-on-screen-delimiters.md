---
'@ghostvue/vue': patch
---

`GhostTagsInput` now adds a tag when an on-screen keyboard types one of the `delimiters`. Android keyboards do not say which key was pressed, so a typed comma used to stay in the text.
