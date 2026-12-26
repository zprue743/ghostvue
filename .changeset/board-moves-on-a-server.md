---
'@ghostvue/core': minor
---

`@ghostvue/core/board` checks a `GhostBoard` move without Vue. A server can group its records with `indexBoard`, reject a request whose column or neighbor has changed with `isValidBoardPlacement`, and skip one that changes nothing with `isUnchangedBoardMove`.
