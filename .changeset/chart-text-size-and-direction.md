---
'@ghostvue/vue': patch
---

Two chart fixes, in `GhostLineChart` and `GhostBarChart`:

- Axis labels no longer overlap when a reader enlarges the browser's text. The room for ticks, axis titles, direct labels and the readout now follows the font size of the tick labels. A chart whose tick labels are larger than 12 pixels at the default text size gets larger axis areas; charts with 12-pixel labels look the same. The `--ghost-line-chart-*` and `--ghost-bar-chart-*` lengths also accept `rem`. A length you set is used as written, so change it from `px` to `rem` to make it follow the text size.
- A chart without a `dir` prop now flips at once when the page's `dir` attribute changes. It used to wait for the next resize.
