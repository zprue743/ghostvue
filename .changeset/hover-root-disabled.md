---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostTooltip` and `GhostHoverCard` take `disabled`. It turns off the tooltip or card and leaves its triggers alone, so buttons still click and links still navigate: `<GhostTooltip :disabled="!collapsed">` for a navigation rail that shows its labels when open. Turning it on closes an open one at once, and focus inside a hover card goes back to its trigger.
