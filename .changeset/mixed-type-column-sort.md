---
'@ghostvue/vue': patch
---

`GhostDataTable` sorts a column that mixes value types in one consistent order. Before, `2`, `10` and `'15'` had no fixed order, so the same rows could sort differently, or move between pages, when the data arrived in another order. Values are now grouped by type first: numbers and bigints, then dates, text, booleans and anything else.

Two kinds of column change. Numbers with a few strings such as `'n/a'` keep their numeric order, with the strings after them. In a column that mixes numbers with numbers written as text, the text now comes after every number; return a number from the column's `accessorFn` to sort them together. Columns with one type, columns with a `sortFn` and server-sorted tables are unchanged.
