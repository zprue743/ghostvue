---
'@ghostvue/themes': minor
---

The themes now define four chart series colors: `chart.series.0` to `chart.series.3`, published as `--ghost-chart-series-0` to `--ghost-chart-series-3`. They are the same in every palette and change with the color mode. Each has at least 4.5:1 contrast against `surface.bg` in the flagship palettes, so a label can share its series' color, and at least 3:1 against the next series. In forced colors they become `CanvasText`. Set the custom properties on any scope to use your own colors.
