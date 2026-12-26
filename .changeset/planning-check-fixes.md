---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

Fix two small things in the planning components:

- `GhostScheduler` no longer says that an event starts outside the times shown while only its new length is being saved, for an event that began before `range`.
- The board recipe keeps cards as wide as their column when the `columnFooter` content is wider than the column.
