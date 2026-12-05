---
'@ghostvue/vue': minor
---

Add the experimental headless `GhostGantt`: a date-only Gantt chart over an app-owned schedule. It renders a named `treegrid` with hierarchical task rows (title, inclusive dates, and finish-to-start dependencies, including links to tasks that are not in the schedule) aligned with an `aria-hidden` timeline of bars, milestones, connectors, and a today marker positioned by day-offset custom properties. Rows have one Tab stop, hierarchy keys, controlled `v-model:expanded` and `v-model:selected`, and an Edit dates dialog that proposes one `editRequest` (`{ taskId, intent, proposed }`); the app accepts by supplying revised `tasks` or rejects with a `taskErrors` entry. Exports `GhostGantt` and its `Gantt*` types. Dragging bars and resizing edges are not included yet.
