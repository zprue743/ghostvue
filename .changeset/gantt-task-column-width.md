---
'@ghostvue/themes': minor
---

Add `--ghost-gantt-task-width` to the opt-in Gantt recipe. Set it to a CSS length on the chart or any ancestor to widen the Task column when long titles wrap; the today line and dependency lines follow it. A narrow chart (under 40rem) uses the same value, capped at half the chart's width, so the timeline stays in view on a phone. Unset, the column keeps its current widths: `10rem`, or `8rem` in a narrow chart.
