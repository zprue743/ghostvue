---
'@ghostvue/vue': minor
---

`GhostHeatmap` shows a number for each pair of two things, such as weekday and hour, as a table of shaded cells.

- It is a real table with one Tab stop. The arrow keys go to every cell, and each one says its row, its column and its number.
- Two to five levels with round ends cover the numbers, and the legend says what each one stands for. `valueDomain` fixes the range, and `thresholds` sets your own levels.
- A value that nobody measured has a dashed border and says "No data". It never looks like a 0.
- `showValues` off is for many small cells: a line above the grid shows the number of the inspected one.
- It takes the `points` and `series` of the other charts. The colors are the heatmap shades of `@ghostvue/themes`.
