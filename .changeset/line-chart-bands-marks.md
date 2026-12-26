---
'@ghostvue/vue': minor
---

`GhostLineChart` can draw a horizontal band between two y values with `referenceBands`, such as a normal range, and a vertical line at a point with `referencePoints`, such as an incident: `:reference-bands="[{ from: 100, to: 250, label: 'Normal' }]"` and `:reference-points="[{ pointKey: 'week-5', label: 'Outage' }]"`. They follow the rules of `referenceLines`: behind the series, not in the legend, the keyboard path or the table body, and stated once in the summary and once in the table caption. The automatic y axis covers every band, and a fixed `yDomain` cuts a band to the part inside it. Entries that cannot be used are dropped with a warning (GHOST121).

`LineChartMessages` has two new members, `referenceBandSummary` and `referencePointSummary`. An app that types a complete `LineChartMessages` object has to add them; a partial `messages` object needs no change. New parts for styling: `reference-band`, `reference-band-label`, `reference-point`, `reference-point-label`, `caption-reference-bands` and `caption-reference-points`. New types: `LineChartReferenceBand`, `LineChartReferenceBandText`, `LineChartReferencePoint` and `LineChartReferencePointText`.
