---
'@ghostvue/vue': minor
---

`GhostDataGrid` columns can be aligned and sized without wrapper elements or position selectors.

- `DataGridColumnDef` has a new optional `align?: 'start' | 'end'` field, exported as `DataGridColumnAlign`. The grid reflects it as `data-align` on that column's header and body cells, and `@ghostvue/themes/recipes/data-grid.css` turns it into `text-align`.
- Every header and body cell now carries `data-column-id` with the column's `id`, exactly as given. Set a column's width with CSS on its header cell, such as `[data-part='columnheader'][data-column-id='amount'] { inline-size: 8rem }`.
- `getCellProps` from `useGhostDataGrid` returns both attributes. Custom markup adds them to its own header cells.

Upgrade note: replace wrapper spans and `:nth-child()` rules with `align` and `[data-column-id]`, which follow the column when the order changes. CSS of your own that already selects `[data-column-id]` now also matches cells inside a grid.
