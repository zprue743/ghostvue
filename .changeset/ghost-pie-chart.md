---
'@ghostvue/vue': minor
---

`GhostPieChart` draws one whole split into a few parts, as a donut or a full pie, next to a table that names every part with its value and share.

- The table is always there. It is the legend, the exact values and the accessible version, and there is nothing to hover or focus.
- The total is in the middle of a donut. The `center` slot replaces it.
- A missing part is "No data" and marks the total incomplete. Shares never read "0%" for a part that is above 0.
- For more than about six parts, or parts of similar size, use `GhostBarChart` in rows.
