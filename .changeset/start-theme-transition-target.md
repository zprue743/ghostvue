---
'@ghostvue/themes': minor
---

`startThemeTransition` can change the palette, mode and density in one crossfade: `startThemeTransition(element, { theme: 'calm', mode: 'dark', density: 'compact' })`. A key you leave out keeps its attribute, and `null` removes it. The positional form works as before.

Two problems are fixed for every caller. Quick calls no longer log an unhandled `AbortError`, and the newest value always wins. If the browser does not start the crossfade within 500 ms, the attributes change without one, where before they could stay on the old theme.
