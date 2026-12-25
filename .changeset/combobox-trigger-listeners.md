---
'@ghostvue/vue': patch
---

Call the app's `click` and `keydown` listeners on `GhostComboboxTrigger`. They were dropped without a warning. They run before the trigger's own handling, and `preventDefault()` in one of them stops the list from toggling.
