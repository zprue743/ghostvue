---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostDiff` can show changes that a server already computed. Pass `hunks`, with
the first line number of each part, instead of `before` and `after`, and
`afterLineCount` for a marker after the last one. New types:
`GhostDiffHunksProps`, `GhostDiffSourceHunk` and `GhostDiffSourceLine`. The type
of the component's props now asks for either both texts or `hunks`;
`GhostDiffProps` has not changed.
