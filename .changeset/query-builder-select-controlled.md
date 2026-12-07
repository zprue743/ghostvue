---
'@ghostvue/vue': patch
---

`GhostQueryBuilder` no longer logs `GHOST001` ("A component switched from uncontrolled to controlled") when a new condition gets its first field or operator. The Field and Operator selects now start from the condition's current value instead of switching from uncontrolled to controlled.
