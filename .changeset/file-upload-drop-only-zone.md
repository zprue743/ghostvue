---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostFileUploadDropzone` accepts `clickToOpen` (default `true`). Set it to `false` to accept drops without opening the file picker on a click, for example when the zone wraps a whole page: links and controls inside keep working, and `GhostFileUploadTrigger` still opens the picker. The zone then carries `data-drop-only`, and the themed zone shows no pointer cursor or hover fill.
