---
'@ghostvue/vue': patch
---

`GhostHoverCard` now returns focus to its trigger when it closes while focus is inside the card, through `Escape`, the `close` slot function or a controlled `open`. Focus fell to the page body before, so the next `Tab` started from the top of the page. The card stays closed after that. An outside press still leaves focus to the pressed element.
