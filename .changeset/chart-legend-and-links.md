---
'@ghostvue/vue': minor
---

`GhostLineChart` and `GhostBarChart` can hide series and can be linked.

**Hide series.** With `interactiveLegend` the legend becomes a toolbar with a toggle button for each series. A hidden series leaves the drawing, the grid, the readout, the exact values table and the automatic range, and bar totals add up what is shown. The other series keep their colors, markers and patterns. Bind `v-model:hiddenSeries` to own the list of hidden keys, or start from `defaultHiddenSeries`. With every series hidden the plot shows `messages.allHidden`.

**Link charts.** Charts emit `inspect` when the reader points at or moves to a value, and show the point named by `linkedPoint`. Pass the key from one to the other to compare two units without a second axis.

A chart that uses none of these keeps its markup. If you type a complete `LineChartMessages` or `BarChartMessages` object, add `hiddenSummary` and `allHidden`. `LineChartReadoutRow` and `BarChartReadoutRow` gain `seriesIndex`, the position in the full series list.
