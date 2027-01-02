---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
'@ghostvue/mcp': patch
---

The scheduler has a new view with a row for each person or room, and time from left to right. Events that share time are stacked, rows can be in groups that open and close, and people zoom from the hours of a day to several weeks with the wheel, two fingers or the keyboard. Lists with a thousand rows scroll smoothly. The view is `beta`.

- Put `useGhostSchedulerRows()` in `features` of `GhostScheduler` and set `view="rows"`, or use the new part `GhostSchedulerRows` in a `GhostSchedulerRoot`. An app without it does not load its code.
- Import its styles with `@ghostvue/themes/recipes/scheduler-rows.css`, after `scheduler.css` or `scheduler-base.css`.
- Resources can have a `parentId`, which the rows use for groups, and `acceptsEvents: false` for one that is only a heading. In every view, such a resource is no choice in the editor.
- Each event opens a panel with its full times, its overlaps and its buttons, with the focus or a resting mouse. Reschedule moves an event to another time or person. Dragging comes to this view with a later change.
- The type `SchedulerView` has the new value `'rows'`, and so has `view` in the `event` slot.
