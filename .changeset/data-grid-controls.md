---
'@ghostvue/vue': minor
---

Data grid cells can hold buttons, links, selects, checkboxes and other controls. Set `controls: true` on a column, render the controls in `cell`, and bind the new `controlTabindex` from its context as the `tabindex` of each one. `Enter` or `F2` moves focus into the cell, `Escape` moves it back, and the grid stays one `Tab` stop. `useGhostDataGrid` returns `getControlTabindex` for custom markup. `controlTabindex` is a required member of `DataGridCellContext`, so a test that builds such a context by hand needs to add it.
