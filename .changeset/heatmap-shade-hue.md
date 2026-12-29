---
'@ghostvue/themes': minor
---

`defineTheme` takes `chartScaleHue` (`--chart-scale-hue` in the script), an OKLCH hue or a color that gives its hue. The five heatmap shades, `--ghost-chart-scale-0` to `-4`, move to that hue and keep their contrast, so a brand in warm colors no longer has blue heatmaps. Without it the generated CSS is unchanged.
