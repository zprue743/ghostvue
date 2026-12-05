---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostDataTable` and `useGhostDataTable` accept `enablePagination` (default `true`). When `false`, a local table shows every filtered and sorted row as one page: `getRowModel()` returns the pre-pagination rows, `pageCount` is `1`, and the `pagination` v-model is ignored. Server tables (`manualPagination`) ignore the option. The themed `GhostDataTable` forwards it.
