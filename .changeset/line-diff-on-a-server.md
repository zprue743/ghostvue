---
'@ghostvue/core': minor
---

`@ghostvue/core/diff` compares two texts line by line without Vue. `computeLineDiff` returns the lines and the numbers of added and removed lines that `GhostDiff` shows, and `toLineDiffRows` leaves out the unchanged parts, so a server can list changed files or write a diff into an email. Each changed line carries its `counterpart`, the text it replaces or is replaced by.
