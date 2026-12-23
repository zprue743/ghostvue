---
'@ghostvue/vue': patch
---

`GhostField` now logs the development warning `GHOST125` when it receives a `label` attribute. `label` is not a `GhostField` prop, so the attribute lands on the root element and leaves the control without an accessible name; the warning says to put the label text in a `GhostFieldLabel` instead. Rendering is unchanged, and production builds strip the warning.
