---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

New component `GhostDiffSideBySide`: the old text on the left and the new text on
the right, with the props, slots and messages of `GhostDiff`. Lines wrap, a
selection copies one side, and below `minWidth` (720 pixels) it shows one column.
`GhostDiffMessages` has two new fields, `beforeContentHeader` and
`afterContentHeader`. Only code that builds a complete object of that type has to
add them; `messages` takes any part of it.
