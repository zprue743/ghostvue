---
'@ghostvue/mcp': patch
'@ghostvue/vue': minor
---

`GhostBoard` has a `columnFooter` slot. It renders in a new `column-footer` part after the cards of every column, also an empty one, and outside the card list, so the list count stays the card count. Put a quick-add form or a load-more button there: the board creates nothing, keeps focus on footer controls through updates, and a card dropped over a footer goes to the end of that column. Without the slot, the markup does not change. A new `board/quick-add` example, also served by `get_examples`, adds cards from the footer and moves them with the app's own shortcut, and shows a refused add and move that leave the records and focus as they were.
