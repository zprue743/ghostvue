---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostTreeVirtualItems` for trees with thousands of open rows. It takes the
tree as `items` and puts only the rows near the visible ones in the page, while
the arrow keys, `Home`, `End`, `*`, typing to find a row, and screen reader
levels and positions cover every row in an open branch. Its `scrollToItem`
method shows a row without moving focus, also when only the page scrolls.
