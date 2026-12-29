---
'@ghostvue/vue': patch
---

A tracking `GhostInteractiveSurface`, or any element using
`useGhostInteractiveSurface`, now re-measures when it resizes or the window
resizes under a still pointer, the same way it already did on scroll. Before,
the glow and the X-Ray lens stayed where the pointer had been in the old box
until the next pointer move.
