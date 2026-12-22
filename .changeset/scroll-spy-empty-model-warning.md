---
'@ghostvue/vue': patch
---

Stop `GhostScrollSpy` from logging the GHOST001 controlled/uncontrolled warning in development when `v-model` is bound to an empty ref, with `beforeFirst` set to `'first'` or `'none'`. The root still proposes the first active section itself, and server markup is unchanged. A `modelValue` that a parent sets without applying the root's update still reports GHOST001.
