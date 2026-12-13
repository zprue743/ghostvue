---
'@ghostvue/vue': patch
---

`GhostGantt` now follows chart scrolling during a bar gesture. When the treegrid scrolls by other means while a move or resize is active (a wheel, a trackpad, or the application setting its scroll position), the preview updates right away without a pointer move, and the release requests the dates that were shown. Before, such scroll was picked up only at the next pointer move, the next edge auto-scroll frame, or the release.
