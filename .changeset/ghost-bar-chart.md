---
'@ghostvue/vue': minor
---

New `GhostBarChart` (`experimental`): a headless SVG bar chart that draws stacked columns or stacked rows, and plain bars with one series. It takes the same `points` and `series` as `GhostLineChart`, so one dataset fits both charts.

- Each value can be reached with the arrow keys, a mouse, touch or a screen reader. With `activatable`, Enter, a click or a table button emits `activate`, and `focusPoint` returns focus after your drill-down.
- The readout, the cell names and the values table include the total. A missing value says "No data" and marks its total as incomplete, and a point with only zeros draws a line on the baseline.
- Each series has a fill pattern as well as a color. Set `pattern: 'solid'` on a series to turn it off.

It has no `@ghostvue/themes` recipe yet. Style it with its `data-part` hooks and the `--ghost-chart-series-0` to `--ghost-chart-series-3` colors; the guide's examples carry a stylesheet to copy.
