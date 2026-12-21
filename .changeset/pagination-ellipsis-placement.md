---
'@ghostvue/vue': patch
---

Fix the `placement` slot prop of the `GhostPagination` `ellipsis` slot. It was assigned by order, so a single gap after the current page (page 1 of 20) reported `start`. It now reports the side of the current page the gap is on: `start` before it, `end` after it. `getPaginationRange` returns the same corrected `placement`.
