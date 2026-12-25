---
'@ghostvue/vue': minor
---

`GhostLineChart` can fill the area between each line and zero with the new `area` prop, and draw steps that hold each value until the next point with `curve="step"`. A missing value leaves the fill empty from top to bottom. Areas of several series overlap and do not add up. Markers, dashes, cells, names, keys and the exact values table are unchanged, and so are charts that use neither prop. `area` draws no fill when a fixed `yDomain` leaves zero out, and development builds warn (GHOST120). The filled shapes have `data-part="area"` and `data-series-index` for styling.
