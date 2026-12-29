---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

A `GhostDataGrid` can hold thousands of rows. Import `useGhostDataGridRowWindow`, pass its result to the new
`rowWindow` prop, and set a height with `viewportAttrs`. Only the rows near the visible ones are then in the
page. The keys, `focusCell`, ranges and screen reader positions cover every row, an open editor keeps
its draft when it is scrolled away, and the visible rows stay in place when rows are added or removed above them.
`scrollToRow` shows a row without moving focus. The browser's own search and printing reach only the rows in
the page, so leave the window out of a grid that people print.

A grid without `rowWindow` keeps its markup. In every grid, a click on a cell that is partly out of view now leaves the
page where it is.
