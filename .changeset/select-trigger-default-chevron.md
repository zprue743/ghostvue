---
'@ghostvue/themes': minor
---

Themed `GhostSelectTrigger` now shows a default chevron at its inline end, so a trigger holding only a value no longer looks like a text box. It is painted in CSS on the trigger's `::after` in `currentColor` at `--ghost-action-icon-size`, scales with `size` and density, sits on the left in RTL, adds no text to the accessible name, and stays visible in forced colors. The built-in selects of `GhostBoard` and `GhostQueryBuilder` show it too under `.ghost-theme` or `.ghost-themed-scope`. Headless select triggers stay unmarked.

Migration: a themed select that already puts its own chevron in the trigger now shows two marks. Mark your artwork `data-part="expand-indicator"` (a direct child of the trigger) to turn the default off, or set `content: none` on the trigger's `::after`.
