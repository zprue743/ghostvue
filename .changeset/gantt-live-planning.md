---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
'@ghostvue/mcp': patch
---

Plan in `GhostGantt` while people drag. Pass `useGhostGanttPlanning()` to `features`, and every
task that has to move goes along on the screen: linked tasks, parents, and the end of the plan.
On release, `requestChange` gets all of it in one request, and a rejection puts every task back.
Edit dates, new links and `request()` plan in the same way.

Links and limits hold a task back, and the chart announces why. `showCritical` marks the critical
path, `showFloat` draws how far each task can slip, and a `deadline`, the `constraints` of a task
and broken links have marks of their own. The row says all of it in words, in your language with
`messages`. `gaps: 'close'` also pulls later tasks back. `plan` is the plan on the screen, and
`replan()` asks for what links and limits need.

Import `@ghostvue/themes/recipes/gantt-planning.css` beside `gantt.css` for the marks, or
`gantt-all.css` for everything.

A chart without the composable loads none of its code. With it, `GhostGantt` grows by 7.4 kB, and
the recipe is 1 kB (gzip).
