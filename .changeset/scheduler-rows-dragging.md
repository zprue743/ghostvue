---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
'@ghostvue/mcp': patch
---

In the scheduler's rows, people can now drag events to another time, person or room, drag both ends of an event, and draw new ones. The requests are the same as in the other views, so an app that handles those has nothing to add.

- While an event is dragged, its new place is marked with its times, and the other events of that row make room. Near an edge of the view it scrolls in all four directions, also to rows that are not in the page yet, and resting on a closed group opens it.
- Steps follow the zoom: they are never under 4 pixels wide, and whole days when hours are too small to see.
- The new prop `checkReschedule` says why an event can't go somewhere. It returns a sentence, such as "Tom is away on Monday.", which every view shows during the drag and the editor shows on Save. Nothing is requested then. Your own editor gets the same answer with `check` from `useGhostScheduler()`.
- New styling hooks: `start-edge` at the start of an event in rows, and `drop-place`, which has `data-refused` where an event can't go.
- In an app that loads the rows, their part now includes the code for dragging, which pages with the timeline or day columns already load. `GhostScheduler` alone stays about the same size.
