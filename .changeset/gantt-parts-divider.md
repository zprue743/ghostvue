---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
'@ghostvue/mcp': patch
---

`GhostGantt` has a divider between its table and its timeline. Drag it, or focus it and
use the arrow keys, to see the table, the chart or both. `v-model:split` holds its
position, `defaultSplit` sets the first one, and `split-end` says when to save it. The
table can be wider than its side and scrolls on its own.

Arrange a chart yourself with its parts: `GhostGanttRoot`, `GhostGanttView`,
`GhostGanttTable`, `GhostGanttDivider`, `GhostGanttTimeline`, `GhostGanttGrid`,
`GhostGanttBars` and `GhostGanttLinks`. Leave one out, or put your own in its place with
`useGhostGantt()`, which gives you the rows and the place of each date.

If you style the chart or read its elements:

- Bars are no longer inside their row. They are in a lane beside it, which has the same
  attributes from `taskAttrs`, so `[data-risk] [data-part='bar']` still works, and
  `[data-part='row'] [data-part='bar']` does not. CSS for `[data-risk]` alone now applies
  to both.
- The element around the treegrid, `[data-part='view']`, scrolls instead of the treegrid.
  Give the chart its height with a class on `GhostGantt`, and scroll with `scrollToDate` and
  `focusTask`.
- `class` and `style` go to the outermost element, and other attributes to the treegrid as before.

`@ghostvue/themes/recipes/gantt-all.css` loads the styles of the chart and of every later
addition to it. `gantt.css` stays the chart alone.

`GhostGantt` grows by 3.8 kB, and `gantt.css` by 0.7 kB (gzip).
