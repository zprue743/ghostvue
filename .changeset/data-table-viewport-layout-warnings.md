---
'@ghostvue/vue': patch
---

`GhostDataTableViewport` now logs a development warning when the viewport has a vertical `writing-mode` (GHOST068), which row virtualization does not support, and when the table inside it is wrapped in a `GhostTable` `containHorizontal` scroll container (GHOST069), which adds a second scroll region and Tab stop.
