---
'@ghostvue/themes': minor
---

`GhostLineChart` and `GhostBarChart` have ready-made stylesheets: `@ghostvue/themes/recipes/line-chart.css` and `@ghostvue/themes/recipes/bar-chart.css`.

They are opt-in. Import one next to your theme and put the chart inside `.ghost-theme` or `.ghost-themed-scope`. Colors follow the palette and color mode, and your own CSS always wins. `--ghost-line-chart-plot-height` and `--ghost-bar-chart-plot-height` change the height, and `--ghost-bar-chart-rows` gives a horizontal chart the height for its rows.
