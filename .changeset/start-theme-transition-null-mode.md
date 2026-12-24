---
'@ghostvue/themes': minor
---

`startThemeTransition(element, null)` now removes `data-ghost-mode`, so a Light, Dark and System switch can crossfade all three choices. The element returns to the mode of its nearest ancestor that sets one, or to the system preference when none does. Calls with `'light'` or `'dark'` are unchanged.
