---
'@ghostvue/vue': patch
---

`GhostSlider` without a theme now responds to a press on its filled part. The fill used to block the track underneath it, so a click could raise a value but not lower it, and a click between two range thumbs did nothing.
