---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostInteractiveSurface` has a `rest` prop. With `rest="visible"` its artwork, such as a scene in the `background` and `foreground` slots, also shows while no pointer is over the surface, on touch screens, with reduced motion and before the page's script has run, without moving. Spotlight, Edge Light and the X-Ray lens still wait for a pointer, and forced colors still hide everything. The default stays `hidden`. Check the contrast of text over artwork that is always there. New type: `InteractiveSurfaceRest`.
