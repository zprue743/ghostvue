---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
'@ghostvue/mcp': patch
---

The scheduler comes apart. `GhostScheduler` stays the ready-made arrangement and works as before. For a layout of your own, an editor of your own, or a page with one view, put `GhostSchedulerTimeline`, `GhostSchedulerDays` or `GhostSchedulerAgenda` into a `GhostSchedulerRoot`, with `GhostSchedulerEditor` or your own form. The root with the agenda is about a quarter of the size of `GhostScheduler`. All new parts are `beta`.

- `useGhostScheduler()` gives your own components inside the root the shown events, the event that wants an editor, the texts for its times, and `request`, which asks for a move as a drag does.
- `request(id, change)` is also on a template ref of `GhostScheduler`, for a button or a shortcut of your app.
- The `resource` slot shows more in the heading of a column than its title.
- `GhostScheduler` has a `features` prop. It takes what GhostVue's composables add to a scheduler; the first ones come with the next changes.
- `@ghostvue/themes/recipes/scheduler.css` is now also there in pieces: `scheduler-base.css`, `scheduler-timeline.css` and `scheduler-agenda.css`.
- `get_examples` of the MCP server has three examples for it, and knows which recipe each part needs.
