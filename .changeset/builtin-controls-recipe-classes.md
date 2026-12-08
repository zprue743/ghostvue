---
'@ghostvue/vue': minor
---

Built-in controls inside `GhostQueryBuilder`, `GhostBoard` and `GhostGantt` now carry the recipe classes of their standalone themed components, so a `.ghost-theme` page styles them like a themed `GhostButton` or `GhostSelectTrigger` without consumer CSS. The builder's Add condition, Add group and Remove buttons, the board's Move to… and Cancel buttons, and the Gantt's Edit dates and Cancel buttons are neutral `ghost-button`s (Move to… and Edit dates small); the board's Confirm and the Gantt's Save are default buttons; and the select triggers carry `ghost-select-trigger`. None of them sets `data-themed`, so pages without a theme scope render as before. Consumer CSS on the `data-part` and `data-board-part` hooks still wins over the recipes.
