---
'@ghostvue/vue': patch
---

A server data table no longer offers to select every matching row while the rows on screen belong to the previous filter. Before, choosing all matches while a new filter was loading, or after that request failed, could pair the new filter with the old total: a "disputed" filter sent with the count of unpaid invoices. `canSelectAllMatching` is now `false` after a filter change until `data` or `rowCount` changes.
