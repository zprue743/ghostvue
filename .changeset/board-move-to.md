---
'@ghostvue/vue': minor
---

Add the experimental headless `GhostBoard`: an issue board over app-owned columns and cards. Columns render as headed sections and cards as ordered lists inside one named, focusable scroll region. Each movable card has a **Move to…** button that opens a dialog with Column and Position fields and makes one `requestMove({ cardId, fromColumnId, toColumnId, placement })` call; the app answers `{ status: 'accepted' }` after applying the move to its records, or `{ status: 'rejected', message }`, which stays visible in the dialog or on the card. The board keeps focus on cards by ID through reorders, announces outcomes, supports `suggestPlacement`, `describeMove`, `openMove`, and same-column reorder animation through `moveTransition`. Exports `GhostBoard` and its `Board*` types. Dragging is not included yet.
