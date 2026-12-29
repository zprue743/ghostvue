---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Headers of a `GhostDataGrid` can hold controls, such as a sort button and a filter. Render
them in the new `headerCell` of a column, and set `sort` for `aria-sort`. `ArrowUp`
in the first row then reaches the headers, `Enter` moves focus to their controls, and the
grid stays one Tab stop. `useGhostDataGrid` has `getHeaderCellProps` and
`getHeaderControlTabindex` for custom markup. The data grid recipe shows a focus ring on headers.
Nothing changes in a grid without `headerCell`.
