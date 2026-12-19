---
'@ghostvue/vue': patch
---

Declare `GhostFileUpload`'s keyboard contract on the root manifest (Enter and Space on the trigger and remove buttons, Tab and Shift+Tab across them) and record passed automated keyboard evidence on the root, `GhostFileUploadTrigger` and `GhostFileUploadItemRemove`. A new browser test covers Tab entry, Shift+Tab, and skipping disabled controls. No runtime behavior changes.
