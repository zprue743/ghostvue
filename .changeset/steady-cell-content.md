---
'@ghostvue/vue': patch
---

`GhostDataGrid` no longer renders the content of every cell again at each arrow key, so a `cell` or `toDraftText` hook with
slow content no longer slows the keys down. New data, new columns and reactive state that a hook reads still update the
cells. A hook that reads a plain variable no longer picks up its change at the next key: make the variable a `ref`.
