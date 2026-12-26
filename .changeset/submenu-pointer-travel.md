---
'@ghostvue/vue': patch
---

A submenu now stays open while the mouse moves toward it, however slowly or diagonally, and submenu triggers the pointer passes over on the way do not open. The same holds on the way back to its trigger. This applies to `GhostSubmenu` in `GhostDropdownMenu`, `GhostContextMenu` and `GhostMenubar`. Two timings change: a mouse that stops inside the path switches or closes up to 300 ms later than before, so up to 390 ms instead of 90 ms on another trigger and up to 520 ms instead of 220 ms elsewhere. Off the path, keys, presses, touch and pen behave as before. No API changes.
