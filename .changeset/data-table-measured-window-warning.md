---
'@ghostvue/vue': patch
---

Stop `GhostDataTableViewport` from logging the GHOST066 "too many data rows mounted" warning in development when `rowHeightMode="measured"` finds rows taller than `rowHeight`. The check now counts the mounted rows against the window they were rendered for. A table that renders rows outside the window still reports GHOST066.
