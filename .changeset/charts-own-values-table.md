---
'@ghostvue/vue': minor
---

`GhostLineChart`, `GhostBarChart`, `GhostComboChart` and `GhostScatterChart` take
`valuesTable="none"`, which leaves out the values table and its button for a page that
shows the same values in its own table. The guide of the line chart says when that is
right. `GhostLineChart` and `GhostBarChart` take `defaultValuesTableOpen`, so their
table can start open without a bound model. When the table's button goes away while it
has focus, focus now moves to the plot.
