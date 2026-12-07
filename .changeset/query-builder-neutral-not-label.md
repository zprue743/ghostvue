---
'@ghostvue/vue': patch
---

`GhostQueryBuilder`'s default `messages.notLabel` is now `NOT: exclude records that match this group` instead of `NOT: exclude issues that match this group`, so builders that filter something other than issues no longer need to override it. Pass `messages.notLabel` to keep domain-specific wording.
