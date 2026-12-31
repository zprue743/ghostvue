---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostDiff` and `GhostDiffSideBySide` take `beforeStart` and `afterStart`, the
line numbers where two excerpts begin in their files. They move the numbers on
screen and the ones that the `line` and `belowLine` slots receive. Both are 1 by
default, so nothing changes without them.
