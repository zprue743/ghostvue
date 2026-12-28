---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

A `GhostLineChart` with one series has no legend, as in the bar chart, because it
repeated the chart's title. The plot moves up by that height, and in the recipe a very
narrow chart keeps less room above the plot. If the series name was visible only in the
legend, write it in the chart's title. Code that reads `[data-part='legend']` in such a
chart has to expect none, and CSS that hid it can go. With `interactiveLegend` the one
button stays, now also in the bar and combo charts, so a hidden series can be shown
again.
