---
'@ghostvue/vue': patch
---

Fix a `GhostHoverCard` that stayed open in Firefox and Safari after its focused element was removed, for example a button that a click replaces. It now closes after `closeDelay`, as in Chromium.
