---
'@ghostvue/themes': patch
---

A loading `GhostButton`, or `GhostLink` with `appearance="button"`, now hides everything in its slot. Before, only text without its own color disappeared, and a colored icon, an image or a badge stayed visible under the loading ring. Your own `data-part="loading-indicator"` element stays visible at any depth. The size and the accessible name of the button do not change.
