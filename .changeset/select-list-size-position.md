---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

A long `GhostSelect` list now stays inside the window and opens with the selected option in view.

- `GhostSelectContent` sets `--ghost-select-available-height` and `--ghost-select-trigger-width` while it is open, so your own CSS can cap the list to the room beside the trigger and match the trigger's width.
- The list scrolls to the option that has focus when it opens, on the arrow keys, Home, End and typeahead, and when the window shrinks. The page does not scroll.
- The themed list uses both properties: it is capped to the room on the side it opened on and is at least as wide as the trigger. The built-in selects of `GhostBoard` and `GhostQueryBuilder` get the same.
- The themed `GhostSelectContent` now defaults to `placement="bottom-start"`, so the list lines up with the trigger's start edge.

Migration: set `placement="bottom"` on the themed `GhostSelectContent` to center the list on its trigger again.
