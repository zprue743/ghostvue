---
'@ghostvue/vue': patch
---

A local `GhostDataTable` now drops a removed row from `selectedRowIds` and `expandedRowIds` when the row leaves the reactive `data` array in place, for example with `splice`. Only a new array did this before, so a bulk action could still receive the id of a deleted row.

If you refresh rows by emptying the array in place, loading, and then pushing the new rows, the selection is now cleared when the array is emptied, as it is when you assign `[]`. Assign the new array once it has loaded to keep the selection. Tables with `manualPagination` or `manualFiltering` still never drop ids.
