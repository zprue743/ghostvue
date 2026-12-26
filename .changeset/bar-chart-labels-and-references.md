---
'@ghostvue/vue': minor
---

`GhostBarChart` can print values at the ends of its bars and mark targets and ranges.

- `valueLabels` prints the value of each bar, or the total of each stack, past its end. All labels are left out when one would touch a bar or another label or leave the plot.
- `referenceLines` and `referenceBands` take the same entries as in `GhostLineChart`. Lines are drawn over the bars and bands behind them. Both are named in the summary and the table caption, and their labels stand outside the bars.

If you type a complete `BarChartMessages` object, add `referenceLineSummary` and `referenceBandSummary`. If your stylesheet sets the color of the drawing, set the `stroke` of `reference-line-casing` and `value-label` to your surface color.
