---
'@ghostvue/vue': minor
'@ghostvue/themes': patch
---

`GhostLineChart` draws the labels of reference lines, bands and marked points over the
series, with an outline, so they stay readable where a series runs through them. The
lines and bands stay behind the series. The outline is `Canvas`, and the theme's surface
color with `recipes/line-chart.css`. If the chart is on another background, such as a
raised card or a dark page without `color-scheme`, set it in your CSS:
`.my-chart [data-ghost-line-chart] text[data-reference-index] { stroke: … }`, where
`.my-chart` is an element around the chart, and set it back to `Canvas` in forced colors.
If you copied the styles of an example, copy its two new rules for
`text[data-reference-index]`. In the drawing, these labels now come after the series.
