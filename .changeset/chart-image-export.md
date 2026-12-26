---
'@ghostvue/vue': minor
---

`chartToSvg` and `chartToPng` turn a line, bar, combo or scatter chart into an SVG string or a PNG file, for a report or a message.

- The picture is the chart as it looks now: size, theme and shown series, with an optional title and the legend above it.
- The SVG needs nothing from the page: colors and text styles are written into it, and labels are escaped.
- Both take the chart's template ref or its root element. An app that does not use them does not download them.
- The line chart guide also shows how to write the same numbers as CSV.
