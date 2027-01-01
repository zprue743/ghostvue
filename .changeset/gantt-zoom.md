---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostGantt` zooms, from ten years down to single days. Hold `Ctrl` or `Cmd` and turn the
wheel, use two fingers, or press `Alt` with `+`, `-` or `0`. The date under the pointer
stays in place, and the header goes from years to days. `zoomIn`, `zoomOut`, `zoomToFit`
and `scrollToDate` on a template ref are for your own buttons. `v-model:zoom` holds the
width of a day in pixels, and `:zoomable="false"` turns the gestures and keys off. Until
someone zooms, the width of a day is the one of your CSS or the recipe, as before.

A change of `timeScale` glides, and months and years stay named while you scroll. Only the
header cells near the visible days are in the page.

If you style the chart or read its elements:

- The text of a header label is in a `[data-gantt-label]` inside `[data-gantt-month]` or
  `[data-gantt-day]`, and only labels and days off near the visible days are in the page.
- A zoom changes the units of the header, and not `data-time-scale`. Use `data-gantt-unit`
  on the timeline for rules about labels and lines.
- Place what you draw by its share of the range,
  `calc(var(--ghost-gantt-offset) / var(--ghost-gantt-range-days) * 100%)`. With the
  recipe, a zoom does not change `--ghost-gantt-day-width`.
- Bars can be dragged while a day is at least 6px wide, whatever the time scale is called.

`GhostGantt` grows by 4.3 kB (gzip).
