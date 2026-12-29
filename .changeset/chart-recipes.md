---
'@ghostvue/themes': minor
'@ghostvue/vue': patch
---

Six more charts have an opt-in theme recipe, so you no longer need to copy the CSS of an
example: `recipes/combo-chart.css`, `recipes/scatter-chart.css`,
`recipes/bullet-chart.css`, `recipes/pie-chart.css`, `recipes/heatmap.css` and
`recipes/sparkline.css`.

```ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/combo-chart.css'
```

Set a size with a custom property, such as `--ghost-combo-chart-plot-height` or
`--ghost-pie-chart-size`, on the chart or on anything around it. `default.css` does not
load these files, so an app that keeps its own CSS sees no change.

With the line and bar chart recipes, the 9th to 12th series now get a color too. The
manifests of `@ghostvue/vue` list the new properties and the `data-ghost-*` attributes that
the recipes start at.
