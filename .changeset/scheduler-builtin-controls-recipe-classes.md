---
'@ghostvue/vue': minor
---

`GhostScheduler`'s built-in Reschedule and Select buttons (the `reschedule-button` and `select-button` parts, in the timeline and the agenda) now carry the `ghost-button` class with `data-tone="neutral"` and `data-size="sm"`, and the editor's Cancel button carries `data-tone="neutral"`, so a `.ghost-theme` page styles them like a small neutral and a neutral themed `GhostButton` without consumer CSS. None of them sets `data-themed`, so pages without a theme scope render as before apart from the added class and attributes. Consumer CSS on the `data-part` and `data-scheduler-part` hooks still wins over the recipes.
