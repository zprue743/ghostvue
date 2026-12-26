---
'@ghostvue/vue': minor
---

`GhostTree` keeps focus on a row that your application reorders or moves to another branch, as long as its `value` stays the same and it moves in one update. Before, focus could fall to the page or to a neighbor. If the row lands in a closed branch, focus goes to the closest visible ancestor. Focus outside the tree is not touched, and nothing is emitted.
