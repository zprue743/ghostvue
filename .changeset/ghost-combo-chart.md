---
'@ghostvue/vue': minor
---

`GhostComboChart` draws bars and lines over the same row of points, such as sales and their plan.

- With `line-axis` the lines get their own axis for another unit. Both axes include 0, and both zeros are at the same height.
- Bars and then lines are one grid with one Tab stop, one readout and one table. Totals add up the bars only.
- `formatValue` of each axis puts the unit in every name, readout and table cell.
- `kind`, `'bar'` or `'line'`, narrows the series in events, callbacks and slots.
- For two units, the guide recommends two linked charts first.
