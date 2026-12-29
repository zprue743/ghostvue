---
'@ghostvue/vue': patch
---

`GhostDataGrid` no longer renders the content of every cell again at each arrow key. The `cell` and `headerCell` hooks of a
column now run when its row, the column or reactive state that they read changes, so a hook with slow content no
longer slows the keys down.
