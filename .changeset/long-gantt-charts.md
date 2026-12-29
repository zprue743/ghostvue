---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

A `GhostGantt` can show thousands of tasks. Pass `useGhostGanttRowWindow()` to the new
`rowWindow` prop and give the treegrid a limited height, and only the rows near the visible
ones are in the page. The keys, `focusTask()`, connectors and screen reader positions cover
every row that is not collapsed. The browser's own search and printing reach only the rows
in the page, so leave the window out of a chart that you print.

Also in every chart: a row that gets the focus from a key is no longer hidden under the
recipe's sticky header, and when an empty chart that has the focus gets rows, the first row
takes the focus.

New types: `GanttRowWindow` and `GanttRowWindowOptions`.
