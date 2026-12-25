---
'@ghostvue/vue': minor
---

`GhostLineChart` can draw horizontal reference lines, such as a limit, with the new optional `referenceLines` prop: `:reference-lines="[{ value: 8, label: 'Capacity' }]"`. Each line is drawn behind the series with its label. It is not data, so it is not focusable and stays out of the legend, the arrow keys, the readout and the table body. Its text is stated once in the plot summary and once in the table caption. The automatic y axis grows to include every line; a line outside a fixed `yDomain` is not drawn, and development builds warn. New exported types: `LineChartReferenceLine` and `LineChartReferenceLineText`.

Upgrade notes:

- `LineChartMessages` has a new member, `referenceLineSummary`, which writes that text. The `messages` prop still accepts a partial object. If your app declares a complete object typed as `LineChartMessages`, the type check fails until you add the member. If you translate the messages, add it before you use `referenceLines`, or its text stays in English.
- `formatValue` is also called for reference line values, without an observation, as it already is for y ticks. If yours treats a missing observation as "this is a tick", it now formats reference lines the same way.
