---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostQueryBuilder` has an `item-actions` slot for buttons or a menu on every
condition and nested group. It gives you functions to duplicate the item, move it up or
down, and move it to another group. Focus stays with the item and each action is
announced. `useGhostQueryBuilder` has the same edits as `duplicateNode` and
`moveNode`. Nothing changes without the slot. If you translate all messages, add
`announceDuplicated`, `announceMoved` and `rootName`. The query builder recipe lays
out the new part.
