---
'@ghostvue/vue': minor
---

`GhostBarChart` can draw series side by side or as shares.

- `layout="grouped"` draws one bar for each series at each point, from zero. A series keeps its place when a value is zero or missing. `totals` is off by default in this layout.
- `layout="percent"` draws one full bar for each point and states values with their share, such as "6 (33%)". The axis runs from 0% to 100%, so `valueDomain` is ignored.

The default is still `stacked`, and the arrow keys are the same in every layout. The root has the layout in `data-bar-layout`. If you type a complete `BarChartMessages` object, add `valueWithShare` and `valueWithoutShare`. `BarChartReadoutRow` gains `share`, and the context of `messages.summary` gains `layout`.
