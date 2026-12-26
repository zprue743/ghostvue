---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`toast()` accepts `type: 'success'` and `type: 'warning'`. The themed toast picks the matching color, so you no longer need a `toast` slot for it. Both dismiss themselves like a default toast. An explicit `tone` still wins. The solid `accent` and `danger` toasts now show their gradient inside `.ghost-theme` too. Code that handles every `GhostToastType` sees two new values.
