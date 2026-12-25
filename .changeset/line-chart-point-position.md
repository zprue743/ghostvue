---
'@ghostvue/vue': minor
---

`GhostLineChart` can space points by date or any other number with the new optional `pointPosition` prop: `:point-position="(point) => Date.parse(point.date)"`. Use it for measurements at irregular dates, such as one count per release. Only the drawing changes: keys, labels, order, arrow keys, readout and the exact values table stay the same, and ticks are still the points' own labels. The numbers must be finite and grow from each point to the next. If they do not, the points are evenly spaced, as without the prop, and development builds warn (GHOST119).
